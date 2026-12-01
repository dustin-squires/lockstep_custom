import { describe, expect, it } from "vitest";
import { NEW_RUN_LIMIT, NEW_RUN_WINDOW_MS, parseRunBudget, ROWS_PER_UNIT, runWeight, takeBudget } from "@/lib/runThrottle";

const NOW = 1_800_000_000_000;

describe("the public instance's new-run budget", () => {
  it("lets runs in until the minute's budget is used up", () => {
    let state = null;
    for (let i = 0; i < NEW_RUN_LIMIT; i++) {
      state = takeBudget(state, 1, NOW + i);
      expect(state).not.toBeNull();
    }
    expect(takeBudget(state, 1, NOW + 100)).toBeNull();
  });

  it("starts a fresh window after a minute, or after the clock went back", () => {
    const full = { start: NOW, used: NEW_RUN_LIMIT };
    expect(takeBudget(full, 1, NOW + NEW_RUN_WINDOW_MS)).toEqual({ start: NOW + NEW_RUN_WINDOW_MS, used: 1 });
    expect(takeBudget(full, 1, NOW - 1)).toEqual({ start: NOW - 1, used: 1 });
  });

  it("charges an import for its runs and for every few hundred rows", () => {
    expect(runWeight(1)).toBe(1);
    expect(runWeight(0)).toBe(1);
    expect(runWeight(3, ROWS_PER_UNIT * 2 + 10)).toBe(5);
    // A single huge run cannot slip through as "one run"
    expect(takeBudget(null, runWeight(1, ROWS_PER_UNIT * NEW_RUN_LIMIT), NOW)).toBeNull();
  });

  it("reads a stored budget, and treats a broken one as empty", () => {
    expect(parseRunBudget(JSON.stringify({ start: NOW, used: 3 }))).toEqual({ start: NOW, used: 3 });
    expect(parseRunBudget("nonsense")).toBeNull();
    expect(parseRunBudget(null)).toBeNull();
  });
});
