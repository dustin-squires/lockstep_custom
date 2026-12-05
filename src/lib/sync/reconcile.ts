// The heart of the auto-tracking: what one player's game shows, compared with
// what the run already knows, turned into steps. Pure - no database, no clock -
// so every rule is tested on its own (docs/auto-tracking.md). The server side
// (apply.ts) carries the steps out through the same code paths as a click.
//
// The rules, in short:
// - a new catch is entered when exactly one free route fits; otherwise it is
//   proposed with the routes that could be meant;
// - evolutions and nicknames follow the game, but a nickname typed in the app wins;
// - a badge ticks its fight off, never back;
// - a Pokémon at 0 HP is only ever proposed as dead, and the proposal goes away
//   when its HP comes back;
// - nothing is ever deleted (loading an older save shows fewer Pokémon).
// The run's policy (policy.ts) turns each kind into an entry, a note or nothing:
// catches "propose" makes every new catch a note (its route preselected),
// badges "propose" a note per fight, deaths "auto" marks the link dead.
// A note a player dismissed stays known (open*Keys) and is not made again.
import type { GameMon } from "@/lib/sync/gameMon";
import { DEFAULT_SYNC_POLICY, type SyncPolicy } from "@/lib/sync/policy";

export type KnownEncounter = {
  id: number;
  routeId: number;
  pokemonId: number;
  currentPokemonId: number;
  nickname: string | null;
  gameKey: string | null;
  // The encounter's link is still alive (false: dead, or no link)
  alive: boolean;
};

export type ReconcileInput = {
  party: GameMon[];
  box: GameMon[];
  // Badges 1-8 as the game has them, null when they could not be read
  badges: boolean[] | null;
  // The game's numbers of the level-cap opponents it shows as defeated (their
  // trainer flags), null when they could not be read (Gen 4 for now)
  wonTrainers?: number[] | null;
};

export type ReconcileContext = {
  // This player's encounters in the run
  encounters: KnownEncounter[];
  // Game location number -> the pack's routes (locations.json)
  locations: Record<string, number[]>;
  // The run's routes that count (hidden routes and others' custom routes left out)
  routeIds: number[];
  // Of those, the static places (gifts, legendaries, roamers): a roamer carries
  // the route it was cornered on, but the run lists it under its own place
  staticRouteIds: ReadonlySet<number>;
  // A static place -> the ordinary route its name contains ("Kecleon Route
  // 119" -> Route 119): of several static places for one species, the one at
  // the place the game names wins
  staticPlaces?: ReadonlyMap<number, number>;
  // The pack's starter route: where the player's starter goes (see reconcile)
  starterRouteId: number | null;
  // Which species a route's encounter table names (encounters.json), as family ids
  routeFamilies: (routeId: number) => ReadonlySet<number>;
  familyOf: (species: number) => number;
  inDex: (species: number) => boolean;
  // Badge i (0-7) -> the level-cap fight it belongs to, if the pack has it
  badgeCaps: (number | null)[];
  // A level-cap opponent's trainer number in the game -> its fight
  trainerCaps?: ReadonlyMap<number, number>;
  defeatedCapIds: ReadonlySet<number>;
  // Gen 3 stores the species name as the name of a Pokémon never renamed
  isDefaultName: (species: number, name: string) => boolean;
  // The nickname last taken over from the game, per game key (so a name typed
  // in the app is never overwritten)
  lastTakenNicknames: Readonly<Record<string, string>>;
  // Notes already made, open or dismissed (a badge note's key is badgeKey(cap))
  openDeathKeys: ReadonlySet<string>;
  openCatchKeys: ReadonlySet<string>;
  openBadgeKeys?: ReadonlySet<string>;
  policy?: SyncPolicy;
};

export function badgeKey(levelCapId: number): string {
  return `cap-${levelCapId}`;
}

export type Step =
  | { kind: "catch"; routeId: number; gameKey: string; pokemonId: number; nickname: string | null; shiny: boolean }
  | { kind: "proposeCatch"; gameKey: string; pokemonId: number; nickname: string | null; shiny: boolean; routeIds: number[] }
  | { kind: "linkKey"; encounterId: number; gameKey: string }
  | { kind: "evolve"; encounterId: number; pokemonId: number }
  | { kind: "setNickname"; encounterId: number; gameKey: string; nickname: string }
  | { kind: "capDefeated"; levelCapId: number }
  | { kind: "proposeBadge"; levelCapId: number; gameKey: string }
  | { kind: "proposeDeath"; encounterId: number; gameKey: string; pokemonId: number }
  | { kind: "death"; encounterId: number; gameKey: string }
  | { kind: "withdraw"; proposal: "DEATH" | "CATCH" | "BADGE"; gameKey: string };

function nicknameOf(mon: GameMon, ctx: ReconcileContext): string | null {
  if (!mon.nickname) return null;
  return ctx.isDefaultName(mon.species, mon.nickname) ? null : mon.nickname;
}

