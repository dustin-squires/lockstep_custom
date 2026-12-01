// The bridge for emulators that run a Lua script instead of RetroArch's
// network commands (mGBA, BizHawk, DeSmuME; scripts in scripts/emulators/).
// The script connects to Lockstep (TCP, default port 55356), names its
// pairing code, and then asks for work every few frames; Lockstep answers
// with the next memory read. The emulator therefore never waits for the
// network except for the moment after it asked. Server-only.
//
// Protocol (script -> Lockstep: one line each; Lockstep -> script: "<length> <message>",
// the framing BizHawk's socket API expects):
//   HELLO <pairCode> <emulator>          -> "OK" or "NO"
//   NEXT                                 -> "READ <hexAddress> <length>" or "IDLE"
//   DATA <hexAddress> <hexBytes>         -> (nothing; answers the last READ)
//   FAIL <hexAddress>                    -> (nothing; the address cannot be read)
import { createServer, type Server, type Socket } from "node:net";

export const DEFAULT_BRIDGE_PORT = 55356;
// What one read may ask of a script: a 64 KB block is a 128 KB line
export const BRIDGE_CHUNK = 0x10000;
const READ_TIMEOUT_MS = 5000;
// A script that has not asked for work for this long counts as gone
const SILENT_MS = 15000;
// Limits for whoever reaches the port: the bridge shares the web server's
// process, so a peer that never says HELLO, or many of them, must not hold
// sockets and memory. A HELLO line is short; a script talks at least every
// few seconds while the game runs (an emulator left paused reconnects).
export const BRIDGE_LIMITS = {
  helloLineMax: 256,
  helloDeadlineMs: 10_000,
  idleMs: 10 * 60_000,
  maxConnections: 32,
  // Failed HELLOs per address before it is refused outright for a while
  failuresMax: 10,
  failureWindowMs: 10 * 60_000,
  // A script that stops reading its answers
  writeBufferMax: 1 << 20,
};

type Pending = { address: number; length: number; resolve: (bytes: Uint8Array | null) => void; timer: NodeJS.Timeout };

export class BridgeConnection {
  emulator = "";
  lastSeen = Date.now();
  private queue: Pending[] = [];
  private inFlight: Pending | null = null;

  constructor(private readonly socket: Socket) {}

  alive(): boolean {
    return !this.socket.destroyed && Date.now() - this.lastSeen < SILENT_MS;
  }

  send(message: string): void {
    if (this.socket.destroyed) return;
    this.socket.write(`${Buffer.byteLength(message)} ${message}`);
    if (this.socket.writableLength > BRIDGE_LIMITS.writeBufferMax) this.socket.destroy();
  }

  // The same shape as RetroArchClient.read: any length, in chunks
  async read(address: number, length: number): Promise<Uint8Array | null> {
    const out = new Uint8Array(length);
    for (let done = 0; done < length; ) {
      const size = Math.min(BRIDGE_CHUNK, length - done);
      const part = await this.readChunk(address + done, size);
      if (!part) return null;
      out.set(part, done);
      done += size;
    }
    return out;
  }

  private readChunk(address: number, length: number): Promise<Uint8Array | null> {
    return new Promise((resolve) => {
      const pending: Pending = {
        address,
        length,
        resolve,
        timer: setTimeout(() => this.settle(pending, null), READ_TIMEOUT_MS),
      };
      this.queue.push(pending);
    });
  }

  private settle(pending: Pending, bytes: Uint8Array | null): void {
    clearTimeout(pending.timer);
    this.queue = this.queue.filter((p) => p !== pending);
    if (this.inFlight === pending) this.inFlight = null;
    pending.resolve(bytes);
  }

  // One line from the script
  handle(line: string): void {
    this.lastSeen = Date.now();
    const [command, address, payload] = line.trim().split(/\s+/);
    if (command === "NEXT") {
      const next = this.inFlight ?? this.queue[0];
      if (!next) {
        this.send("IDLE");
        return;
      }
      this.inFlight = next;
      this.send(`READ ${next.address.toString(16)} ${next.length}`);
    } else if ((command === "DATA" || command === "FAIL") && this.inFlight) {
      const pending = this.inFlight;
      if (parseInt(address ?? "", 16) !== pending.address) return;
      if (command === "FAIL") return this.settle(pending, null);
      const hex = payload ?? "";
      if (hex.length !== pending.length * 2 || !/^[0-9a-fA-F]*$/.test(hex)) return this.settle(pending, null);
      this.settle(pending, Uint8Array.from(Buffer.from(hex, "hex")));
    }
  }

