// RetroArch's network commands (UDP, port 55355 by default, plain text): the
// only way the auto-tracking talks to a game. Read-only by design - the client
// sends nothing but VERSION, GET_STATUS and READ_CORE_MEMORY. Server-only.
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
    return reply ? reply.slice("GET_STATUS".length).trim() : null;
  }

  // Up to one chunk of memory; null when the core refuses the address
  private async readChunk(address: number, length: number): Promise<Uint8Array | null> {
    const hex = address.toString(16);
    const reply = await this.command(`READ_CORE_MEMORY ${hex} ${length}`, "READ_CORE_MEMORY");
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

// "READ_CORE_MEMORY 2024284 0a ff 03 ..." -> bytes; "... -1 <error>" -> null.
// Strict: the address must be the one asked for and every byte two hex digits.
export function parseReadReply(reply: string, address: number, length: number): Uint8Array | null {
  const parts = reply.trim().split(/\s+/);
  if (parts[0] !== "READ_CORE_MEMORY" || parts.length < 3) return null;
  if (parseInt(parts[1].replace(/^0x/i, ""), 16) !== address) return null;
  if (parts[2] === "-1") return null;
  const bytes = parts.slice(2);
  if (bytes.length !== length || !bytes.every((b) => /^[0-9a-fA-F]{2}$/.test(b))) return null;
  return Uint8Array.from(bytes, (b) => parseInt(b, 16));
}
