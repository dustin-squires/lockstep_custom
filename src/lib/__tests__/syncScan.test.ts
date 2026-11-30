import { describe, expect, it } from "vitest";
import { choosePlayerParty, findPartyWindows } from "@/lib/sync/scan";
import { profileFor } from "@/lib/sync/profiles";
import { gen3Badges, gen4Badges } from "@/lib/sync/badges";
import { encodeGen4 } from "@/lib/sync/charmaps";
import { encodeGen3Mon, encodeGen4Mon, type MonSpec } from "./syncFixtures";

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

function placeParty(mem: Uint8Array, at: number, mons: MonSpec[], encode: (s: MonSpec) => Uint8Array, size: number) {
  for (let i = 0; i < 6; i++) mem.set(i < mons.length ? encode(mons[i]) : new Uint8Array(size), at + i * size);
}

describe("finding the team in memory", () => {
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
    const empty = (address: number) => windows.some((w) => w.address === address) || mem.subarray(address, address + 100).every((x) => x === 0);
    const isCopy = (w: { address: number; mons: unknown[] }) => w.address >= 4 && new DataView(mem.buffer).getUint32(w.address - 4, true) === w.mons.length;
    expect(choosePlayerParty(windows, profileFor("BPRE")!, empty, isCopy)?.address).toBe(0x24000 + 600);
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
