import { describe, expect, it } from "vitest";
import { reconcile, teamTarget, type KnownEncounter, type ReconcileContext } from "@/lib/sync/reconcile";
import type { GameMon } from "@/lib/sync/gameMon";

// Families: 1-3 Bulbasaur line, 16-18 Pidgey line, 19-20 Rattata, 25 Pikachu alone
const FAMILY: Record<number, number> = { 1: 1, 2: 1, 3: 1, 16: 16, 17: 16, 18: 16, 19: 19, 20: 19, 25: 25, 243: 243 };

function mon(over: Partial<GameMon> & { gameKey: string; species: number }): GameMon {
  return { nickname: null, isEgg: false, metLocation: 0, shiny: false, form: 0, level: 5, hp: 20, ...over };
}

function ctx(over: Partial<ReconcileContext> = {}): ReconcileContext {
  const tables: Record<number, number[]> = { 10: [16, 19], 11: [16, 19, 25], 12: [16], 1: [1], 20: [19], 50: [243] };
  return {
    encounters: [],
    locations: { "100": [10], "101": [11, 12], "102": [20] },
    routeIds: [1, 10, 11, 12, 20, 50],
    staticRouteIds: new Set([1, 50]),
    starterRouteId: null,
    routeFamilies: (r) => new Set((tables[r] ?? []).map((s) => FAMILY[s])),
    familyOf: (s) => FAMILY[s] ?? s,
    inDex: () => true,
    badgeCaps: [101, 102, null, null, null, null, null, null],
    defeatedCapIds: new Set(),
    isDefaultName: (_s, name) => name === name.toUpperCase(),
    lastTakenNicknames: {},
    openDeathKeys: new Set(),
    openCatchKeys: new Set(),
    ...over,
  };
}

const enc = (over: Partial<KnownEncounter> & { id: number; routeId: number }): KnownEncounter => ({
  pokemonId: 16,
  currentPokemonId: 16,
  nickname: null,
  gameKey: null,
  alive: true,
  ...over,
});

describe("reconcile: catches", () => {
  it("enters a catch when exactly one free route fits", () => {
    const steps = reconcile(
      { party: [mon({ gameKey: "a", species: 16, metLocation: 100, nickname: "Federn", shiny: true })], box: [], badges: null },
      ctx(),
    );
    expect(steps).toEqual([{ kind: "catch", routeId: 10, gameKey: "a", pokemonId: 16, nickname: "Federn", shiny: true }]);
  });

  it("picks between a place's routes by species, and asks when that does not decide", () => {
    const byPikachu = reconcile({ party: [mon({ gameKey: "p", species: 25, metLocation: 101 })], box: [], badges: null }, ctx());
    expect(byPikachu).toMatchObject([{ kind: "catch", routeId: 11 }]);
    const pidgey = reconcile({ party: [mon({ gameKey: "q", species: 16, metLocation: 101 })], box: [], badges: null }, ctx());
    expect(pidgey).toMatchObject([{ kind: "proposeCatch", gameKey: "q", routeIds: [11, 12] }]);
  });

  it("proposes instead of overwriting when the route is taken", () => {
    const steps = reconcile(
      { party: [mon({ gameKey: "b", species: 19, metLocation: 100 })], box: [], badges: null },
      ctx({ encounters: [enc({ id: 1, routeId: 10, pokemonId: 25, currentPokemonId: 25 })] }),
    );
    expect(steps).toMatchObject([{ kind: "proposeCatch", gameKey: "b", routeIds: [10] }]);
  });

  it("places a starter or a roamer by species when the location names no route", () => {
    expect(reconcile({ party: [mon({ gameKey: "s", species: 1, metLocation: 999 })], box: [], badges: null }, ctx())).toMatchObject([
      { kind: "catch", routeId: 1 },
    ]); // a gift on a static route, found by species
    expect(reconcile({ party: [], box: [mon({ gameKey: "r", species: 243, metLocation: 102 })], badges: null }, ctx())).toMatchObject([
      { kind: "catch", routeId: 50 },
    ]);
    // An ordinary wild catch on that route stays there
    expect(reconcile({ party: [mon({ gameKey: "w", species: 19, metLocation: 102 })], box: [], badges: null }, ctx())).toMatchObject([
      { kind: "catch", routeId: 20 },
    ]);
  });

  it("takes a player's very first Pokémon as the starter, and only then", () => {
    const none = (over: Partial<ReconcileContext>) => ctx({ starterRouteId: 1, ...over });
    expect(reconcile({ party: [mon({ gameKey: "x", species: 4, metLocation: 88 })], box: [], badges: null }, none({}))).toMatchObject([
      { kind: "catch", routeId: 1 },
    ]);
    expect(
      reconcile({ party: [mon({ gameKey: "x", species: 4, metLocation: 88 })], box: [], badges: null }, none({ encounters: [enc({ id: 2, routeId: 10 })] })),
    ).toMatchObject([{ kind: "proposeCatch" }]);
  });

  it("gives an entry made before switching on its game key instead of a twin", () => {
    const steps = reconcile(
      { party: [mon({ gameKey: "c", species: 17, metLocation: 100 })], box: [], badges: null },
      ctx({ encounters: [enc({ id: 7, routeId: 10, pokemonId: 16, currentPokemonId: 16 })] }),
    );
    expect(steps).toEqual([{ kind: "linkKey", encounterId: 7, gameKey: "c" }]);
  });

  it("ignores eggs and does not propose twice", () => {
    expect(reconcile({ party: [mon({ gameKey: "e", species: 16, metLocation: 100, isEgg: true })], box: [], badges: null }, ctx())).toEqual([]);
    const again = reconcile(
      { party: [mon({ gameKey: "q", species: 16, metLocation: 101 })], box: [], badges: null },
      ctx({ openCatchKeys: new Set(["q"]) }),
    );
    expect(again).toEqual([]);
  });
});

