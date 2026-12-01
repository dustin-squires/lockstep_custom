import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connect, type Socket } from "node:net";
import type { AddressInfo } from "node:net";
import type { Server } from "node:net";
import { BRIDGE_LIMITS, BridgeClient, startBridge } from "@/lib/sync/server/bridge";

// A stand-in for an emulator's Lua script: connects, says hello, asks for work
// every few milliseconds (as the script does every few frames) and answers
// reads from a fake memory at 0x02000000.
const BASE = 0x02000000;
const memory = Uint8Array.from({ length: 0x30000 }, (_, i) => (i * 13) & 0xff);
let server: Server;
let port = 0;

beforeAll(async () => {
  server = startBridge(0, async (code) => code === "ABC123");
  await new Promise<void>((resolve) => (server.listening ? resolve() : server.once("listening", () => resolve())));
  port = (server.address() as AddressInfo).port;
});

afterAll(() => server.close());

function fakeScript(code: string): Promise<{ socket: Socket; hello: string }> {
  return new Promise((resolve) => {
    const socket = connect(port, "127.0.0.1");
    let buffer = "";
    let hello: string | null = null;
    const tick = setInterval(() => socket.write("NEXT\n"), 5);
    socket.on("data", (chunk) => {
      buffer += chunk.toString();
      // "<length> <message>" frames
      for (;;) {
        const space = buffer.indexOf(" ");
        if (space < 0) break;
        const length = Number(buffer.slice(0, space));
        if (buffer.length < space + 1 + length) break;
        const message = buffer.slice(space + 1, space + 1 + length);
        buffer = buffer.slice(space + 1 + length);
        if (hello === null) {
          hello = message;
          resolve({ socket, hello });
          if (message !== "OK") clearInterval(tick);
          continue;
        }
        const [command, address, length2] = message.split(" ");
        if (command === "READ") {
          const at = parseInt(address, 16) - BASE;
          const n = Number(length2);
          if (at < 0 || at + n > memory.length) socket.write(`FAIL ${address}\n`);
          else socket.write(`DATA ${address} ${Buffer.from(memory.subarray(at, at + n)).toString("hex")}\n`);
        }
      }
    });
    socket.on("close", () => clearInterval(tick));
    socket.write(`HELLO ${code} test-emu\n`);
  });
}

describe("emulator script bridge", () => {
  it("refuses an unknown pairing code", async () => {
    const { socket, hello } = await fakeScript("WRONG");
    expect(hello).toBe("NO");
    socket.destroy();
  });

  it("reads memory through a connected script, in chunks", async () => {
    const { socket, hello } = await fakeScript("ABC123");
    try {
      expect(hello).toBe("OK");
      const client = new BridgeClient("ABC123");
      expect(await client.status()).toBe("PLAYING test-emu");
      const bytes = await client.read(BASE + 0x100, 0x18000); // more than one 64 KB chunk
      expect(bytes).not.toBeNull();
      expect(bytes![0]).toBe(memory[0x100]);
      expect(bytes![0x17fff]).toBe(memory[0x100 + 0x17fff]);
      expect(await client.read(BASE - 0x10, 4)).toBeNull();
      expect(await new BridgeClient("OTHER").status()).toBeNull();
    } finally {
      socket.destroy();
    }
  });

  it("drops a peer whose first line is longer than any HELLO", async () => {
    const socket = connect(port, "127.0.0.1");
    const closed = new Promise<void>((resolve) => socket.on("close", () => resolve()));
    socket.on("error", () => {});
    socket.write("A".repeat(BRIDGE_LIMITS.helloLineMax + 10));
    await closed;
    expect(socket.destroyed).toBe(true);
  });

  it("caps the connections it accepts", () => {
    expect(server.maxConnections).toBe(BRIDGE_LIMITS.maxConnections);
  });
});
