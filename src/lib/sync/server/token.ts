// The auto-tracking's poller writes through exported functions of actions.ts
// (a "use server" file, so they are server actions). This process-local random
// token is their guard: only code running in this server process knows it, so
// nobody can call them over HTTP. Server-only.
import { randomBytes, timingSafeEqual } from "node:crypto";

const holder = globalThis as typeof globalThis & { __lockstepSyncToken?: string };

export function syncToken(): string {
  holder.__lockstepSyncToken ??= randomBytes(32).toString("hex");
  return holder.__lockstepSyncToken;
}

export function isSyncToken(value: unknown): boolean {
  if (typeof value !== "string" || !holder.__lockstepSyncToken) return false;
  const a = Buffer.from(value);
  const b = Buffer.from(holder.__lockstepSyncToken);
  return a.length === b.length && timingSafeEqual(a, b);
}
