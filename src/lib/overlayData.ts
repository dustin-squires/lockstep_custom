// What the stream overlay shows, read on the server for one run: the team in
// slot order (one Pokémon per player and slot), the newest deaths, the badges,
// the next fight, a few counters and the overlay's own numbers. Built from the
// same helpers as the Overview tab so both always agree.
import type { Run } from "@/generated/prisma/client";
import { EncounterStatus, LinkStatus, type Player } from "@/generated/prisma/enums";
import { getGameOrDefault, getLevelCaps } from "@/lib/data";
import { getLearnsetForGame } from "@/lib/gameData";
import { failedRouteIdsOf, formedLinks, isFoldedDonor, teamLinkIds } from "@/lib/fusionGroups";
import { donorsByHost, encounterMonDepsFor, getDefeatedCapIds, movepoolResolver, teamsOf } from "@/lib/runPage";
import { computeRouteProgress } from "@/lib/progress";
import { applyRegionRule, levelCapsInRun } from "@/lib/regions";
import { evolutionOptions, parseRunSettings } from "@/lib/runSettings";
import { runPlayers } from "@/lib/players";
import { getRoutesForRun } from "@/lib/runRoutes";
import { localizeName, type LocalizedNames } from "@/lib/i18n/localize";
import { translations, type Lang } from "@/lib/i18n/dictionary";
import { parseOverlaySettings } from "@/lib/overlay";
import { prisma } from "@/lib/prisma";

export type OverlayMon = {
  pokemonId: number;
  bodyId: number | null;
  // The nickname when the run uses them and one is set, else the species
  name: string;
};

export type OverlayData = {
  runName: string;
  soulLink: boolean;
  players: {
    player: Player;
    label: string;
    // Deaths this player caused (SoulLink) or every death (Classic)
    deaths: number;
    caught: number;
  }[];
  // Team slots in order; each holds what every player has in that slot (null: nothing)
  team: { mons: (OverlayMon | null)[] }[];
  // Newest deaths first, at most GRAVEYARD_SIZE
  graveyard: { mons: (OverlayMon | null)[] }[];
  totalDeaths: number;
  badges: { id: number; nameEn: string; label: string; earned: boolean }[];
  nextFight: { name: string; location: string; level: number | null } | null;
  routes: { done: number; total: number };
  attempt: number | null;
  best: number | null;
};

const GRAVEYARD_SIZE = 12;

export async function getOverlayData(run: Run, lang: Lang): Promise<OverlayData> {
  const runId = run.id;
  const game = getGameOrDefault(run.gameId);
  const settings = parseRunSettings(run.settingsJson);
  const players = runPlayers(run.mode, run.playerCount);
  const soulLink = players.length > 1;
  const t = translations[lang];

  const allEncounters = await prisma.encounter.findMany({ where: { runId } });
  const routes = await getRoutesForRun(runId, run.gameId);
  const hiddenRoutes = new Set(routes.filter((r) => r.hidden).map((r) => r.id));
  const soulLinks = formedLinks(
    await prisma.soulLink.findMany({ where: { runId }, include: { encounters: true } }),
    failedRouteIdsOf(run.mode, allEncounters),
  );
  const evoOptions = evolutionOptions(run.gameId, settings);
  const deps = encounterMonDepsFor(game, evoOptions, lang);
  const donorByHostId = donorsByHost(allEncounters);
  const visibleEncounterIds = new Set(soulLinks.flatMap((link) => link.encounters.map((e) => e.id)));
  const ctx = { visibleEncounterIds, donorByHostId, deps, movepoolOf: movepoolResolver(game, getLearnsetForGame(game)) };
  const nicknameOf = new Map(allEncounters.map((e) => [e.id, e.nickname]));

  // One link's Pokémon in player order (a fusion donor is folded into its host)
  const monsOf = (link: (typeof soulLinks)[number]): (OverlayMon | null)[] => {
    const byPlayer = new Map(
      teamsOf([link], players, ctx).map(({ player, members }) => [player, members[0] ?? null] as const),
    );
    return players.map((player) => {
      const m = byPlayer.get(player);
      if (!m) return null;
      const nick = settings.nicknames ? nicknameOf.get(m.encounterId) : null;
      return { pokemonId: m.pokemonId, bodyId: m.bodyId ?? null, name: nick || m.name };
    });
  };

  const aliveLinks = soulLinks.filter((link) => link.status !== LinkStatus.DEAD);
  const onTeam = teamLinkIds(aliveLinks);
  const team = aliveLinks
    .filter((link) => onTeam.has(link.id))
    .sort((a, b) => (a.teamPosition ?? 99) - (b.teamPosition ?? 99))
    .map((link) => ({ mons: monsOf(link) }))
    .filter((slot) => slot.mons.some((m) => m !== null));

  const deadLinks = soulLinks
    .filter((link) => link.status === LinkStatus.DEAD)
    .sort((a, b) => (b.diedAt?.getTime() ?? 0) - (a.diedAt?.getTime() ?? 0));
  const graveyardAll = deadLinks.map((link) => ({ mons: monsOf(link) })).filter((g) => g.mons.some((m) => m !== null));

  const deathsBy = new Map<Player, number>(players.map((p) => [p, 0]));
  for (const link of deadLinks) {
    const who = soulLink ? link.deathPlayer : players[0];
    if (who) deathsBy.set(who, (deathsBy.get(who) ?? 0) + 1);
  }
  const caughtBy = new Map<Player, number>(players.map((p) => [p, 0]));
  for (const e of allEncounters) {
    if (e.status !== EncounterStatus.CAUGHT || hiddenRoutes.has(e.routeId)) continue;
    if (isFoldedDonor(e, visibleEncounterIds)) continue;
    caughtBy.set(e.player, (caughtBy.get(e.player) ?? 0) + 1);
  }

  const defeated = await getDefeatedCapIds(runId);
  const caps = levelCapsInRun(
    getLevelCaps(run.gameId).map((cap) => ({ ...cap, defeated: defeated.has(cap.id) })),
    settings,
  );
  const next = caps.find((cap) => !cap.defeated) ?? null;
  const progress = computeRouteProgress(applyRegionRule(routes, settings), allEncounters, players, settings.statics);
  const overlay = parseOverlaySettings(run.overlayJson);

  return {
    runName: run.name,
    soulLink,
    players: players.map((player) => ({
      player,
      label: settings.playerNames[player]?.trim() || t.player[player],
      deaths: deathsBy.get(player) ?? 0,
      caught: caughtBy.get(player) ?? 0,
    })),
    team,
    graveyard: graveyardAll.slice(0, GRAVEYARD_SIZE),
    totalDeaths: graveyardAll.length,
    badges: caps
      .filter((cap) => cap.badge !== null)
      .map((cap) => ({
        id: cap.id,
        nameEn: (cap.badge as LocalizedNames).en,
        label: localizeName(cap.badge as LocalizedNames, lang),
        earned: cap.defeated,
      })),
    nextFight: next
      ? { name: localizeName(next.names, lang), location: localizeName(next.location, lang), level: next.max_level }
      : null,
    routes: { done: progress.done, total: progress.total },
    attempt: overlay.attempt,
    best: overlay.best,
  };
}