describe("reconcile: known Pokémon", () => {
  const known = enc({ id: 3, routeId: 10, gameKey: "k", pokemonId: 16, currentPokemonId: 16 });

  it("follows an evolution", () => {
    expect(reconcile({ party: [mon({ gameKey: "k", species: 17 })], box: [], badges: null }, ctx({ encounters: [known] }))).toEqual([
      { kind: "evolve", encounterId: 3, pokemonId: 17 },
    ]);
  });

  it("takes a nickname over only while the app has none of its own", () => {
    const named = { party: [mon({ gameKey: "k", species: 16, nickname: "Wind" })], box: [], badges: null };
    expect(reconcile(named, ctx({ encounters: [known] }))).toEqual([{ kind: "setNickname", encounterId: 3, gameKey: "k", nickname: "Wind" }]);
    expect(reconcile(named, ctx({ encounters: [{ ...known, nickname: "Mine" }] }))).toEqual([]);
    expect(reconcile(named, ctx({ encounters: [{ ...known, nickname: "Old" }], lastTakenNicknames: { k: "Old" } }))).toHaveLength(1);
    // Gen 3: the species name in capitals is no nickname
    expect(reconcile({ party: [mon({ gameKey: "k", species: 16, nickname: "TAUBSI" })], box: [], badges: null }, ctx({ encounters: [known] }))).toEqual([]);
  });

  it("proposes a death at 0 HP, once, and withdraws it when the HP come back", () => {
    const down = { party: [mon({ gameKey: "k", species: 16, hp: 0 })], box: [], badges: null };
    expect(reconcile(down, ctx({ encounters: [known] }))).toEqual([{ kind: "proposeDeath", encounterId: 3, gameKey: "k", pokemonId: 16 }]);
    expect(reconcile(down, ctx({ encounters: [known], openDeathKeys: new Set(["k"]) }))).toEqual([]);
    expect(reconcile(down, ctx({ encounters: [{ ...known, alive: false }] }))).toEqual([]);
    const up = { party: [mon({ gameKey: "k", species: 16, hp: 12 })], box: [], badges: null };
    expect(reconcile(up, ctx({ encounters: [known], openDeathKeys: new Set(["k"]) }))).toEqual([
      { kind: "withdraw", proposal: "DEATH", gameKey: "k" },
    ]);
  });

  it("deletes nothing when Pokémon vanish (an older save)", () => {
    expect(reconcile({ party: [], box: [], badges: null }, ctx({ encounters: [known] }))).toEqual([]);
  });
});

describe("reconcile: badges and the team", () => {
  it("ticks a badge's fight off, never back", () => {
    const steps = reconcile({ party: [], box: [], badges: [true, true, false, false, false, false, false, false] }, ctx({ defeatedCapIds: new Set([101]) }));
    expect(steps).toEqual([{ kind: "capDefeated", levelCapId: 102 }]);
    expect(reconcile({ party: [], box: [], badges: [false, false, false, false, false, false, false, false] }, ctx({ defeatedCapIds: new Set([101]) }))).toEqual([]);
  });

  it("follows the team only once every connected player agrees", () => {
    expect(teamTarget([[3, 1, 2], [1, 2, 3]])).toEqual([1, 2, 3]);
    expect(teamTarget([[1, 2], [1, 3]])).toBeNull();
    expect(teamTarget([[4], null])).toEqual([4]);
    expect(teamTarget([null, null])).toBeNull();
  });
});