  close(): void {
    for (const pending of [...this.queue]) this.settle(pending, null);
    this.socket.destroy();
  }
}

const holder = globalThis as typeof globalThis & {
  __lockstepBridge?: { server: Server; byCode: Map<string, BridgeConnection> };
};

// The connection a pairing code is currently using, if its script is connected
export function bridgeConnection(code: string | null): BridgeConnection | null {
  if (!code) return null;
  const connection = holder.__lockstepBridge?.byCode.get(code) ?? null;
  return connection && connection.alive() ? connection : null;
}

// Starts the listener once per process. isKnownCode decides whether a HELLO's
// code belongs to a run (the database), so strangers are dropped at once.
export function startBridge(port: number, isKnownCode: (code: string) => Promise<boolean>): Server {
  if (holder.__lockstepBridge) return holder.__lockstepBridge.server;
  const byCode = new Map<string, BridgeConnection>();
  const failures = new Map<string, { count: number; since: number }>();
  const refused = (address: string) => {
    const entry = failures.get(address);
    if (!entry) return false;
    if (Date.now() - entry.since > BRIDGE_LIMITS.failureWindowMs) {
      failures.delete(address);
      return false;
    }
    return entry.count >= BRIDGE_LIMITS.failuresMax;
  };
  const noteFailure = (address: string) => {
    const entry = failures.get(address);
    if (!entry || Date.now() - entry.since > BRIDGE_LIMITS.failureWindowMs) failures.set(address, { count: 1, since: Date.now() });
    else entry.count++;
  };
  const server = createServer((socket) => {
    const address = socket.remoteAddress ?? "";
    if (refused(address)) {
      socket.destroy();
      return;
    }
    socket.setNoDelay(true);
    socket.setTimeout(BRIDGE_LIMITS.idleMs, () => socket.destroy());
    const connection = new BridgeConnection(socket);
    let code: string | null = null;
    let buffer = "";
    const helloDeadline = setTimeout(() => {
      if (code === null) socket.destroy();
    }, BRIDGE_LIMITS.helloDeadlineMs);
    socket.setEncoding("utf8");
    // Lines are handled one after the other, even while a HELLO's code is
    // being looked up, so a second line never races the first
    let chain = Promise.resolve();
    const take = async (chunk: string) => {
      if (socket.destroyed) return;
      buffer += chunk;
      if (buffer.length > (code === null ? BRIDGE_LIMITS.helloLineMax : 4 * BRIDGE_CHUNK)) {
        socket.destroy(); // a line longer than any HELLO or answer: not one of our scripts
        return;
      }
      let newline: number;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        // BizHawk's socketServerSend puts "<length> " in front of each message: drop it
        const line = buffer.slice(0, newline).replace(/^\d+ (?=[A-Z])/, "");
        buffer = buffer.slice(newline + 1);
        if (code === null) {
          const [hello, given, emulator] = line.trim().split(/\s+/);
          if (hello !== "HELLO" || !given || !(await isKnownCode(given))) {
            noteFailure(address);
            connection.send("NO");
            socket.end();
            buffer = "";
            return;
          }
          code = given;
          clearTimeout(helloDeadline);
          connection.emulator = emulator ?? "";
          byCode.get(code)?.close();
          byCode.set(code, connection);
          connection.send("OK");
          continue;
        }
        connection.handle(line);
      }
    };
    socket.on("data", (chunk: string) => {
      chain = chain.then(() => take(chunk));
    });
    socket.on("close", () => {
      clearTimeout(helloDeadline);
      if (code && byCode.get(code) === connection) byCode.delete(code);
      connection.close();
    });
    socket.on("error", () => socket.destroy());
  });
  server.maxConnections = BRIDGE_LIMITS.maxConnections;
  server.on("error", (error) => console.error("auto-tracking bridge:", error.message));
  server.listen(port);
  holder.__lockstepBridge = { server, byCode };
  return server;
}

// The poller's view of a script connection: the same calls as RetroArchClient,
// looking the connection up by pairing code on every call (a script that
// reconnects gets a new socket)
export class BridgeClient {
  constructor(private readonly code: string | null) {}

  async status(): Promise<string | null> {
    const connection = bridgeConnection(this.code);
    return connection ? `PLAYING ${connection.emulator}` : null;
  }

  async read(address: number, length: number): Promise<Uint8Array | null> {
    const connection = bridgeConnection(this.code);
    return connection ? connection.read(address, length) : null;
  }

  close(): void {}
}
