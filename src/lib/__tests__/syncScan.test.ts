import { describe, expect, it } from "vitest";
import { choosePlayerParty, findBoxMons, findBoxMonsPaced, findPartyWindows, findPartyWindowsPaced, isEmptySlot } from "@/lib/sync/scan";
import { decodeGen5Mon, gen4Crypt } from "@/lib/sync/gameMon";
import { profileFor } from "@/lib/sync/profiles";
import { findGen5Record, gen3Badges, gen4Badges, gen4RecordBadges, gen5BadgeByte } from "@/lib/sync/badges";
import { decodeGen5, encodeGen4, encodeGen5 } from "@/lib/sync/charmaps";
import { encodeGen3Mon, encodeGen4Mon, encodeGen5Mon, type MonSpec } from "./syncFixtures";

const PLAYER = { tid: 11111, sid: 22222 };
const RIVAL = { tid: 33333, sid: 44444 };

function memory(size: number, seed = 1): Uint8Array {
  // Noise that is never a Pokémon by accident
  const mem = new Uint8Array(size);
  let s = seed;
  for (let i = 0; i < size; i++) {
    s = (s * 1103515245 + 12345) >>> 0;
    mem[i] = s >>> 24;
  }
  return mem;
}

// An empty team slot as the games leave it (read from FireRed's memory on
// 2026-11-30): Gen 3 marks "no mail" with 0xFF at 0x55, Gen 4 encrypts the zeros.
function emptySlot(size: number): Uint8Array {
  const slot = new Uint8Array(size);
  if (size === 100) slot[0x55] = 0xff;
  else {
    gen4Crypt(new DataView(slot.buffer), 0x08, 136, 0);
    gen4Crypt(new DataView(slot.buffer, 136), 0, size - 136, 0);
  }
  return slot;
}

function placeParty(mem: Uint8Array, at: number, mons: MonSpec[], encode: (s: MonSpec) => Uint8Array, size: number) {
  for (let i = 0; i < 6; i++) mem.set(i < mons.length ? encode(mons[i]) : emptySlot(size), at + i * size);
}

