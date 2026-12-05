import { describe, expect, it } from "vitest";
import { reconcile, staticPlacesOf, teamTarget, type KnownEncounter, type ReconcileContext } from "@/lib/sync/reconcile";
import { DEFAULT_SYNC_POLICY, parseSyncPolicy, type SyncPolicy } from "@/lib/sync/policy";
import type { GameMon } from "@/lib/sync/gameMon";

// Families: 1-3 Bulbasaur line, 16-18 Pidgey line, 19-20 Rattata, 25 Pikachu alone
const FAMILY: Record<number, number> = { 1: 1, 2: 1, 3: 1, 16: 16, 17: 16, 18: 16, 19: 19, 20: 19, 25: 25, 243: 243 };

function mon(over: Partial<GameMon> & { gameKey: string; species: number }): GameMon {
  const battle = { moves: [], item: 0, ability: null, abilitySlot: 0, nature: 0, ivs: { hp: 0, atk: 0, def: 0, spe: 0, spa: 0, spd: 0 }, evs: { hp: 0, atk: 0, def: 0, spe: 0, spa: 0, spd: 0 } };
  return { nickname: null, isEgg: false, metLocation: 0, shiny: false, form: 0, level: 5, hp: 20, battle, ...over };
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

  it("finds the starter by species when it does not lead the party", () => {
    // Switched on mid-game: a Rattata leads, the Venusaur from the hometown is the starter
    const steps = reconcile(
      {
        party: [mon({ gameKey: "r", species: 20, metLocation: 102 }), mon({ gameKey: "v", species: 3, metLocation: 88 })],
        box: [],
        badges: null,
      },
      ctx({ starterRouteId: 1 }),
    );
    expect(steps).toMatchObject([
      { kind: "catch", gameKey: "r", routeId: 20 },
      { kind: "catch", gameKey: "v", routeId: 1 },
    ]);
  });

  it("gives an entry made before switching on its game key instead of a twin", () => {
    const steps = reconcile(
      { party: [mon({ gameKey: "c", species: 17, metLocation: 100 })], box: [], badges: null },
      ctx({ encounters: [enc({ id: 7, routeId: 10, pokemonId: 16, currentPokemonId: 16 })] }),
    );
    expect(steps).toEqual([{ kind: "linkKey", encounterId: 7, gameKey: "c" }]);
  });

  it("never enters a twin beside an entry typed in by hand on another route", () => {
    // Pidgey typed in on route 20 by hand; the game says it was met at place 100 (route 10)
    const steps = reconcile(
      { party: [mon({ gameKey: "w", species: 16, metLocation: 100 })], box: [], badges: null },
      ctx({ encounters: [enc({ id: 9, routeId: 20, pokemonId: 16, currentPokemonId: 16 })] }),
    );
    expect(steps).toEqual([{ kind: "proposeCatch", gameKey: "w", pokemonId: 16, nickname: null, shiny: false, routeIds: [10] }]);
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

describe("reconcile: what the run lets it do", () => {
  const policy = (over: Partial<SyncPolicy>): SyncPolicy => ({ ...DEFAULT_SYNC_POLICY, ...over });
  const known = enc({ id: 7, routeId: 10, gameKey: "k", pokemonId: 16, currentPokemonId: 16 });

  it("reads a stored policy, with every unknown or missing value at its default", () => {
    expect(parseSyncPolicy("")).toEqual({ catches: "auto", badges: "auto", deaths: "propose" });
    expect(parseSyncPolicy('{"catches":"off","deaths":"auto","badges":"sometimes"}')).toEqual({ catches: "off", badges: "auto", deaths: "auto" });
    expect(parseSyncPolicy("not json")).toEqual(DEFAULT_SYNC_POLICY);
  });

  it("catches 'propose': every new catch becomes a note with its route, once; known ones still follow the game", () => {
    const input = { party: [mon({ gameKey: "a", species: 16, metLocation: 100 }), mon({ gameKey: "k", species: 17, nickname: "Wind" })], box: [], badges: null };
    // Route 10 is taken by the known Pokémon, so the Pidgey from place 100 is proposed either way;
    // a catch that would be entered (Pikachu, place 101 -> route 11) is proposed too
    const pikachu = mon({ gameKey: "p", species: 25, metLocation: 101 });
    const steps = reconcile({ ...input, party: [...input.party, pikachu] }, ctx({ encounters: [known], policy: policy({ catches: "propose" }) }));
    expect(steps.filter((s) => s.kind === "catch")).toEqual([]);
    expect(steps).toContainEqual({ kind: "proposeCatch", gameKey: "p", pokemonId: 25, nickname: null, shiny: false, routeIds: [11] });
    expect(steps).toContainEqual({ kind: "evolve", encounterId: 7, pokemonId: 17 });
    expect(steps).toContainEqual({ kind: "setNickname", encounterId: 7, gameKey: "k", nickname: "Wind" });
    // The note is there (open or dismissed): not made again
    expect(reconcile(input, ctx({ encounters: [known], openCatchKeys: new Set(["a"]), policy: policy({ catches: "propose" }) })).filter((s) => s.kind === "proposeCatch")).toEqual([]);
  });

  it("the starter too is only proposed with catches 'propose'", () => {
    const steps = reconcile({ party: [mon({ gameKey: "s", species: 25, metLocation: 999 })], box: [], badges: null }, ctx({ starterRouteId: 1, policy: policy({ catches: "propose" }) }));
    expect(steps).toEqual([{ kind: "proposeCatch", gameKey: "s", pokemonId: 25, nickname: null, shiny: false, routeIds: [1] }]);
  });

  it("catches 'off': nothing about catches, evolutions or nicknames", () => {
    const input = { party: [mon({ gameKey: "a", species: 16, metLocation: 100 }), mon({ gameKey: "k", species: 17, nickname: "Wind" })], box: [], badges: null };
    expect(reconcile(input, ctx({ encounters: [known], policy: policy({ catches: "off" }) }))).toEqual([]);
  });

  it("badges 'propose' makes one note per fight, withdrawn once the fight is ticked; 'off' does nothing", () => {
    const input = { party: [], box: [], badges: [true, false, false, false, false, false, false, false] };
    expect(reconcile(input, ctx({ policy: policy({ badges: "propose" }) }))).toEqual([{ kind: "proposeBadge", levelCapId: 101, gameKey: "cap-101" }]);
    expect(reconcile(input, ctx({ openBadgeKeys: new Set(["cap-101"]), policy: policy({ badges: "propose" }) }))).toEqual([]);
    expect(reconcile(input, ctx({ openBadgeKeys: new Set(["cap-101"]), defeatedCapIds: new Set([101]), policy: policy({ badges: "propose" }) }))).toEqual([
      { kind: "withdraw", proposal: "BADGE", gameKey: "cap-101" },
    ]);
    expect(reconcile(input, ctx({ policy: policy({ badges: "off" }) }))).toEqual([]);
  });

  it("deaths 'auto' marks the link dead; 'off' does nothing", () => {
    const input = { party: [mon({ gameKey: "k", species: 16, hp: 0 })], box: [], badges: null };
    expect(reconcile(input, ctx({ encounters: [known], policy: policy({ deaths: "auto" }) }))).toEqual([{ kind: "death", encounterId: 7, gameKey: "k" }]);
    expect(reconcile(input, ctx({ encounters: [known], policy: policy({ deaths: "off" }) }))).toEqual([]);
    // A dismissed death note (still known) is not raised again, and goes away with HP
    expect(reconcile(input, ctx({ encounters: [known], openDeathKeys: new Set(["k"]) }))).toEqual([]);
  });
});

describe("reconcile: fights without a badge, from their trainer's flag", () => {
  // FireRed's numbers: the rival in Oak's lab (327) is fight 14, Brock (414) fight 101 with badge 1
  const trainerCaps = new Map([
    [327, 14],
    [414, 101],
  ]);
  const noBadges = [false, false, false, false, false, false, false, false];

  it("ticks a rival's fight off from the flag", () => {
    expect(reconcile({ party: [], box: [], badges: noBadges, wonTrainers: [327] }, ctx({ trainerCaps }))).toEqual([{ kind: "capDefeated", levelCapId: 14 }]);
  });

  it("makes one step when the badge and the leader's flag both say so", () => {
    const steps = reconcile({ party: [], box: [], badges: [true, ...noBadges.slice(1)], wonTrainers: [414] }, ctx({ trainerCaps }));
    expect(steps).toEqual([{ kind: "capDefeated", levelCapId: 101 }]);
  });

  it("follows the badges setting, and never unticks", () => {
    const input = { party: [], box: [], badges: noBadges, wonTrainers: [327] };
    expect(reconcile(input, ctx({ trainerCaps, policy: { catches: "auto", badges: "propose", deaths: "propose" } }))).toEqual([
      { kind: "proposeBadge", levelCapId: 14, gameKey: "cap-14" },
    ]);
    expect(reconcile(input, ctx({ trainerCaps, policy: { catches: "auto", badges: "off", deaths: "propose" } }))).toEqual([]);
    expect(reconcile(input, ctx({ trainerCaps, defeatedCapIds: new Set([14]) }))).toEqual([]);
    expect(reconcile({ party: [], box: [], badges: noBadges, wonTrainers: [] }, ctx({ trainerCaps, defeatedCapIds: new Set([14]) }))).toEqual([]);
  });
});

describe("reconcile: one species on several static places", () => {
  // Kecleon (352) stands on Route 119 and on Route 120; each has its own static place
  const tables: Record<number, number[]> = { 30: [], 31: [], 60: [352], 61: [352] };
  const kecleon = (metLocation: number) => ({ party: [mon({ gameKey: "k", species: 352, metLocation })], box: [], badges: null });
  const context = (staticPlaces?: Map<number, number>) =>
    ctx({
      locations: { "119": [30], "120": [31] },
      routeIds: [30, 31, 60, 61],
      staticRouteIds: new Set([60, 61]),
      routeFamilies: (r) => new Set(tables[r] ?? []),
      staticPlaces,
    });

  it("takes the static place at the place the game names", () => {
    const places = new Map([
      [60, 30],
      [61, 31],
    ]);
    expect(reconcile(kecleon(120), context(places))).toMatchObject([{ kind: "catch", routeId: 61 }]);
    expect(reconcile(kecleon(119), context(places))).toMatchObject([{ kind: "catch", routeId: 60 }]);
  });

  it("asks when the places are not known", () => {
    expect(reconcile(kecleon(120), context())).toMatchObject([{ kind: "proposeCatch", routeIds: [60, 61] }]);
  });

  it("reads each static place's route from the names", () => {
    const places = staticPlacesOf([
      { id: 30, type: "route", names: { en: "Route 119" } },
      { id: 31, type: "route", names: { en: "Route 12" } },
      { id: 60, type: "static", names: { en: "Kecleon Route 119" } },
      { id: 61, type: "static", names: { en: "Route 12 (Snorlax)" } },
      { id: 62, type: "static", names: { en: "Soaring Legendaries" } },
    ]);
    expect([...places]).toEqual([
      [60, 30],
      [61, 31],
    ]);
  });
});

describe("staticPlacesOf", () => {
  it("never takes a route whose name is only the start of a longer one", () => {
    const places = staticPlacesOf([
      { id: 1, type: "route", names: { en: "Route 11" } },
      { id: 2, type: "static", names: { en: "Kecleon Route 119" } },
      { id: 3, type: "static", names: { en: "Snorlax Route 11" } },
    ]);
    expect([...places]).toEqual([[3, 1]]);
  });
});
