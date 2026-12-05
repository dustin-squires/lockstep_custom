import { describe, expect, it } from "vitest";
import {
  BATTLE_MON_SIZE,
  battleSpan,
  findBattleMons,
  findGen4BattleMons,
  gen4OtId,
  GEN4_BATTLE_MON_SIZE,
  GEN4_BATTLE_SPAN,
  readGen4Opponent,
  readOpponent,
  findGen5Clients,
  findGen5OwnParams,
  gen5ClientPointers,
  gen5Param,
  GEN5_CLIENTS_SPAN,
  readGen5Opponent,
} from "@/lib/sync/battle";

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

// Gen 4 battle copies as HeartGold and Platinum keep them (read from their
// memory on 2026-12-01): 0xC0 bytes per battler, national dex number at 0,
// level 0x34, HP 0x4C (s32), max HP 0x50, personality 0x68, status 0x6C,
// trainer id 0x74 (secret id in the upper half)
function gen4BattleMon(mem: Uint8Array, at: number, mon: { species: number; level: number; hp: number; maxHp: number; pid: number; status?: number; ot: number }) {
  const view = new DataView(mem.buffer);
  view.setUint16(at, mon.species, true);
  mem[at + 0x34] = mon.level;
  view.setInt32(at + 0x4c, mon.hp, true);
  view.setUint32(at + 0x50, mon.maxHp, true);
  view.setUint32(at + 0x68, mon.pid, true);
  view.setUint32(at + 0x6c, mon.status ?? 0, true);
  view.setUint32(at + 0x74, mon.ot, true);
}

describe("the fight going on (Gen 4)", () => {
  const me = gen4OtId("cbba570a");
  const roserade = { species: 407, level: 19, hp: 57, maxHp: 57, pid: 0x09e438bb, ot: me };
  const sunkern = { species: 207, level: 2, hp: 14, maxHp: 14, pid: 0x00fcfe88, ot: 0x2b546e58 };

  it("stores the trainer id with the secret id in the upper half", () => {
    expect(gen4OtId("cbba570a")).toBe(0x570acbba);
  });

  it("finds the battle copies by the player's Pokémon in front of a plausible opponent", () => {
    const mem = new Uint8Array(0x2000);
    gen4BattleMon(mem, 0x100, roserade); // a lone copy, no opponent behind it
    gen4BattleMon(mem, 0x1000, roserade);
    gen4BattleMon(mem, 0x10c0, sunkern);
    expect(findGen4BattleMons(mem, 0x022c5000, [roserade.pid], me)).toBe(0x022c6000);
    expect(findGen4BattleMons(mem, 0x022c5000, [0x1234], me)).toBeNull();
  });

  it("reads the opponent, its fight being its whole team when known", () => {
    const mem = new Uint8Array(GEN4_BATTLE_SPAN);
    gen4BattleMon(mem, 0, roserade);
    gen4BattleMon(mem, GEN4_BATTLE_MON_SIZE, { ...sunkern, hp: 9, status: 0x10 });
    expect(readGen4Opponent(mem, [roserade.pid], me, [0x0043a388, sunkern.pid])).toEqual({
      pid: sunkern.pid,
      battle: "43a388.fcfe88",
      species: 207,
      level: 2,
      hp: 9,
      maxHp: 14,
      status: "burn",
      wild: false,
    });
    // Team unknown (or not the opponent's): the fight is the Pokémon alone
    expect(readGen4Opponent(mem, [roserade.pid], me, null)?.battle).toBe("fcfe88");
    expect(readGen4Opponent(mem, [roserade.pid], me, [0x1])?.battle).toBe("fcfe88");
  });

  it("marks a wild Pokémon by the player's own trainer id", () => {
    const mem = new Uint8Array(GEN4_BATTLE_SPAN);
    gen4BattleMon(mem, 0, roserade);
    gen4BattleMon(mem, GEN4_BATTLE_MON_SIZE, { species: 72, level: 6, hp: 22, maxHp: 22, pid: 0x6f80ea62, ot: me });
    expect(readGen4Opponent(mem, [roserade.pid], me, null)?.wild).toBe(true);
  });

  it("sees no fight once the copies are gone or belong to someone else", () => {
    expect(readGen4Opponent(new Uint8Array(GEN4_BATTLE_SPAN), [roserade.pid], me, null)).toBeNull();
    const mem = new Uint8Array(GEN4_BATTLE_SPAN);
    gen4BattleMon(mem, 0, { ...roserade, ot: 0x1 });
    gen4BattleMon(mem, GEN4_BATTLE_MON_SIZE, sunkern);
    expect(readGen4Opponent(mem, [roserade.pid], me, null)).toBeNull();
  });
});