describe("finding the team in memory", () => {
  it("knows an empty slot as the games leave it, and nothing else", () => {
    const gen3 = emptySlot(100);
    expect(isEmptySlot(gen3, 0, 3)).toBe(true);
    expect(isEmptySlot(new Uint8Array(100), 0, 3)).toBe(true);
    gen3[0x10] = 1;
    expect(isEmptySlot(gen3, 0, 3)).toBe(false);
    const gen4 = emptySlot(236);
    expect(gen4.some((b) => b !== 0)).toBe(true);
    expect(isEmptySlot(gen4, 0, 4)).toBe(true);
    expect(isEmptySlot(new Uint8Array(236), 0, 4)).toBe(true);
    gen4[0x20] ^= 1;
    expect(isEmptySlot(gen4, 0, 4)).toBe(false);
  });

  it("finds FireRed's team behind the opponent's, at any address", () => {
    const mem = memory(0x8000);
    const enemyAt = 0x1234;
    placeParty(mem, enemyAt, [1, 2, 3].map((n) => ({ pid: 900 + n, ...RIVAL, species: 16 + n })), encodeGen3Mon, 100);
    placeParty(mem, enemyAt + 600, [4, 7].map((n) => ({ pid: 100 + n, ...PLAYER, species: n })), encodeGen3Mon, 100);
    const windows = findPartyWindows(mem, 0x02000000, 3);
    expect(windows.map((w) => w.address - 0x02000000)).toEqual([enemyAt, enemyAt + 600]);
    const profile = profileFor("BPRD")!;
    const at = (address: number) => windows.some((w) => w.address === address);
    const player = choosePlayerParty(windows, profile, at);
    expect(player?.address).toBe(0x02000000 + enemyAt + 600);
    expect(player?.mons.map((m) => m.species)).toEqual([4, 7]);
  });

  it("never takes the save block's copy of the team for the live one", () => {
    const mem = new Uint8Array(0x30000);
    const team = [{ pid: 77, ...PLAYER, species: 4 }];
    new DataView(mem.buffer).setUint32(0x1000 - 4, 1, true);
    placeParty(mem, 0x1000, team, encodeGen3Mon, 100);
    placeParty(mem, 0x24000, [{ pid: 901, ...RIVAL, species: 16 }], encodeGen3Mon, 100);
    placeParty(mem, 0x24000 + 600, team, encodeGen3Mon, 100);
    const windows = findPartyWindows(mem, 0, 3);
    const empty = (address: number) => windows.some((w) => w.address === address) || isEmptySlot(mem, address, 3);
    const isCopy = (w: { address: number; mons: unknown[] }) => w.address >= 4 && new DataView(mem.buffer).getUint32(w.address - 4, true) === w.mons.length;
    expect(choosePlayerParty(windows, profileFor("BPRE")!, empty, isCopy)?.address).toBe(0x24000 + 600);
  });

  it("knows where each engine keeps its badge flags behind the save block's team copy", () => {
    // FireRed: copy at 0x38, flags at 0xEE0 (read from the game's memory with badge 1 set)
    expect(profileFor("BPRE")!.badgeFlags!.flagsFromParty).toBe(0xee0 - 0x38);
    expect(profileFor("BPGD")!.badgeFlags!.flagsFromParty).toBe(0xee0 - 0x38);
    expect(profileFor("BPEE")!.badgeFlags!.flagsFromParty).toBe(0x1270 - 0x238);
    expect(profileFor("AXVE")!.badgeFlags!.flagsFromParty).toBe(0x1220 - 0x238);
  });

  it("reads a Gen 4 trainer record's badges on its own, as the poller rereads it each round", () => {
    // HeartGold (2026-11-30): id at +0x10, badge byte at +0x1A, Falkner's badge won
    const record = new Uint8Array(0x20);
    new DataView(record.buffer).setUint32(0x10, 0x862cf19e, true);
    record[0x1a] = 0b0000_0001;
    expect(gen4RecordBadges(record)).toEqual([true, false, false, false, false, false, false, false]);
    expect(gen4RecordBadges(record.subarray(0, 0x10))).toBeNull();
  });

  it("reads the PC boxes but not a team member, nor the wild opponent of the last fight", () => {
    const mem = memory(0x4000, 3);
    // A box: two Pokémon back to back, then empty slots
    mem.set(encodeGen3Mon({ pid: 501, ...PLAYER, species: 19 }).subarray(0, 80), 0x1000);
    mem.set(encodeGen3Mon({ pid: 502, ...PLAYER, species: 10 }).subarray(0, 80), 0x1000 + 80);
    mem.fill(0, 0x1000 + 160, 0x1000 + 400);
    // FireRed's opponent party after a wild fight: one Pokémon with the player's id, then empty slots
    placeParty(mem, 0x2000, [{ pid: 503, ...PLAYER, species: 16, level: 3, hp: 14 }], encodeGen3Mon, 100);
    expect(findBoxMons(mem, 3).map((m) => m.species)).toEqual([19, 10]);
    // A Pokémon whose neighbour lies past the end cannot be checked, so it waits for the next read
    expect(findBoxMons(mem.subarray(0, 0x1000 + 200), 3).map((m) => m.species)).toEqual([19]);
  });

  it("reads Gen 4 boxes with their encrypted empty slots", () => {
    const mem = memory(0x2000, 5);
    const empty = emptySlot(236).subarray(0, 136);
    mem.set(encodeGen4Mon({ pid: 0x0badf00d, ...PLAYER, species: 393 }).subarray(0, 136), 0x400);
    for (let i = 1; i < 4; i++) mem.set(empty, 0x400 + i * 136);
    placeParty(mem, 0x1000, [{ pid: 0x0cafe000, ...PLAYER, species: 399 }], encodeGen4Mon, 236);
    expect(findBoxMons(mem, 4).map((m) => m.species)).toEqual([393]);
  });

  it("finds the same in pieces as in one go, also across a piece's border", async () => {
    const mem = memory(0x6000, 11);
    // A Gen 4 team straddling the border at 0x2000 (pieces of 0x2000 bytes), and box Pokémon on both sides of 0x4000
    placeParty(mem, 0x2000 - 300, [{ pid: 0x0a0a0a0a, ...PLAYER, species: 393 }, { pid: 0x0b0b0b0b, ...PLAYER, species: 396 }], encodeGen4Mon, 236);
    const empty = emptySlot(236).subarray(0, 136);
    mem.set(encodeGen4Mon({ pid: 0x0c0c0c0c, ...PLAYER, species: 399 }).subarray(0, 136), 0x4000 - 136);
    mem.set(encodeGen4Mon({ pid: 0x0d0d0d0d, ...PLAYER, species: 403 }).subarray(0, 136), 0x4000);
    mem.set(empty, 0x4000 + 136);
    let pauses = 0;
    const pause = async () => {
      pauses++;
    };
    const keyOf = (w: { address: number; mons: { gameKey: string }[] }) => `${w.address}:${w.mons.map((m) => m.gameKey).join(",")}`;
    const whole = findPartyWindows(mem, 0x02000000, 4).map(keyOf);
    const paced = (await findPartyWindowsPaced(mem, 0x02000000, 4, pause, 0x2000)).map(keyOf);
    expect(paced).toEqual(whole);
    expect(whole.length).toBeGreaterThan(0);
    expect(pauses).toBe(3);
    const boxWhole = findBoxMons(mem, 4).map((m) => m.gameKey).sort();
    const boxPaced = (await findBoxMonsPaced(mem, 4, pause, mem.length, 0x2000)).map((m) => m.gameKey).sort();
    expect(boxPaced).toEqual(boxWhole);
    expect(boxWhole).toHaveLength(2);
  });

  it("finds a Diamond/Pearl team and ignores noise", () => {
    const mem = memory(0x10000, 7);
    placeParty(mem, 0x4000, [{ pid: 0x11112222, ...PLAYER, species: 390 }, { pid: 0x33334444, ...PLAYER, species: 396 }], encodeGen4Mon, 236);
    const windows = findPartyWindows(mem, 0x02000000, 4);
    expect(windows).toHaveLength(1);
    expect(choosePlayerParty(windows, profileFor("ADAD")!, () => false)?.mons.map((m) => m.species)).toEqual([390, 396]);
  });

  it("knows the games by their code, in any language", () => {
    expect(profileFor("BPED")).toMatchObject({ engine: "e", language: "de" });
    expect(profileFor("IPKE")).toMatchObject({ engine: "hgss", generation: 4, language: "en" });
    expect(profileFor("ZZZZ")).toBeNull();
  });

  it("reads Gen 3 badges behind the save block's copy of the team", () => {
    const mem = new Uint8Array(0x8000);
    const team = [{ pid: 501, ...PLAYER, species: 4 }];
    placeParty(mem, 0x0200, team, encodeGen3Mon, 100);
    const copyAt = 0x1000;
    new DataView(mem.buffer).setUint32(copyAt - 4, 1, true);
    placeParty(mem, copyAt, team, encodeGen3Mon, 100);
    const profile = profileFor("BPRE")!;
    const flagsAt = copyAt + profile.badgeFlags!.flagsFromParty;
    const first = profile.badgeFlags!.firstFlag;
    for (const n of [0, 1, 4]) mem[flagsAt + ((first + n) >> 3)] |= 1 << ((first + n) & 7);
    const windows = findPartyWindows(mem, 0, 3);
    const live = windows.find((w) => w.address === 0x0200)!;
    expect(gen3Badges(mem, 0, windows, live, profile)).toEqual([true, true, false, false, true, false, false, false]);
  });

  it("reads Gen 4 badges from the trainer's record", () => {
    const mem = new Uint8Array(0x400);
    const at = 0x100;
    encodeGen4("Lucas", 8).forEach((w, i) => new DataView(mem.buffer).setUint16(at + i * 2, w, true));
    new DataView(mem.buffer).setUint32(at + 0x10, ((PLAYER.sid << 16) | PLAYER.tid) >>> 0, true);
    mem[at + 0x1a] = 0b0000_0111;
    const id = PLAYER.tid.toString(16).padStart(4, "0") + PLAYER.sid.toString(16).padStart(4, "0");
    expect(gen4Badges(mem, id)).toEqual([true, true, true, false, false, false, false, false]);
    expect(gen4Badges(mem, "ffffffff")).toBeNull();
  });
});

