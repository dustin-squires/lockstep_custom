import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSocket, type Socket } from "node:dgram";
import type { AddressInfo } from "node:net";
import { parseReadReply, RetroArchClient } from "@/lib/sync/server/retroarch";
import { ipAllowed, hostShaped } from "@/lib/sync/hosts";

// A stand-in for RetroArch's network commands: answers the three commands the
// client uses, from a fake memory starting at 0x02000000.
const BASE = 0x02000000;
const memory = Uint8Array.from({ length: 0x3000 }, (_, i) => (i * 7) & 0xff);
let server: Socket;
let port = 0;

beforeAll(async () => {
  server = createSocket("udp4");
  server.on("message", (msg, from) => {
    const [command, a, b] = msg.toString().trim().split(/\s+/);
    let reply = "";
    if (command === "VERSION") reply = "1.19.1";
    else if (command === "GET_STATUS") reply = "GET_STATUS PLAYING mgba,Pokemon FireRed,crc32=dd88761c";
    else if (command === "READ_CORE_MEMORY") {
      const address = parseInt(a, 16);
      const length = Number(b);
      const at = address - BASE;
      reply =
        at < 0 || at + length > memory.length
          ? `READ_CORE_MEMORY ${a} -1 no descriptor for address`
          : `READ_CORE_MEMORY ${a} ${[...memory.subarray(at, at + length)].map((x) => x.toString(16).padStart(2, "0")).join(" ")}`;
    }
    if (reply) server.send(reply + "\n", from.port, from.address);
  });
  await new Promise<void>((resolve) => server.bind(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});

afterAll(() => server.close());

describe("RetroArch client", () => {
  it("reads the version, the status and memory in chunks", async () => {
    const client = new RetroArchClient("127.0.0.1", port);
    try {
      expect(await client.version()).toBe("1.19.1");
      expect(await client.status()).toMatch(/^PLAYING/);
      const bytes = await client.read(BASE + 0x10, 0x2400); // more than one chunk
      expect(bytes).not.toBeNull();
      expect([...bytes!.subarray(0, 4)]).toEqual([...memory.subarray(0x10, 0x14)]);
      expect(bytes![0x23ff]).toBe(memory[0x10 + 0x23ff]);
      expect(await client.read(BASE - 0x100, 4)).toBeNull();
    } finally {
      client.close();
    }
  });

  it("reads a DS core without a memory map through READ_CORE_RAM", async () => {
    // melonDS DS: READ_CORE_MEMORY is refused outright, READ_CORE_RAM counts main RAM from 0
    const ram = new Uint8Array(0x400000);
    ram.set([0x49, 0x50, 0x4b, 0x44], 0x3ffe0c); // "IPKD" at the header copy
    const ds = createSocket("udp4");
    ds.on("message", (msg, from) => {
      const [command, a, b] = msg.toString().trim().split(/\s+/);
      let reply = "";
      if (command === "GET_STATUS") reply = "GET_STATUS PLAYING nds,HeartGold,crc32=13ffe9d9";
      else if (command === "READ_CORE_MEMORY") reply = `READ_CORE_MEMORY ${a} -1 no memory map defined`;
      else if (command === "READ_CORE_RAM") {
        const at = parseInt(a, 16);
        const length = Number(b);
        reply = at + length > ram.length ? `READ_CORE_RAM ${a} -1` : `READ_CORE_RAM ${a} ${[...ram.subarray(at, at + length)].map((x) => x.toString(16).toUpperCase().padStart(2, "0")).join(" ")}`;
      }
      if (reply) ds.send(reply + "\n", from.port, from.address);
    });
    await new Promise<void>((resolve) => ds.bind(0, "127.0.0.1", resolve));
    const client = new RetroArchClient("127.0.0.1", (ds.address() as AddressInfo).port);
    try {
      expect(await client.status()).toMatch(/^PLAYING nds/);
      expect(await client.read(0x080000ac, 4)).toBeNull(); // a GBA cartridge address: not there
      expect(String.fromCharCode(...(await client.read(0x027ffe0c, 4))!)).toBe("IPKD"); // the mirror
      expect(String.fromCharCode(...(await client.read(0x023ffe0c, 4))!)).toBe("IPKD");
    } finally {
      client.close();
      ds.close();
    }
  });

  it("ignores a late reply to an earlier read and keeps its chunk size", async () => {
    // Each read is answered twice: first a stale reply for another address, then the real one
    const slow = createSocket("udp4");
    slow.on("message", (msg, from) => {
      const [command, a, b] = msg.toString().trim().split(/\s+/);
      if (command !== "READ_CORE_MEMORY") return;
      const at = parseInt(a, 16) - BASE;
      const bytes = (n: number) => [...memory.subarray(n, n + Number(b))].map((x) => x.toString(16).padStart(2, "0")).join(" ");
      slow.send(`READ_CORE_MEMORY ${(parseInt(a, 16) + 0x1000).toString(16)} ${bytes(at + 0x1000)}\n`, from.port, from.address);
      slow.send(`READ_CORE_MEMORY ${a} ${bytes(at)}\n`, from.port, from.address);
    });
    await new Promise<void>((resolve) => slow.bind(0, "127.0.0.1", resolve));
    const client = new RetroArchClient("127.0.0.1", (slow.address() as AddressInfo).port);
    try {
      const bytes = await client.read(BASE, 0x1000);
      expect([...bytes!.subarray(0, 8)]).toEqual([...memory.subarray(0, 8)]);
      expect((client as unknown as { chunk: number }).chunk).toBe(0);
    } finally {
      client.close();
      slow.close();
    }
  });

  it("gives up quietly on an address nobody answers", async () => {
    const client = new RetroArchClient("127.0.0.1", 1);
    try {
      expect(await client.status()).toBeNull();
    } finally {
      client.close();
    }
  });

  it("parses replies strictly", () => {
    expect(parseReadReply("READ_CORE_MEMORY 2000000 0a ff", 0x2000000, 2)).toEqual(Uint8Array.from([10, 255]));
    expect(parseReadReply("READ_CORE_MEMORY 2000000 -1 no memory", 0x2000000, 2)).toBeNull();
    expect(parseReadReply("READ_CORE_MEMORY 2000004 0a ff", 0x2000000, 2)).toBeNull();
    expect(parseReadReply("READ_CORE_MEMORY 2000000 0a", 0x2000000, 2)).toBeNull();
    expect(parseReadReply("READ_CORE_MEMORY 2000000 0a zz", 0x2000000, 2)).toBeNull();
  });
});

describe("allowed addresses", () => {
  it("lets in this computer, home networks and Tailscale, nothing public", () => {
    for (const ip of ["127.0.0.1", "192.168.1.20", "10.0.0.5", "172.20.1.1", "100.101.102.103", "::1", "fd7a:115c:a1e0::1"]) {
      expect(ipAllowed(ip)).toBe(true);
    }
    for (const ip of ["8.8.8.8", "172.32.0.1", "100.128.0.1", "1.1.1.1", "2001:4860::8888"]) expect(ipAllowed(ip)).toBe(false);
    expect(hostShaped("my-pc.local")).toBe(true);
    expect(hostShaped("x;rm -rf")).toBe(false);
  });
});

describe("RetroArch client: where it talks to", () => {
  it("never sends to an address outside the allowlist", async () => {
    // TEST-NET-3: would be public; the client gives up without a packet
    const client = new RetroArchClient("203.0.113.7", 55355);
    expect(await client.status()).toBeNull();
    client.close();
  });

  it("ignores a reply from anyone but the host it asked", async () => {
    // A silent "RetroArch" on one port, a stranger answering from another
    const silent = createSocket("udp4");
    await new Promise<void>((resolve) => silent.bind(0, "127.0.0.1", resolve));
    const silentPort = (silent.address() as AddressInfo).port;
    const stranger = createSocket("udp4");
    await new Promise<void>((resolve) => stranger.bind(0, "127.0.0.1", resolve));
    silent.on("message", (_msg, from) => {
      stranger.send("GET_STATUS PLAYING mgba,Forged,crc32=0\n", from.port, from.address);
    });
    const client = new RetroArchClient("127.0.0.1", silentPort);
    expect(await client.status()).toBeNull();
    client.close();
    silent.close();
    stranger.close();
  });
});
