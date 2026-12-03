// The Professor Oak Challenge (prototype): before each badge the game forces
// on you, catch and evolve every Pokémon you can reach. Pure and client-safe
// (tested in oakChallenge.test.ts); the sections come from a pack's
// optional oak.json, the species from its encounters and the evolution table.
//
// A section lists the places it opens, the encounter methods it unlocks (a
// fishing rod, Surf) and the evolution items it makes available. Places
// accumulate: a route from an earlier section offers its surf encounters once
// a later section unlocks Surf. In-game trades count once the place is open
// and the wanted species is already obtainable. Trade evolutions never count
// (the challenge allows no trades with other games), and nothing beyond the
// section's dex limit does (FireRed: the Kanto dex until the National Dex).
import type { EvolutionEntry, EvolutionMethod } from "@/lib/data";

export type OakTrade = { routeId: number; gives: number; wants: number };

export type OakSectionDef = {
  key: string;
  // The fights that end the section (several when the badges after it can
  // come in any order without opening anything new)
  capIds: number[];
  routes: number[];
  methods?: string[];
  items?: string[];
  dexLimit?: number;
  breeding?: boolean;
};

export type OakPlan = {
  dexLimit: number;
  // Whether the game has a clock (no clock: no evolution bound to day or night)
  clock?: boolean;
  sections: OakSectionDef[];
  trades?: OakTrade[];
  // Encounters the game data lists but a player cannot meet (event-only)
  exclude?: { routeId: number; pokemonIds: number[] }[];
};

export type OakEncounter = { method: string; pokemonId: number };

export type OakSource =
  | { kind: "catch"; routeId: number; method: string }
  | { kind: "trade"; routeId: number; wants: number }
  | { kind: "evolve"; from: number; method: EvolutionMethod | null }
  | { kind: "breed"; from: number };

export type OakSpecies = { id: number; sources: OakSource[] };

export type OakSection = {
  key: string;
  capIds: number[];
  // Species that become obtainable in this section, in dex order
  added: OakSpecies[];
  // Everything obtainable by the end of the section
  total: number;
};

// Which evolutions a player can perform on their own
function canEvolve(method: EvolutionMethod | null | undefined, items: Set<string>, clock: boolean): boolean {
  if (!method) return false;
  switch (method.kind) {
    case "level":
    case "levelParty":
    case "beauty":
      return true;
    case "levelMove":
    case "happiness":
      return clock || !method.time;
    case "item":
      return items.has(method.item);
    default:
      return false;
  }
}

function chainRoot(id: number, byId: Map<number, EvolutionEntry>): number {
  let current = id;
  for (let guard = 0; guard < 5; guard++) {
    const from = byId.get(current)?.evolvesFrom;
    if (from === null || from === undefined) break;
    current = from;
  }
  return current;
}

export function computeOakSections(
  plan: OakPlan,
  encounters: Record<string, OakEncounter[]>,
  evolutions: EvolutionEntry[],
): OakSection[] {
  const byId = new Map(evolutions.map((entry) => [entry.id, entry]));
  const excluded = new Set((plan.exclude ?? []).flatMap((x) => x.pokemonIds.map((id) => `${x.routeId}:${id}`)));
  const clock = plan.clock ?? true;
  const sources = new Map<number, OakSource[]>();
  const openRoutes: number[] = [];
  const methods = new Set<string>();
  const items = new Set<string>();
  let dexLimit = plan.dexLimit;
  let breeding = false;
  const out: OakSection[] = [];

  for (const section of plan.sections) {
    openRoutes.push(...section.routes);
    section.methods?.forEach((m) => methods.add(m));
    section.items?.forEach((i) => items.add(i));
    if (section.dexLimit) dexLimit = section.dexLimit;
    if (section.breeding) breeding = true;
    const before = new Set(sources.keys());
    const open = new Set(openRoutes);
    const add = (id: number, source: OakSource): boolean => {
      if (id > dexLimit) return false;
      const list = sources.get(id);
      if (list) {
        // Keep every place, but only the first way of any other kind
        if (source.kind === "catch" && !list.some((s) => s.kind === "catch" && s.routeId === source.routeId)) list.push(source);
        return false;
      }
      sources.set(id, [source]);
      return true;
    };

    for (const routeId of openRoutes) {
      for (const e of encounters[String(routeId)] ?? []) {
        if (methods.has(e.method) && !excluded.has(`${routeId}:${e.pokemonId}`)) add(e.pokemonId, { kind: "catch", routeId, method: e.method });
      }
    }
    // Trades, evolutions and breeding feed each other: repeat until nothing new
    for (let changed = true; changed; ) {
      changed = false;
      for (const trade of plan.trades ?? []) {
        if (open.has(trade.routeId) && sources.has(trade.wants) && add(trade.gives, { kind: "trade", routeId: trade.routeId, wants: trade.wants })) changed = true;
      }
      for (const id of [...sources.keys()]) {
        for (const to of byId.get(id)?.evolvesTo ?? []) {
          const method = byId.get(to)?.method ?? null;
          if (canEvolve(method, items, clock) && add(to, { kind: "evolve", from: id, method })) changed = true;
        }
        if (breeding) {
          const root = chainRoot(id, byId);
          if (root !== id && add(root, { kind: "breed", from: id })) changed = true;
        }
      }
    }

    const added = [...sources.entries()]
      .filter(([id]) => !before.has(id))
      .map(([id, list]) => ({ id, sources: list }))
      .sort((a, b) => a.id - b.id);
    out.push({ key: section.key, capIds: section.capIds, added, total: sources.size });
  }
  return out;
}

// Every route of the pack the plan places, for the pack check
export function oakPlannedRoutes(plan: OakPlan): Set<number> {
  return new Set(plan.sections.flatMap((section) => section.routes));
}