describe("Gen 3 save blocks before the first save", () => {
  it("finds SaveBlock1 through the player's name and id, past a look-alike", async () => {
    const { findSaveBlocks } = await import("@/lib/sync/badges");
    const spec = profileFor("BPRE")!.badgeFlags!;
    const mem = new Uint8Array(0x4000);
    const name = Uint8Array.from([0xbb, 0xbb, 0xbb, 0xff, 0xff, 0xff, 0xff]);
    const id = 0xadfc71a7;
    const place = (at: number, hasPokemon: boolean) => {
      mem.set(name, at);
      new DataView(mem.buffer).setUint32(at + 0x0a, id, true);
      const flags = at + spec.saveBlock2ToSaveBlock1! + spec.flagsInSaveBlock1!;
      if (hasPokemon) mem[flags + (spec.hasPokemonFlag! >> 3)] |= 1 << (spec.hasPokemonFlag! & 7);
    };
    place(0x100, false); // a look-alike: name and id, but no flags behind it
    place(0x400, true);
    expect(findSaveBlocks(mem, 0x02000000, id, name, spec)).toEqual({ saveBlock1: 0x02000400 + 0xfa4, saveBlock2: 0x02000400 });
    expect(findSaveBlocks(mem, 0x02000000, 0x1234, name, spec)).toBeNull();
  });
});

