// Who each connected player is fighting right now, as the poller last read
// it (src/lib/sync/battle.ts). Kept in the process only - it is gone after a
// restart, which is fine for something that changes every few seconds - and
// on globalThis, because the poller (started from instrumentation) and the
// pages may load this module separately. Server-only.
import type { Opponent } from "@/lib/sync/battle";
import type { Player } from "@/generated/prisma/client";

const holder = globalThis as typeof globalThis & { __lockstepOpponents?: Map<string, { player: Player; opponent: Opponent }> };

function store(): Map<string, { player: Player; opponent: Opponent }> {
  holder.__lockstepOpponents ??= new Map();
  return holder.__lockstepOpponents;
}

// Returns whether anything changed, so the caller only refreshes pages then
export function setOpponent(runId: number, player: Player, opponent: Opponent | null): boolean {
  const key = `${runId}:${player}`;
  const before = store().get(key);
  if (!opponent) return store().delete(key);
  if (before && JSON.stringify(before.opponent) === JSON.stringify(opponent)) return false;
  store().set(key, { player, opponent });
  return true;
}

export function currentOpponents(runId: number): { player: Player; opponent: Opponent }[] {
  return [...store().entries()].filter(([key]) => key.startsWith(`${runId}:`)).map(([, value]) => value);
}
