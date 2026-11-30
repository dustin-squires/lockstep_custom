import { describe, expect, it } from "vitest";
import { BATTLE_MON_SIZE, battleSpan, findBattleMons, readOpponent } from "@/lib/sync/battle";

// A battle copy (struct BattlePokemon) laid out as in FireRed's memory on 2026-11-30
function battleMon(o: { species: number; hp: number; maxHp: number; level: number; pid: number; otId: number; status?: number }): Uint8Array {
  const mon = new Uint8Array(BATTLE_MON_SIZE);
  const v = new DataView(mon.buffer);
  v.setUint16(0x00, o.species, true);
  v.setUint16(0x28, o.hp, true);
  mon[0x2a] = o.level;
  v.setUint16(0x2c, o.maxHp, true);
  v.setUint32(0x48, o.pid, true);
  v.setUint32(0x4c, o.status ?? 0, true);
  v.setUint32(0x54, o.otId, true);
  return mon;
}

const PLAYER_ID = 0xadfc71a7;
const TRAINER_ID = 0x12345678;
const span = battleSpan("frlg")!;

function battle(opponent: Uint8Array, outcome: number): Uint8Array {
  const mem = new Uint8Array(span);
  mem.set(battleMon({ species: 7, hp: 20, maxHp: 25, level: 9, pid: 0xaaaa0001, otId: PLAYER_ID }), 0);
  mem.set(opponent, BATTLE_MON_SIZE);
  mem[span - 1] = outcome;
  return mem;
}

describe("the fight going on (Gen 3)", () => {
  const onix = battleMon({ species: 95, hp: 33, maxHp: 33, level: 14, pid: 0x00101f88, otId: TRAINER_ID });

  it("reads the opponent's active Pokémon while the fight lasts", () => {
    expect(readOpponent(battle(onix, 0), "frlg", [0x00092688, 0x00101f88], PLAYER_ID)).toEqual({
      pid: 0x00101f88,
      battle: "101f88.92688",
      species: 95,
      level: 14,
      hp: 33,
      maxHp: 33,
      status: null,
      wild: false,
    });
  });

  it("knows a wild Pokémon by the player's trainer id, and reads its status", () => {
    const rattata = battleMon({ species: 19, hp: 4, maxHp: 15, level: 3, pid: 0x8d648112, otId: PLAYER_ID, status: 0x40 });
    expect(readOpponent(battle(rattata, 0), "frlg", [0x8d648112], PLAYER_ID)).toMatchObject({ species: 19, wild: true, status: "paralysis", hp: 4 });
  });

  it("sees no fight once it is over, or when the copy is not of the opponent's team", () => {
    expect(readOpponent(battle(onix, 1), "frlg", [0x00101f88], PLAYER_ID)).toBeNull(); // won
    expect(readOpponent(battle(onix, 4), "frlg", [0x00101f88], PLAYER_ID)).toBeNull(); // ran
    expect(readOpponent(battle(onix, 0), "frlg", [0x0badbeef], PLAYER_ID)).toBeNull(); // another fight's leftovers
  });

  it("finds the battle copies where the player's battler sits right before the opponent's", () => {
    const mem = new Uint8Array(0x2000);
    // A lone copy of the opponent (such a one lingers after the fight), then the real array
    mem.set(onix, 0x400);
    mem.set(battle(onix, 0), 0x1000);
    expect(findBattleMons(mem, 0x02000000, [0x00101f88], [0xaaaa0001])).toBe(0x02000000 + 0x1000);
    expect(findBattleMons(mem, 0x02000000, [0x00101f88], [0x0badbeef])).toBeNull();
  });
});