export function reconcile(input: ReconcileInput, ctx: ReconcileContext): Step[] {
  const policy = ctx.policy ?? DEFAULT_SYNC_POLICY;
  const steps: Step[] = [];
  // catches "propose": a catch that would be entered becomes a note instead
  const enter = (routeId: number, mon: GameMon, nickname: string | null) => {
    if (policy.catches === "auto") {
      steps.push({ kind: "catch", routeId, gameKey: mon.gameKey, pokemonId: mon.species, nickname, shiny: mon.shiny });
    } else if (!ctx.openCatchKeys.has(mon.gameKey)) {
      steps.push({ kind: "proposeCatch", gameKey: mon.gameKey, pokemonId: mon.species, nickname, shiny: mon.shiny, routeIds: [routeId] });
    }
  };
  const byKey = new Map(ctx.encounters.filter((e) => e.gameKey).map((e) => [e.gameKey!, e]));
  const usedRoutes = new Set(ctx.encounters.map((e) => e.routeId));
  const runRoutes = new Set(ctx.routeIds);
  const linkedNow = new Set<number>(); // encounters given a key in this round
  const seen = new Set<string>();
  const mons = policy.catches === "off" ? [] : [...input.party, ...input.box].filter((mon) => !mon.isEgg);
  // The starter, while the player has nothing entered yet: a Pokémon of the
  // starter route's families (switched on mid-game, the starter need not lead
  // the party), else the very first one (a randomized starter)
  let starterKey: string | null = null;
  if (ctx.encounters.length === 0 && ctx.starterRouteId !== null) {
    const families = ctx.routeFamilies(ctx.starterRouteId);
    starterKey = (mons.find((mon) => families.has(ctx.familyOf(mon.species))) ?? mons[0])?.gameKey ?? null;
  }

  for (const mon of mons) {
    if (mon.isEgg || seen.has(mon.gameKey)) continue;
    seen.add(mon.gameKey);
    const known = byKey.get(mon.gameKey);
    const nickname = nicknameOf(mon, ctx);

    if (known) {
      if (mon.species !== known.currentPokemonId && ctx.inDex(mon.species)) {
        steps.push({ kind: "evolve", encounterId: known.id, pokemonId: mon.species });
      }
      const last = ctx.lastTakenNicknames[mon.gameKey];
      if (nickname && nickname !== known.nickname && (!known.nickname || known.nickname === last)) {
        steps.push({ kind: "setNickname", encounterId: known.id, gameKey: mon.gameKey, nickname });
      }
      continue;
    }

    const family = ctx.familyOf(mon.species);
    const fromLocation = (ctx.locations[String(mon.metLocation)] ?? []).filter((r) => runRoutes.has(r));
    // Where the species can be met: decides between several routes of one place,
    // and places the catches the location does not name (starters, roamers, gifts)
    const bySpecies = (routes: number[]) => routes.filter((r) => ctx.routeFamilies(r).has(family));
    const staticAll = bySpecies(ctx.routeIds.filter((r) => ctx.staticRouteIds.has(r)));
    const staticHere = staticAll.filter((r) => {
      const place = ctx.staticPlaces?.get(r);
      return place !== undefined && fromLocation.includes(place);
    });
    const staticHit = staticAll.length > 1 && staticHere.length > 0 ? staticHere : staticAll;
    const candidates =
      fromLocation.length > 0 && (bySpecies(fromLocation).length > 0 || staticHit.length === 0)
        ? fromLocation
        : staticHit.length > 0
          ? staticHit
          : bySpecies(ctx.routeIds);

    // Switched on mid-run: an entry without a game key on one of these routes,
    // of the same family, is this Pokémon - it gets the key instead of a twin
    const unkeyed = ctx.encounters.filter(
      (e) =>
        !e.gameKey &&
        !linkedNow.has(e.id) &&
        ctx.familyOf(e.currentPokemonId) === family &&
        (candidates.length === 0 || candidates.includes(e.routeId)),
    );
    if (unkeyed.length === 1) {
      linkedNow.add(unkeyed[0].id);
      steps.push({ kind: "linkKey", encounterId: unkeyed[0].id, gameKey: mon.gameKey });
      continue;
    }
    // An entry of this family typed in by hand on a route the game does not
    // name (a wrong route, or entered before switching on): never a second
    // entry beside it - a note lets the player sort it out
    const typedElsewhere = ctx.encounters.some(
      (e) => !e.gameKey && !linkedNow.has(e.id) && ctx.familyOf(e.currentPokemonId) === family,
    );

    // The starter goes to the starter route in every supported game (some packs
    // list the starters as gifts of the hometown, not the starter route)
    if (mon.gameKey === starterKey && ctx.starterRouteId !== null && !usedRoutes.has(ctx.starterRouteId)) {
      usedRoutes.add(ctx.starterRouteId);
      enter(ctx.starterRouteId, mon, nickname);
      continue;
    }
    const free = candidates.filter((r) => !usedRoutes.has(r));
    const preferred = free.length > 1 ? bySpecies(free) : free;
    const pick = preferred.length === 1 ? preferred : free.length === 1 ? free : [];
    if (pick.length === 1 && unkeyed.length === 0 && !typedElsewhere) {
      usedRoutes.add(pick[0]);
      enter(pick[0], mon, nickname);
    } else if (!ctx.openCatchKeys.has(mon.gameKey)) {
      steps.push({
        kind: "proposeCatch",
        gameKey: mon.gameKey,
        pokemonId: mon.species,
        nickname,
        shiny: mon.shiny,
        routeIds: (free.length > 0 ? free : candidates).slice(0, 20),
      });
    }
  }

  // A catch proposal whose Pokémon has meanwhile been entered (by hand, or accepted elsewhere) goes away
  for (const key of ctx.openCatchKeys) if (byKey.has(key)) steps.push({ kind: "withdraw", proposal: "CATCH", gameKey: key });

  const openBadges = ctx.openBadgeKeys ?? new Set<string>();
  // A won fight: from its badge, or (rivals, the League, any boss) from its
  // trainer's flag; one step per fight even when both say so
  const won = new Set<number>();
  if (input.badges) input.badges.forEach((has, i) => has && ctx.badgeCaps[i] != null && won.add(ctx.badgeCaps[i]!));
  for (const trainer of input.wonTrainers ?? []) {
    const cap = ctx.trainerCaps?.get(trainer);
    if (cap !== undefined) won.add(cap);
  }
  if (policy.badges !== "off") {
    for (const cap of won) {
      if (ctx.defeatedCapIds.has(cap)) continue;
      if (policy.badges === "auto") steps.push({ kind: "capDefeated", levelCapId: cap });
      else if (!openBadges.has(badgeKey(cap))) steps.push({ kind: "proposeBadge", levelCapId: cap, gameKey: badgeKey(cap) });
    }
  }
  // A badge note whose fight has meanwhile been ticked off goes away
  for (const key of openBadges) {
    const cap = Number(key.replace(/^cap-/, ""));
    if (ctx.defeatedCapIds.has(cap)) steps.push({ kind: "withdraw", proposal: "BADGE", gameKey: key });
  }

  const partyKeys = new Map(input.party.map((m) => [m.gameKey, m]));
  for (const mon of input.party) {
    const known = byKey.get(mon.gameKey);
    if (policy.deaths === "off" || !known || !known.alive || mon.hp !== 0 || ctx.openDeathKeys.has(mon.gameKey)) continue;
    if (policy.deaths === "auto") steps.push({ kind: "death", encounterId: known.id, gameKey: mon.gameKey });
    else steps.push({ kind: "proposeDeath", encounterId: known.id, gameKey: mon.gameKey, pokemonId: known.currentPokemonId });
  }
  for (const key of ctx.openDeathKeys) {
    const mon = partyKeys.get(key);
    if (mon && mon.hp !== null && mon.hp > 0) steps.push({ kind: "withdraw", proposal: "DEATH", gameKey: key });
  }
  return steps;
}