// Gen 5, synthetic: laid out as PokeDaisy describes the retail games' battle
// (BPP_CORE_PARAM heads, the main module's two lists of battlers); to be
// replaced by real memory after the probe run
describe("the fight going on (Gen 5, synthetic)", () => {
  const BASE = 0x02260000;
  function head(mem: Uint8Array, at: number, p: { src: number; species: number; maxHp: number; hp: number; level: number; id: number }) {
    const v = new DataView(mem.buffer);
    v.setUint32(at, p.src, true);
    v.setUint16(at + 0x0c, p.species, true);
    v.setUint16(at + 0x0e, p.maxHp, true);
    v.setUint16(at + 0x10, p.hp, true);
    mem[at + 0x18] = p.level;
    mem[at + 0x19] = p.id;
  }
  const team = [
    { species: 498, level: 12, maxHp: 38 },
    { species: 519, level: 10, maxHp: 30 },
  ];
  function battle() {
    const mem = new Uint8Array(0x4000);
    const v = new DataView(mem.buffer);
    // The player's battle objects, then the opponent's (ids 12, 13)
    head(mem, 0x1000, { src: 0x02100000, species: 498, maxHp: 38, hp: 30, level: 12, id: 0 });
    head(mem, 0x1300, { src: 0x02100100, species: 519, maxHp: 30, hp: 30, level: 10, id: 1 });
    head(mem, 0x2000, { src: 0x02180000, species: 504, maxHp: 25, hp: 7, level: 9, id: 13 });
    head(mem, 0x2300, { src: 0x02180100, species: 506, maxHp: 28, hp: 28, level: 9, id: 12 });
    // The lists: the player's side, then the opponent's (the Pokémon out first)
    const lists = 0x3000;
    v.setUint32(lists, BASE + 0x1000, true);
    v.setUint32(lists + 4, BASE + 0x1300, true);
    v.setUint32(lists + 0x18, 2, true);
    v.setUint32(lists + 0x1c, BASE + 0x2000, true);
    v.setUint32(lists + 0x1c + 4, BASE + 0x2300, true);
    v.setUint32(lists + 0x1c + 0x18, 2, true);
    return mem;
  }

  it("finds the player's battle objects by species, level and max HP", () => {
    expect(findGen5OwnParams(battle(), BASE, team)).toEqual([BASE + 0x1000, BASE + 0x1300]);
    // A Pokémon of another level is someone else's
    expect(findGen5OwnParams(battle(), BASE, [{ ...team[0], level: 13 }])).toEqual([]);
  });

  it("finds the lists of battlers through the player's battle objects", () => {
    const mem = battle();
    const at = findGen5Clients(mem, BASE, new Set([BASE + 0x1000, BASE + 0x1300]));
    expect(at).toBe(BASE + 0x3000);
    const pointers = gen5ClientPointers(mem.subarray(at! - BASE, at! - BASE + GEN5_CLIENTS_SPAN));
    expect(pointers).toEqual({ own: BASE + 0x1000, foes: [BASE + 0x2000, BASE + 0x2300] });
    expect(findGen5Clients(mem, BASE, new Set())).toBeNull();
  });

  it("reads the opponent out, the fight by its team, wild or a trainer's", () => {
    const mem = battle();
    const out = gen5Param(mem, 0x2000)!;
    const next = gen5Param(mem, 0x2300)!;
    const trainer = readGen5Opponent(
      [
        { param: out, pid: 0xbeef, trainer: "11112222" },
        { param: next, pid: 0xcafe, trainer: "11112222" },
      ],
      "aaaabbbb",
    );
    expect(trainer).toEqual({ pid: 0xbeef, battle: "beef.cafe", species: 504, level: 9, hp: 7, maxHp: 25, status: null, wild: false });
    const wild = readGen5Opponent([{ param: out, pid: 0x1234, trainer: "aaaabbbb" }], "aaaabbbb");
    expect(wild?.wild).toBe(true);
    // No record decoded: the fight is known by its battle objects
    expect(readGen5Opponent([{ param: out, pid: null, trainer: null }], "aaaabbbb")?.battle).toBe("504-9");
    expect(gen5Param(new Uint8Array(0x20))).toBeNull();
  });
});
