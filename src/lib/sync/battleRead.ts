// A tracked Pokémon's battle set, named: the game's move, item and ability
// numbers (gameMon.ts RawBattle) turned into the slugs data/moves.json,
// items.json and abilities.json use (data/sync/battle-indices.json, from
// scripts/generate-sync-battle-indices.mjs). A number the table does not know
// (a hack's own move or item) is left out rather than guessed.
import indices from "../../../data/sync/battle-indices.json";
import { NATURE_ORDER, type BattleSet, type StatSpread } from "@/lib/battleSet";
import type { GameMon, RawStats } from "@/lib/sync/gameMon";

const MOVES: Record<string, string> = indices.moves;
const ABILITIES: Record<string, string> = indices.abilities;
const ITEMS: Record<string, Record<string, string>> = indices.items;
const GEN3_ABILITIES: Record<string, string[]> = indices.gen3Abilities;

const spread = (raw: RawStats): StatSpread => ({
  hp: raw.hp,
  atk: raw.atk,
  def: raw.def,
  spa: raw.spa,
  spd: raw.spd,
  spe: raw.spe,
});

// The set the game shows right now (source "game"; `seen` is filled by
// mergeGameSet). Box Pokémon have no level in their data: null.
export function battleSetFromGame(mon: GameMon, generation: 3 | 4 | 5): BattleSet {
  const raw = mon.battle;
  const moves = raw.moves.filter((m) => m > 0).flatMap((m) => (MOVES[m] ? [MOVES[m]] : []));
  const ability =
    raw.ability !== null
      ? (ABILITIES[raw.ability] ?? null)
      : (GEN3_ABILITIES[mon.species]?.[raw.abilitySlot ?? 0] ?? null);
  return {
    level: mon.level,
    nature: NATURE_ORDER[raw.nature] ?? null,
    ability,
    item: raw.item > 0 ? (ITEMS[generation]?.[raw.item] ?? null) : null,
    moves: [...new Set(moves)].slice(0, 4),
    ivs: spread(raw.ivs),
    evs: spread(raw.evs),
    source: "game",
    seen: null,
  };
}