// SoulLink: the team in Lockstep is the links', shared by every player. It
// follows the games only once every connected player has the same links in
// their team; until then it stays as it is. Returns the link ids the team
// should hold, or null while the players disagree (or none is connected).
export function teamTarget(partyLinksByPlayer: (number[] | null)[]): number[] | null {
  const known = partyLinksByPlayer.filter((links): links is number[] => links !== null);
  if (known.length === 0) return null;
  const sets = known.map((links) => [...new Set(links)].sort((a, b) => a - b));
  const first = JSON.stringify(sets[0]);
  return sets.every((s) => JSON.stringify(s) === first) ? sets[0] : null;
}

// Each static place's ordinary route, from the names: the longest route name
// the static place's English name contains ("Lapras Union Cave" -> Union Cave,
// "Route 36 (Sudowoodo)" -> Route 36). The same rule scripts/fix-static-routes.mjs
// uses to fill those places.
export function staticPlacesOf(routes: readonly { id: number; type?: string; names: { en?: string } }[]): Map<number, number> {
  const ordinary = routes.filter((r) => r.type !== "static" && r.names.en).sort((a, b) => b.names.en!.length - a.names.en!.length);
  const out = new Map<number, number>();
  for (const r of routes) {
    if (r.type !== "static" || !r.names.en) continue;
    const place = ordinary.find((o) => namesPlace(r.names.en!, o.names.en!));
    if (place) out.set(r.id, place.id);
  }
  return out;
}

// "Kecleon Route 119" names Route 119, not Route 11: the route's name must end at a word's end
export function namesPlace(staticName: string, routeName: string): boolean {
  for (let at = staticName.indexOf(routeName); at >= 0; at = staticName.indexOf(routeName, at + 1)) {
    const after = staticName[at + routeName.length];
    if (after === undefined || !/[\p{L}\p{N}]/u.test(after)) return true;
  }
  return false;
}
