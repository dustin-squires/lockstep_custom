// Server side of the game data's encounter tables and opponent teams: what a
// run-scoped page hands its client view. null when the run may not see them
// (randomized or not answered - runSettings.ts showsGameKnowledge) or the pack
// has none. Names are resolved here, in the page's language, and only those
// the tables use travel to the client.
import type { GameInfo } from "@/lib/data";
import type { EncounterTable, TrainerTable } from "@/lib/battleData";
import type { Lang } from "@/lib/i18n/dictionary";
import { localizeName, type LocalizedNames } from "@/lib/i18n/localize";
import { displayNameWithForm } from "@/lib/forms";
import { showsGameKnowledge, type RunSettings } from "@/lib/runSettings";
import {
  getBattleNamesForGame,
  getEncountersForGame,
  getMovesForGame,
  getPokemonByIdForGame,
  getTrainersForGame,
} from "@/lib/gameData";
import type { Player } from "@/generated/prisma/enums";
import {
  isStarterRoute,
  starterVariants,
  visibleTrainers,
  type KnowledgeData,
  type ShownTrainer,
  type StarterVariant,
} from "@/lib/battleKnowledge";
import { getRoutes } from "@/lib/data";
import { prisma } from "@/lib/prisma";

// Each player's starter variant from the run's catches on the starter route.
export async function runStarters(runId: number, game: GameInfo, players: readonly Player[]): Promise<Map<Player, StarterVariant>> {
  const starterIds = new Set(getRoutes(game.id).filter(isStarterRoute).map((r) => r.id));
  if (starterIds.size === 0) return new Map();
  const encounters = await prisma.encounter.findMany({
    where: { runId, routeId: { in: [...starterIds] } },
    select: { routeId: true, player: true, pokemonId: true },
  });
  return starterVariants(players, starterIds, encounters, (id) => getPokemonByIdForGame(game, id)?.types);
}

// The Journey's opponent teams: every trainer that is a level-cap fight, by
// cap id, the rival's team picked by the players' starters; names reduced to
// what those teams use.
export function getCapOpponents(
  game: GameInfo,
  settings: Pick<RunSettings, "randomized">,
  lang: Lang,
  starters: ReadonlyMap<Player, StarterVariant>,
): { byCap: Record<number, ShownTrainer[]>; names: KnowledgeData["names"] } | null {
  const knowledge = getKnowledgeData(game, settings, lang);
  if (!knowledge) return null;
  const byCap: Record<number, ShownTrainer[]> = {};
  const ids = new Set<number>();
  const moves = new Set<string>();
  const items = new Set<string>();
  const abilities = new Set<string>();
  const natures = new Set<string>();
  for (const list of Object.values(knowledge.trainers)) {
    for (const trainer of visibleTrainers(list.filter((t) => t.levelCapId !== undefined), starters)) {
      (byCap[trainer.levelCapId!] ??= []).push(trainer);
      for (const mon of trainer.team) {
        ids.add(mon.pokemonId);
        if (mon.bodyId !== undefined) ids.add(mon.bodyId);
        mon.moves?.forEach((m) => moves.add(m));
        if (mon.item) items.add(mon.item);
        if (mon.ability) abilities.add(mon.ability);
        if (mon.nature) natures.add(mon.nature);
      }
    }
  }
  if (Object.keys(byCap).length === 0) return null;
  const only = <K extends string | number>(table: Record<K, string>, keys: Set<K>) =>
    Object.fromEntries([...keys].map((k) => [k, table[k]])) as Record<K, string>;
  const n = knowledge.names;
  return {
    byCap,
    names: {
      pokemon: only(n.pokemon, ids),
      moves: only(n.moves, moves),
      items: only(n.items, items),
      abilities: only(n.abilities, abilities),
      natures: only(n.natures, natures),
    },
  };
}

export function getKnowledgeData(
  game: GameInfo,
  settings: Pick<RunSettings, "randomized">,
  lang: Lang,
  routeIds?: ReadonlySet<number>,
): KnowledgeData | null {
  if (!showsGameKnowledge(settings)) return null;
  const allEncounters = getEncountersForGame(game);
  const allTrainers = getTrainersForGame(game);
  if (!allEncounters && !allTrainers) return null;
  const pick = <T,>(table: Record<string, T> | null): Record<string, T> => {
    if (!table) return {};
    if (!routeIds) return table;
    return Object.fromEntries(Object.entries(table).filter(([id]) => routeIds.has(Number(id))));
  };
  const encounters: EncounterTable = pick(allEncounters);
  const trainers: TrainerTable = pick(allTrainers);

  const pokemonIds = new Set<number>();
  const moves = new Set<string>();
  const items = new Set<string>();
  const abilities = new Set<string>();
  const natures = new Set<string>();
  for (const list of Object.values(encounters)) for (const slot of list) pokemonIds.add(slot.pokemonId);
  for (const list of Object.values(trainers)) {
    for (const trainer of list) {
      for (const mon of trainer.team) {
        pokemonIds.add(mon.pokemonId);
        if (mon.bodyId !== undefined) pokemonIds.add(mon.bodyId);
        mon.moves?.forEach((m) => moves.add(m));
        if (mon.item) items.add(mon.item);
        if (mon.ability) abilities.add(mon.ability);
        if (mon.nature) natures.add(mon.nature);
      }
    }
  }
  const moveTable = getMovesForGame(game, lang);
  const named = getBattleNamesForGame(game);
  // English-only names (a hack's own items) fall back like localizeName does.
  const nameOf = <T extends { names: Record<string, string> }>(table: Record<string, T>, slug: string) => {
    const names = table[slug]?.names;
    return names ? localizeName({ de: names.de ?? names.en, en: names.en, ...names } as LocalizedNames, lang) : slug;
  };
  const allTrainerList = Object.values(allTrainers ?? {}).flat();
  return {
    encounters,
    trainers,
    bossesOnly: allTrainerList.length > 0 && allTrainerList.every((t) => t.levelCapId !== undefined),
    names: {
      pokemon: Object.fromEntries(
        [...pokemonIds].map((id) => {
          const p = getPokemonByIdForGame(game, id);
          return [id, p ? displayNameWithForm(p, lang) : `#${id}`];
        }),
      ),
      moves: Object.fromEntries([...moves].map((m) => [m, nameOf(moveTable, m)])),
      items: Object.fromEntries([...items].map((i) => [i, nameOf(named.items, i)])),
      abilities: Object.fromEntries([...abilities].map((a) => [a, nameOf(named.abilities, a)])),
      natures: Object.fromEntries([...natures].map((n) => [n, nameOf(named.natures, n)])),
    },
  };
}