// Gen 5 from the documented structure (synthetic, see encodeGen5Mon): to be
// replaced by real memory after the probe run
describe("Gen 5 (synthetic, not yet from a real game)", () => {
  const id = PLAYER.tid.toString(16).padStart(4, "0") + PLAYER.sid.toString(16).padStart(4, "0");

  it("knows Black/White and Black 2/White 2 by their code", () => {
    expect(profileFor("IRBD")).toMatchObject({ engine: "bw", generation: 5, language: "de" });
    expect(profileFor("IREO")).toMatchObject({ engine: "b2w2", generation: 5 });
  });

  it("decodes a Gen 5 Pokémon in every block order", () => {
    for (let order = 0; order < 24; order++) {
      const pid = (order << 13) | 0x77;
      const mon = decodeGen5Mon(
        encodeGen5Mon({ pid, ...PLAYER, species: 635, nickname: "Hydreigon", metLocation: 37, level: 64, hp: 180, nature: 10, form: 0 }),
      );
      expect(mon).toMatchObject({ species: 635, nickname: "Hydreigon", metLocation: 37, level: 64, hp: 180 });
      expect(mon?.battle.nature).toBe(10);
    }
  });

  it("reads UTF-16 nicknames with Gen 5's gender signs, and rejects a bad checksum", () => {
    const mon = decodeGen5Mon(encodeGen5Mon({ pid: 9, ...PLAYER, species: 29, nickname: "Nido♀" }));
    expect(mon?.nickname).toBe("Nido♀");
    expect(decodeGen5(encodeGen5("Éclair", 11))).toBe("Éclair");
    const bad = encodeGen5Mon({ pid: 9, ...PLAYER, species: 29 });
    bad[0x30] ^= 0x01;
    expect(decodeGen5Mon(bad)).toBeNull();
    expect(decodeGen5Mon(encodeGen5Mon({ pid: 9, ...PLAYER, species: 650 }))).toBeNull();
  });

  it("reads a Pokémon the game holds decrypted, flagged or not", () => {
    const mon = encodeGen5Mon({ pid: 0x1234abcd, ...PLAYER, species: 571, level: 40, hp: 99 });
    const view = new DataView(mon.buffer);
    // The game decrypts in place (the XOR stream is its own inverse)
    gen4Crypt(view, 0x08, 0x88, view.getUint16(0x06, true));
    gen4Crypt(new DataView(mon.buffer, 136), 0, 220 - 136, 0x1234abcd);
    expect(decodeGen5Mon(mon)).toMatchObject({ species: 571, level: 40, hp: 99 });
    view.setUint16(0x04, 3, true);
    expect(decodeGen5Mon(mon)).toMatchObject({ species: 571, level: 40, hp: 99 });
  });

  it("drops party fields that make no sense instead of passing them on", () => {
    const mon = encodeGen5Mon({ pid: 77, ...PLAYER, species: 571, level: 40, hp: 99 });
    mon.fill(0xee, 136);
    expect(decodeGen5Mon(mon)).toMatchObject({ species: 571, level: null, hp: null });
  });

  it("finds a Gen 5 team (220-byte slots) and treats empty slots like Gen 4", () => {
    const mem = memory(0x10000, 11);
    placeParty(mem, 0x5000, [{ pid: 0x0badcafe, ...PLAYER, species: 495 }, { pid: 0x12345678, ...PLAYER, species: 519 }], encodeGen5Mon, 220);
    const windows = findPartyWindows(mem, 0x02000000, 5);
    expect(windows).toHaveLength(1);
    expect(choosePlayerParty(windows, profileFor("IRBO")!, () => false)?.mons.map((m) => m.species)).toEqual([495, 519]);
    expect(isEmptySlot(mem, 0x5000 + 2 * 220, 5)).toBe(true);
  });

  it("finds the player's record by id and name and reads the badge byte behind it", () => {
    const profile = profileFor("IRBD")!;
    const distance = profile.gen5BadgesFromRecord!;
    const mem = new Uint8Array(distance + 0x400);
    const at = 0x100;
    const view = new DataView(mem.buffer);
    encodeGen5("Hilda", 8).forEach((w, i) => view.setUint16(at + 0x04 + i * 2, w, true));
    view.setUint32(at + 0x14, ((PLAYER.sid << 16) | PLAYER.tid) >>> 0, true);
    mem[at + distance] = 0b0001_0011;
    const record = findGen5Record(mem, id);
    expect(record).toBe(at);
    expect(gen5BadgeByte(mem[record! + distance])).toEqual([true, true, false, false, true, false, false, false]);
    expect(findGen5Record(mem, "ffffffff")).toBeNull();
  });
});
