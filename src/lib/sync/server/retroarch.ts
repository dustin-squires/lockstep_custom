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

export const DEFAULT_PORT = 55355;
const TIMEOUT_MS = 800;
// A reply carries every byte as two hex digits plus a space: 4 KB of memory is
// a 12 KB datagram. Smaller reads after a timeout, for links with small packets.
const CHUNKS = [4096, 1024, 256];

export class RetroArchClient {
  private socket: Socket | null = null;
  private waiting: { prefix: string; resolve: (line: string | null) => void } | null = null;
  private chunk = 0;
  // Set once the core answers that it has no memory map
  private ramMode = false;
  private content: string | null = null;

  constructor(
    private readonly host: string,
    private readonly port: number = DEFAULT_PORT,
  ) {}

  private open(): Socket {
    if (this.socket) return this.socket;
    const socket = createSocket(this.host.includes(":") ? "udp6" : "udp4");
    socket.on("message", (msg) => {
      const line = msg.toString("utf8").trim();
      if (this.waiting && line.startsWith(this.waiting.prefix)) {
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
    if (this.waiting) {
      this.waiting.resolve(null);
      this.waiting = null;
    }
  }

  // One command, one reply line starting with `prefix`; null on timeout. A
  // second try covers a single lost datagram.
  async command(text: string, prefix: string): Promise<string | null> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const reply = await new Promise<string | null>((resolve) => {
        const socket = this.open();
        const timer = setTimeout(() => {
          if (this.waiting?.resolve === done) this.waiting = null;
          resolve(null);
        }, TIMEOUT_MS);
        const done = (line: string | null) => {
          clearTimeout(timer);
          resolve(line);
        };
        this.waiting = { prefix, resolve: done };
        socket.send(text + "\n", this.port, this.host, (error) => {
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
          continue;
        }
        return null;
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
