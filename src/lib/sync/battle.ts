// The fight going on in a Gen 3 game: which Pokémon the player faces right
// now, from the game's own battle copies (struct BattlePokemon), found by
// structure like the team - no address per language. Client-safe and pure.
//
// Read from FireRed's memory on 2026-11-30 (docs/claude/idea-battle-opponent.md):
// the battle copies (gBattleMons, 0x58 bytes per battler: 0 the player's
// active Pokémon, 1 the opponent's, 2/3 in a double battle) stay in memory
// after the fight; the battle's outcome byte a fixed distance behind them
// is 0 while it lasts and 1 (won), 2 (lost), 4 (ran), 7 (caught) after it.
import { gen3National } from "@/lib/sync/gameMon";
import type { Engine } from "@/lib/sync/profiles";

export const BATTLE_MON_SIZE = 0x58;
const SPECIES = 0x00;
const HP = 0x28;
const LEVEL = 0x2a;
const MAX_HP = 0x2c;
const PERSONALITY = 0x48;
const STATUS = 0x4c;
const OT_ID = 0x54;

// gBattleOutcome behind gBattleMons, per engine (FireRed read from its
// memory; Ruby/Sapphire and Emerald from the decompilations, to be confirmed)
export const OUTCOME_OFFSET: Partial<Record<Engine, number>> = { frlg: 0x2a6, rs: 0x2a6, e: 0x2b6 };

// How much to read from gBattleMons on: the four battlers and the outcome byte
export function battleSpan(engine: Engine): number | null {
  const offset = OUTCOME_OFFSET[engine];
  return offset === undefined ? null : offset + 1;
}

export type Opponent = {
  // The Pokémon's personality value, and the fight's: the opponent's whole
  // team (a card follows one fight - every Pokémon the opponent sends out in
  // it - and not the next fight, even with the same species)
  pid: number;
  battle: string;
  species: number; // national dex number
  level: number;
  hp: number;
  maxHp: number;
  // Gen 3's status word: sleep turns in bits 0-2, then poison, burn, freeze, paralysis, bad poison
  status: "sleep" | "poison" | "burn" | "freeze" | "paralysis" | null;
  // A wild Pokémon carries the player's own trainer id until it is caught
  wild: boolean;
};

function statusOf(word: number): Opponent["status"] {
  if (word & 0x7) return "sleep";
  if (word & 0x88) return "poison";
  if (word & 0x10) return "burn";
  if (word & 0x20) return "freeze";
  if (word & 0x40) return "paralysis";
  return null;
}

// Where gBattleMons starts in a stretch of memory (`mem` starting at `base`):
// a battle copy carrying the personality of one of the opponent's Pokémon,
// with a copy of one of the player's Pokémon right before it (battler 0).
// Other copies of the opponent exist (one lingers after the fight), but only
// the real array has the player's battler in front.
export function findBattleMons(mem: Uint8Array, base: number, enemyPids: number[], playerPids: number[]): number | null {
  if (enemyPids.length === 0 || playerPids.length === 0) return null;
  const view = new DataView(mem.buffer, mem.byteOffset, mem.byteLength);
  const enemy = new Set(enemyPids.map((p) => p >>> 0));
  const player = new Set(playerPids.map((p) => p >>> 0));
  for (let at = BATTLE_MON_SIZE; at + BATTLE_MON_SIZE <= mem.length; at += 4) {
    if (!enemy.has(view.getUint32(at + PERSONALITY, true))) continue;
    if (player.has(view.getUint32(at - BATTLE_MON_SIZE + PERSONALITY, true))) return base + at - BATTLE_MON_SIZE;
  }
  return null;
}

// The opponent while a fight is on, from memory read at gBattleMons (at least
// battleSpan bytes); null when no fight is going on or the copy does not
// belong to the opponent's team (a new fight, the array moved).
export function readOpponent(battle: Uint8Array, engine: Engine, enemyPids: number[], playerId: number): Opponent | null {
  const offset = OUTCOME_OFFSET[engine];
  if (offset === undefined || battle.length <= offset) return null;
  if (battle[offset] !== 0) return null; // the fight is over
  const view = new DataView(battle.buffer, battle.byteOffset, battle.byteLength);
  const at = BATTLE_MON_SIZE; // battler 1, the opponent's active Pokémon
  if (!enemyPids.some((p) => p >>> 0 === view.getUint32(at + PERSONALITY, true))) return null;
  const species = gen3National(view.getUint16(at + SPECIES, true));
  if (species === null) return null;
  return {
    pid: view.getUint32(at + PERSONALITY, true) >>> 0,
    battle: enemyPids
      .map((p) => (p >>> 0).toString(16))
      .sort()
      .join("."),
    species,
    level: battle[at + LEVEL],
    hp: view.getUint16(at + HP, true),
    maxHp: view.getUint16(at + MAX_HP, true),
    status: statusOf(view.getUint32(at + STATUS, true)),
    wild: view.getUint32(at + OT_ID, true) >>> 0 === playerId >>> 0,
  };
}

