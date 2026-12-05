// RetroArch's network commands (UDP, port 55355 by default, plain text): the
// only way the auto-tracking talks to a game. Read-only by design - the client
// sends nothing but VERSION, GET_STATUS, READ_CORE_MEMORY and READ_CORE_RAM.
// Server-only.
//
// READ_CORE_MEMORY needs the core to describe its memory to RetroArch; the DS
// cores do not ("no memory map defined", melonDS DS, 2026-11-30). Then the
// client switches to READ_CORE_RAM, which reads through RetroArch's
// achievement layer: the DS main RAM counted from 0, so 0x02xxxxxx (and its
// mirrors up to 0x02FFFFFF) becomes the offset within the 4 MB.
import { createSocket, type Socket } from "node:dgram";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { ipAllowed } from "@/lib/sync/hosts";

export const DEFAULT_PORT = 55355;
const TIMEOUT_MS = 800;
// A reply carries every byte as two hex digits plus a space: 4 KB of memory is
// a 12 KB datagram. Smaller reads after a timeout, for links with small packets.
const CHUNKS = [4096, 1024, 256];
// Reads in a row that must succeed before a shrunk chunk grows again: a timeout
// may be a busy moment (a loading screen, another tool asking), not a small link
const GROW_AFTER = 32;

export class RetroArchClient {
  private socket: Socket | null = null;
  private waiting: { accept: (line: string) => boolean; resolve: (line: string | null) => void } | null = null;
  private chunk = 0;
  private chunkStreak = 0;
  // Set once the core answers that it has no memory map
  private ramMode = false;
  private content: string | null = null;
  // The address the host resolved to, checked against the allowlist once per
  // socket: datagrams go to this address only and replies count only from it
  // (a name that later resolves elsewhere, or a stranger answering, changes nothing)
  private target: { address: string; family: 4 | 6 } | null = null;

  constructor(
    private readonly host: string,
    private readonly port: number = DEFAULT_PORT,
  ) {}

  // The host's address on the allowlist (private networks, loopback,
  // Tailscale), IPv4 preferred; null when it has none
  private async resolve(): Promise<{ address: string; family: 4 | 6 } | null> {
    if (this.target) return this.target;
    let answers: { address: string; family: number }[];
    if (isIP(this.host)) answers = [{ address: this.host, family: isIP(this.host) }];
    else {
      try {
        answers = await lookup(this.host, { all: true });
      } catch {
        return null;
      }
    }
    const allowed = answers.filter((a) => ipAllowed(a.address)).sort((a, b) => a.family - b.family);
    this.target = allowed[0] ? { address: allowed[0].address, family: allowed[0].family === 6 ? 6 : 4 } : null;
    return this.target;
  }

  private open(target: { address: string; family: 4 | 6 }): Socket {
    if (this.socket) return this.socket;
    const socket = createSocket(target.family === 6 ? "udp6" : "udp4");
    socket.on("message", (msg, rinfo) => {
      if (rinfo.address !== target.address || rinfo.port !== this.port) return;
      const line = msg.toString("utf8").trim();
      if (this.waiting && this.waiting.accept(line)) {
        const { resolve } = this.waiting;
        this.waiting = null;
        resolve(line);
      }
    });
    socket.on("error", () => this.close());
    this.socket = socket;
    return socket;
  }

  close(): void {
    this.socket?.close();
    this.socket = null;
    this.target = null;
    if (this.waiting) {
      this.waiting.resolve(null);
      this.waiting = null;
    }
  }

