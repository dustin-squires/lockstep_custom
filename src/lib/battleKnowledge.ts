// What a run is shown of the game data's encounter tables and opponent teams
// (battleData.ts): which rival team applies, decided from the run's starter.
// Client-safe and pure.
import type { Player } from "@/generated/prisma/enums";
import { STARTER_VARIANTS, type EncounterMethod, type EncounterTable, type Trainer, type TrainerTable } from "@/lib/battleData";

// What a run-scoped page hands its client view (knowledgeData.ts builds it):
// the tables keyed by route id plus the names they use, already localized.
export type KnowledgeData = {
  encounters: EncounterTable;
  trainers: TrainerTable;
  // The pack lists only its level-cap fights, not the ordinary trainers (docs/known-limitations.md)
  bossesOnly: boolean;
  names: {
    pokemon: Record<number, string>;
    moves: Record<string, string>;
    items: Record<string, string>;
    abilities: Record<string, string>;
    natures: Record<string, string>;
  };
};

export type StarterVariant = (typeof STARTER_VARIANTS)[number];

const TYPE_VARIANT: Record<string, StarterVariant> = {
  grass: "starter-grass",
  fire: "starter-fire",
  water: "starter-water",
};

// The pack's starter route: "Starter", or a place marked "(Starter)" (HeartGold's New Bark Town).
export function isStarterRoute(route: { names: { en?: string } }): boolean {
  const en = route.names.en ?? "";
  return en === "Starter" || /\(Starter\)/i.test(en);
}

// Each player's starter variant: the type of what they caught on the starter
// route (its first type that is grass, fire or water). A player without such a
// catch has none.
export function starterVariants(
  players: readonly Player[],
  starterRouteIds: ReadonlySet<number>,
  encounters: readonly { routeId: number; player: Player; pokemonId: number }[],
  typesOf: (pokemonId: number) => readonly string[] | undefined,
): Map<Player, StarterVariant> {
  const out = new Map<Player, StarterVariant>();
  for (const player of players) {
    const catch_ = encounters.find((e) => e.player === player && starterRouteIds.has(e.routeId));
    if (!catch_) continue;
    const variant = (typesOf(catch_.pokemonId) ?? []).map((t) => TYPE_VARIANT[t]).find(Boolean);
    if (variant) out.set(player, variant);
  }
  return out;
}

export type ShownTrainer = Trainer & {
  // A starter-variant team: the players whose starter it belongs to (empty =
  // shown because no starter is known yet).
  forPlayers?: Player[];
};

// The trainers of one place as a run sees them: a starter-variant team only
// when it matches a player's starter (with those players named); every variant
// while no player has a known starter. Other variants (a hack's difficulty) are
// all shown.
export function visibleTrainers(trainers: readonly Trainer[], starters: ReadonlyMap<Player, StarterVariant>): ShownTrainer[] {
  const known = starters.size > 0;
  const out: ShownTrainer[] = [];
  for (const trainer of trainers) {
    const variant = trainer.variant;
    if (!variant || !(STARTER_VARIANTS as readonly string[]).includes(variant)) {
      out.push(trainer);
      continue;
    }
    if (!known) {
      out.push({ ...trainer, forPlayers: [] });
      continue;
    }
    const players = [...starters].filter(([, v]) => v === variant).map(([p]) => p);
    if (players.length > 0) out.push({ ...trainer, forPlayers: players });
  }
  return out;
}

// A trainer's name in the run's ticks (TrainerCheck.trainerKey): the pack's
// trainer lists have no ids, so the trainer is named by what it is - class,
// name, starter variant and team. A regenerated list keeps the ticks of every
// trainer it did not change. FNV-1a over that text, 8 hex digits.
export function trainerKey(trainer: Trainer): string {
  const text = [
    trainer.class?.en ?? "",
    trainer.name.en,
    trainer.variant ?? "",
    trainer.team.map((m) => `${m.pokemonId}${m.bodyId !== undefined ? `+${m.bodyId}` : ""}@${m.level}`).join(","),
  ].join("|");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export const TRAINER_KEY_PATTERN = /^[0-9a-f]{8}$/;

// The order of "found here"'s methods within a place's area, the same in every game: what the player
// gets for sure first, the ordinary ways to find Pokémon next, then the special ones.
export const ENCOUNTER_METHOD_ORDER: readonly EncounterMethod[] = [
  "gift", "static", "walk", "dark-grass", "surf", "old-rod", "good-rod", "super-rod", "rock-smash", "headbutt",
  "rustling", "rippling-surf", "rippling-fish", "horde", "sos", "swarm", "radar", "honey", "radio", "hidden-grotto",
  "roaming", "egg", "trade", "other",
];
