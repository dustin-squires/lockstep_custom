import { describe, it, expect } from "vitest";
import {
  gameFingerprint,
  mergeGameSet,
  parseBattleSet,
  serializeBattleSet,
  type BattleSet,
} from "@/lib/battleSet";

const spread = (n: number) => ({ hp: n, atk: n, def: n, spa: n, spd: n, spe: n });

const full: BattleSet = {
  level: 42,
  nature: "adamant",
  ability: "intimidate",
  item: "leftovers",
  moves: ["earthquake", "crunch", "ice-fang", "dragon-dance"],
  ivs: spread(31),
  evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
  source: "manual",
  seen: null,
};

describe("parseBattleSet", () => {
  it("round-trips a full Gen 4 set", () => {
    expect(parseBattleSet(serializeBattleSet(full), 4)).toEqual(full);
  });

  it("drops what a generation does not have", () => {
    const gen2 = parseBattleSet({ ...full, ivs: spread(15) }, 2)!;
    expect(gen2.nature).toBeNull();
    expect(gen2.ability).toBeNull();
    expect(gen2.evs).toBeNull();
    expect(gen2.item).toBe("leftovers");
    expect(gen2.ivs).toEqual(spread(15));
    expect(parseBattleSet({ ...full, item: "leftovers" }, 1)!.item).toBeNull();
  });

  it("drops fields out of range, not the whole set", () => {
    const s = parseBattleSet({ ...full, level: 101, ivs: { ...spread(31), spe: 32 }, nature: "grumpy" }, 4)!;
    expect(s.level).toBeNull();
    expect(s.ivs).toBeNull();
    expect(s.nature).toBeNull();
    expect(s.moves).toHaveLength(4);
  });

  it("refuses EVs over 510 together", () => {
    expect(parseBattleSet({ ...full, evs: spread(100) }, 4)!.evs).toBeNull();
  });

  it("keeps four distinct moves at most", () => {
    const s = parseBattleSet({ moves: ["tackle", "tackle", "growl", "ember", "bite", "scratch"] }, 3)!;
    expect(s.moves).toEqual(["tackle", "growl", "ember", "bite"]);
  });

  it("is null for broken JSON or nothing usable", () => {
    expect(parseBattleSet("{", 4)).toBeNull();
    expect(parseBattleSet({ level: 0 }, 4)).toBeNull();
    expect(parseBattleSet(null, 4)).toBeNull();
  });
});

describe("mergeGameSet", () => {
  const reading: BattleSet = { ...full, source: "game", level: 43 };

  it("takes the reading when nothing or a game set is stored", () => {
    expect(mergeGameSet(null, reading)).toMatchObject({ level: 43, source: "game", seen: gameFingerprint(reading) });
    const stored = { ...reading, level: 40, seen: "00000000" };
    expect(mergeGameSet(stored, reading).level).toBe(43);
  });

  it("keeps a manual correction while the game shows the same", () => {
    const corrected: BattleSet = { ...reading, item: "choice-band", source: "manual", seen: gameFingerprint(reading) };
    expect(mergeGameSet(corrected, reading)).toBe(corrected);
  });

  it("lets the game win once it moves on", () => {
    const corrected: BattleSet = { ...reading, item: "choice-band", source: "manual", seen: gameFingerprint(reading) };
    const next = { ...reading, level: 44 };
    expect(mergeGameSet(corrected, next)).toMatchObject({ level: 44, item: "leftovers", source: "game" });
  });
});