// Gen 4 (Diamond/Pearl/Platinum, HeartGold/SoulSilver). Read from HeartGold's
// and Platinum's memory on 2026-12-01: the battle copies are 0xC0 bytes per
// battler (0 and 2 the player's side, 1 and 3 the opponent's), with the
// species as its national dex number. They live on the heap only while a
// fight lasts - after it nothing of them was left in any memory read - so
// "a valid array with the player's Pokémon in front" is the fight signal
// (Gen 4 has no outcome byte next to them).
export const GEN4_BATTLE_MON_SIZE = 0xc0;
export const GEN4_BATTLE_SPAN = 4 * GEN4_BATTLE_MON_SIZE;
const G4_SPECIES = 0x00;
const G4_LEVEL = 0x34;
const G4_HP = 0x4c;
const G4_MAX_HP = 0x50;
const G4_PERSONALITY = 0x68;
const G4_STATUS = 0x6c;
const G4_OT_ID = 0x74;

// The trainer id as the battle copies and party structs store it: the
// secret id in the upper half ("cbba570a" = id cbba, secret id 570a)
export function gen4OtId(playerId: string): number {
  return ((parseInt(playerId.slice(4, 8), 16) << 16) | parseInt(playerId.slice(0, 4), 16)) >>> 0;
}

function gen4BattleMonOk(view: DataView, at: number): boolean {
  const species = view.getUint16(at + G4_SPECIES, true);
  const level = view.getUint8(at + G4_LEVEL);
  const hp = view.getInt32(at + G4_HP, true);
  const maxHp = view.getUint32(at + G4_MAX_HP, true);
  return species >= 1 && species <= 493 && level >= 1 && level <= 100 && maxHp > 0 && maxHp < 1000 && hp >= 0 && hp <= maxHp && view.getUint32(at + G4_PERSONALITY, true) !== 0;
}

// Battler 0 is one of the player's own team (by personality and trainer id),
// battler 1 a Pokémon in a plausible state
function gen4BattleAt(view: DataView, at: number, playerPids: Set<number>, otId: number): boolean {
  return (
    playerPids.has(view.getUint32(at + G4_PERSONALITY, true) >>> 0) &&
    view.getUint32(at + G4_OT_ID, true) >>> 0 === otId &&
    gen4BattleMonOk(view, at) &&
    gen4BattleMonOk(view, at + GEN4_BATTLE_MON_SIZE)
  );
}

// Where the battle copies start in a stretch of memory, or null
export function findGen4BattleMons(mem: Uint8Array, base: number, playerPids: number[], otId: number): number | null {
  if (playerPids.length === 0) return null;
  const view = new DataView(mem.buffer, mem.byteOffset, mem.byteLength);
  const player = new Set(playerPids.map((p) => p >>> 0));
  for (let at = 0; at + 2 * GEN4_BATTLE_MON_SIZE <= mem.length; at += 4) {
    if (gen4BattleAt(view, at, player, otId >>> 0)) return base + at;
  }
  return null;
}

// The opponent from memory read at the battle copies (GEN4_BATTLE_SPAN
// bytes); null when no fight is on there. `enemyPids` is the opponent's whole
// team when known (the fight's id); otherwise the fight is the Pokémon alone.
export function readGen4Opponent(battle: Uint8Array, playerPids: number[], otId: number, enemyPids: number[] | null): Opponent | null {
  if (battle.length < 2 * GEN4_BATTLE_MON_SIZE) return null;
  const view = new DataView(battle.buffer, battle.byteOffset, battle.byteLength);
  if (!gen4BattleAt(view, 0, new Set(playerPids.map((p) => p >>> 0)), otId >>> 0)) return null;
  const at = GEN4_BATTLE_MON_SIZE;
  const pid = view.getUint32(at + G4_PERSONALITY, true) >>> 0;
  const team = enemyPids && enemyPids.some((p) => p >>> 0 === pid) ? enemyPids : [pid];
  return {
    pid,
    battle: team
      .map((p) => (p >>> 0).toString(16))
      .sort()
      .join("."),
    species: view.getUint16(at + G4_SPECIES, true),
    level: view.getUint8(at + G4_LEVEL),
    hp: view.getInt32(at + G4_HP, true),
    maxHp: view.getUint32(at + G4_MAX_HP, true),
    status: statusOf(view.getUint32(at + G4_STATUS, true)),
    wild: view.getUint32(at + G4_OT_ID, true) >>> 0 === otId >>> 0,
  };
}
