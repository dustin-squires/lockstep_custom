// How fast a public instance lets new runs appear, client-safe and pure.
//
// Nobody has to log in to create a run, so nothing but this stands between one
// script and the free tier's row-write quota (which, once spent, takes the site
// down for every existing player until the month turns over). A per-visitor
// limit would need an address to key on, and this app stores none - so it is a
// limit for the whole site: at most NEW_RUN_LIMIT units per NEW_RUN_WINDOW_MS.
// That caps the damage of an attack at a fixed rate instead of an open one,
// while an honest burst (a Reddit thread sending people over) stays well below
// it: 20 a minute is 1,200 an hour.
//
// A unit is one new run, plus one per ROWS_PER_UNIT rows a backup import
// brings along, so a single import of a huge run costs what it writes. The
// budget is one stored counter taken with a compare-and-swap
// (runHousekeeping.ts reserveNewRuns), so concurrent requests cannot all slip
// through on the same reading.
export const NEW_RUN_LIMIT = 20;
export const NEW_RUN_WINDOW_MS = 60_000;
export const ROWS_PER_UNIT = 500;

export type RunBudget = { start: number; used: number };

// What creating `runs` runs with `rows` rows besides them costs
export function runWeight(runs: number, rows = 0): number {
  return Math.max(1, runs) + Math.floor(Math.max(0, rows) / ROWS_PER_UNIT);
}

// The budget after taking `weight` units at `now`, or null when that would
// exceed the limit. A window older than NEW_RUN_WINDOW_MS (or one from the
// future, after a clock change) starts over.
export function takeBudget(
  state: RunBudget | null,
  weight: number,
  now: number,
  limit: number = NEW_RUN_LIMIT,
  windowMs: number = NEW_RUN_WINDOW_MS,
): RunBudget | null {
  const current = !state || now - state.start >= windowMs || now < state.start ? { start: now, used: 0 } : state;
  if (current.used + weight > limit) return null;
  return { start: current.start, used: current.used + weight };
}

export function parseRunBudget(value: string | null | undefined): RunBudget | null {
  try {
    const raw = JSON.parse(value ?? "null") as unknown;
    if (raw && typeof raw === "object" && typeof (raw as RunBudget).start === "number" && typeof (raw as RunBudget).used === "number") {
      return { start: (raw as RunBudget).start, used: (raw as RunBudget).used };
    }
  } catch {
    // a broken value starts a fresh window
  }
  return null;
}