  // One command, one reply line starting with `prefix`; null on timeout. A
  // second try covers a single lost datagram. A read's reply must name the
  // address asked for: a late reply to an earlier read is not this one's.
  async command(text: string, prefix: string): Promise<string | null> {
    const [word, address] = text.split(" ");
    const isRead = word === "READ_CORE_MEMORY" || word === "READ_CORE_RAM";
    const accept = (line: string) => {
      if (!line.startsWith(prefix)) return false;
      if (!isRead) return true;
      const named = line.split(/\s+/)[1] ?? "";
      return parseInt(named.replace(/^0x/i, ""), 16) === parseInt(address, 16);
    };
    const target = await this.resolve();
    if (!target) return null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const reply = await new Promise<string | null>((resolve) => {
        const socket = this.open(target);
        const timer = setTimeout(() => {
          if (this.waiting?.resolve === done) this.waiting = null;
          resolve(null);
        }, TIMEOUT_MS);
        const done = (line: string | null) => {
          clearTimeout(timer);
          resolve(line);
        };
        this.waiting = { accept, resolve: done };
        socket.send(text + "\n", this.port, target.address, (error) => {
          if (error) done(null);
        });
      });
      if (reply !== null) return reply;
    }
    return null;
  }

  async version(): Promise<string | null> {
    const reply = await this.command("VERSION", "");
    return reply && /^\d+\.\d+/.test(reply) ? reply : null;
  }

  // "PLAYING mgba,Pokemon FireRed,crc32=..." -> the state word, or null
  async status(): Promise<string | null> {
    const reply = await this.command("GET_STATUS", "GET_STATUS");
    if (!reply) return null;
    const status = reply.slice("GET_STATUS".length).trim();
    // Other content (another core, another game): ask READ_CORE_MEMORY first again
    const content = status.replace(/^\S+\s*/, "");
    if (content !== this.content) {
      this.content = content;
      this.ramMode = false;
    }
    return status;
  }

  // Up to one chunk of memory; null when the core refuses the address
  private async readChunk(address: number, length: number): Promise<Uint8Array | null> {
    if (this.ramMode) {
      const offset = ramOffset(address);
      if (offset === null) return null;
      const reply = await this.command(`READ_CORE_RAM ${offset.toString(16)} ${length}`, "READ_CORE_RAM");
      return reply === null ? null : parseReadReply(reply, offset, length, "READ_CORE_RAM");
    }
    const reply = await this.command(`READ_CORE_MEMORY ${address.toString(16)} ${length}`, "READ_CORE_MEMORY");
    if (reply !== null && /no memory map/i.test(reply)) {
      this.ramMode = true;
      return this.readChunk(address, length);
    }
    return reply === null ? null : parseReadReply(reply, address, length);
  }

  // Any length, in chunks; shrinks the chunk after a timeout
  async read(address: number, length: number): Promise<Uint8Array | null> {
    const out = new Uint8Array(length);
    let done = 0;
    while (done < length) {
      const size = Math.min(CHUNKS[this.chunk], length - done);
      const part = await this.readChunk(address + done, size);
      if (!part) {
        // A refused address is not a lost packet: smaller chunks will not help
        if (this.ramMode && ramOffset(address + done) === null) return null;
        if (this.chunk < CHUNKS.length - 1) {
          this.chunk++;
          this.chunkStreak = 0;
          continue;
        }
        return null;
      }
      if (this.chunk > 0 && ++this.chunkStreak >= GROW_AFTER) {
        this.chunk--;
        this.chunkStreak = 0;
      }
      out.set(part, done);
      done += part.length;
    }
    return out;
  }
}

// READ_CORE_RAM's address for a DS address: main RAM (0x02000000, 4 MB,
// mirrored up to 0x02FFFFFF) counted from 0. Anything else it cannot read.
export function ramOffset(address: number): number | null {
  return address >= 0x02000000 && address <= 0x02ffffff ? address & 0x3fffff : null;
}

// "READ_CORE_MEMORY 2024284 0a ff 03 ..." -> bytes; "... -1 <error>" -> null.
// Strict: the address must be the one asked for and every byte two hex digits.
// READ_CORE_RAM answers the same way, with its own word.
export function parseReadReply(reply: string, address: number, length: number, word = "READ_CORE_MEMORY"): Uint8Array | null {
  const parts = reply.trim().split(/\s+/);
  if (parts[0] !== word || parts.length < 3) return null;
  if (parseInt(parts[1].replace(/^0x/i, ""), 16) !== address) return null;
  if (parts[2] === "-1") return null;
  const bytes = parts.slice(2);
  if (bytes.length !== length || !bytes.every((b) => /^[0-9a-fA-F]{2}$/.test(b))) return null;
  return Uint8Array.from(bytes, (b) => parseInt(b, 16));
}
