import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { computeOakSections, oakPlannedRoutes, type OakPlan } from "@/lib/oakChallenge";
import type { EvolutionEntry } from "@/lib/data";

const read = <T>(file: string): T => JSON.parse(readFileSync(path.join(process.cwd(), file), "utf8")) as T;
const evolutions = read<EvolutionEntry[]>("data/evolutions.json");

describe("computeOakSections (rules)", () => {
  const evo: EvolutionEntry[] = [
    { id: 1, evolvesFrom: null, evolvesTo: [2] },
    { id: 2, evolvesFrom: 1, evolvesTo: [3], method: { kind: "level", level: 16 } },
    { id: 3, evolvesFrom: 2, evolvesTo: [], method: { kind: "item", item: "moon-stone" } },
    { id: 4, evolvesFrom: null, evolvesTo: [5] },
    { id: 5, evolvesFrom: 4, evolvesTo: [], method: { kind: "trade" } },
    { id: 6, evolvesFrom: null, evolvesTo: [7] },
    { id: 7, evolvesFrom: 6, evolvesTo: [], method: { kind: "happiness", time: "day" } },
  ];
  const encounters = {
    "10": [{ method: "walk", pokemonId: 1 }, { method: "surf", pokemonId: 4 }],
    "11": [{ method: "walk", pokemonId: 6 }],
  };

  it("unlocks methods and items by section, never trade evolutions", () => {
    const plan: OakPlan = {
      dexLimit: 10,
      clock: false,
      sections: [
        { key: "a", capIds: [1], routes: [10], methods: ["walk"] },
        { key: "b", capIds: [2], routes: [11], methods: ["surf"], items: ["moon-stone"] },
      ],
    };
    const [a, b] = computeOakSections(plan, encounters, evo);
    expect(a.added.map((s) => s.id)).toEqual([1, 2]);
    // Surf opens route 10's water, the stone evolves 2; 5 is a trade
    // evolution and 7 needs a clock
    expect(b.added.map((s) => s.id)).toEqual([3, 4, 6]);
    expect(b.total).toBe(5);
  });

  it("counts an in-game trade once the wanted species is obtainable", () => {
    const plan: OakPlan = {
      dexLimit: 10,
      sections: [
        { key: "a", capIds: [1], routes: [11], methods: ["walk"] },
        { key: "b", capIds: [2], routes: [10] },
      ],
      trades: [{ routeId: 11, gives: 9, wants: 1 }],
    };
    const [a, b] = computeOakSections(plan, encounters, evo);
    expect(a.added.map((s) => s.id)).not.toContain(9);
    expect(b.added.find((s) => s.id === 9)?.sources[0]).toEqual({ kind: "trade", routeId: 11, wants: 1 });
  });

  it("keeps species beyond the dex limit out until a section raises it", () => {
    const plan: OakPlan = {
      dexLimit: 1,
      sections: [
        { key: "a", capIds: [1], routes: [10], methods: ["walk"] },
        { key: "post", capIds: [], routes: [], dexLimit: 10 },
      ],
    };
    const [a, post] = computeOakSections(plan, encounters, evo);
    expect(a.added.map((s) => s.id)).toEqual([1]);
    expect(post.added.map((s) => s.id)).toEqual([2]);
  });
});

describe("FireRed's plan", () => {
  const plan = read<OakPlan>("data/games/firered/oak.json");
  const routes = read<{ id: number }[]>("data/games/firered/routes.json");
  const caps = read<{ id: number; badge: unknown }[]>("data/games/firered/levelcaps.json");
  const encounters = read<Record<string, { method: string; pokemonId: number }[]>>("data/games/firered/encounters.json");
  const sections = computeOakSections(plan, encounters, evolutions);
  const ids = (key: string) => sections.find((s) => s.key === key)!.added.map((s) => s.id);

  it("places every route of the pack exactly once", () => {
    const placed = plan.sections.flatMap((s) => s.routes);
    expect(new Set(placed).size).toBe(placed.length);
    expect([...oakPlannedRoutes(plan)].sort((a, b) => a - b)).toEqual(routes.map((r) => r.id).sort((a, b) => a - b));
  });

  it("ends a section at each gym, every gym once", () => {
    const gymIds = caps.filter((c) => c.badge).map((c) => c.id);
    const ended = plan.sections.flatMap((s) => s.capIds).filter((id) => gymIds.includes(id));
    expect(ended.sort()).toEqual([...gymIds].sort());
  });

  // Cross-checked against the community's FireRed Oak Challenge checklists
  it("matches the known sections before Brock and Misty", () => {
    expect(ids("brock")).toHaveLength(25);
    expect(ids("misty")).toHaveLength(32);
    expect(ids("misty")).toEqual(expect.arrayContaining([83, 122, 36, 31, 34])); // trades and Moon Stone evolutions
  });

  it("leaves out trade evolutions, clock evolutions and event-only Pokémon", () => {
    const all = sections.flatMap((s) => s.added.map((x) => x.id));
    for (const id of [65, 68, 76, 94, 196, 197, 179]) expect(all).not.toContain(id); // Alakazam, Machamp, Golem, Gengar, Espeon, Umbreon, Mareep
    expect(ids("erika")).toEqual([77, 78]);
    expect(ids("league")).toEqual([144, 146]);
  });
});
