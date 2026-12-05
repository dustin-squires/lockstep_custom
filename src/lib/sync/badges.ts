// Reading the player's badges from a running game, found the same way as the
// team: by structure, not by a fixed address per language. Client-safe, pure.
import { decodeGen4, decodeGen5 } from "@/lib/sync/charmaps";
import type { PartyWindow } from "@/lib/sync/scan";
import type { Profile } from "@/lib/sync/profiles";

// Bit n of a flag array, as the games store event flags
export function flagSet(flags: Uint8Array, flag: number): boolean {
  return ((flags[flag >> 3] ?? 0) & (1 << (flag & 7))) !== 0;
}

// Gen 3: the save block keeps a copy of the team (count as a 32-bit number,
// then the six slots), and the badge flags sit a fixed distance after it. The
// copy is the window, other than the live team, whose count word matches.
// Returns the badges 1-8 as booleans, or null when no copy is found.
export function gen3Badges(
  mem: Uint8Array,
  base: number,
  windows: PartyWindow[],
  live: PartyWindow,
  profile: Pick<Profile, "badgeFlags">,
): boolean[] | null {
  const spec = profile.badgeFlags;
  if (!spec) return null;
  const liveKeys = new Set(live.mons.map((m) => m.gameKey));
  for (const w of windows) {
    if (w.address === live.address) continue;
    const at = w.address - base;
    if (at < 4) continue;
    const count = new DataView(mem.buffer, mem.byteOffset + at - 4, 4).getUint32(0, true);
    if (count !== w.mons.length) continue;
    // The copy is of the player's own team (at its last save): it shares Pokémon with the live one
    if (!w.mons.some((m) => liveKeys.has(m.gameKey))) continue;
    const flagsAt = at + spec.flagsFromParty;
    const flags = mem.subarray(flagsAt, flagsAt + 0x200);
    if (flags.length < 0x200) continue;
    return Array.from({ length: spec.count }, (_, i) => flagSet(flags, spec.firstFlag + i));
  }
  return null;
}

// Gen 4: the trainer's own record starts with their name (eight 16-bit
// characters) and their id; the badge byte (Sinnoh's, or Johto's in
// HeartGold/SoulSilver) follows at +0x1A. Found by the player's id, which
// every one of their own catches carries.
export function gen4Badges(mem: Uint8Array, playerId: string | null): boolean[] | null {
  if (!playerId || !/^[0-9a-f]{8}$/.test(playerId)) return null;
  const tid = parseInt(playerId.slice(0, 4), 16);
  const sid = parseInt(playerId.slice(4), 16);
  const id = ((sid << 16) | tid) >>> 0;
  const view = new DataView(mem.buffer, mem.byteOffset, mem.byteLength);
  for (let at = 0x10; at + 0x1c <= mem.length; at += 4) {
    if (view.getUint32(at, true) !== id) continue;
    const words = Array.from({ length: 8 }, (_, i) => view.getUint16(at - 0x10 + i * 2, true));
    const name = decodeGen4(words);
    if (!name || name.length === 0) continue;
    return gen4RecordBadges(mem.subarray(at - 0x10));
  }
  return null;
}

// The badges of a trainer record already found (the poller rereads just the
// record each round): the badge byte at +0x1A
export function gen4RecordBadges(record: Uint8Array): boolean[] | null {
  if (record.length <= 0x1a) return null;
  const badges = record[0x1a];
  return Array.from({ length: 8 }, (_, i) => (badges & (1 << i)) !== 0);
}

// Gen 5: the player's record (PKHeX PlayerData5) holds the name (UTF-16,
// up to seven characters) at +0x04 and the id at +0x14. Found like Gen 4's,
// by the id every own catch carries; returns the record's offset in `mem`.
export function findGen5Record(mem: Uint8Array, playerId: string | null): number | null {
  if (!playerId || !/^[0-9a-f]{8}$/.test(playerId)) return null;
  const id = ((parseInt(playerId.slice(4), 16) << 16) | parseInt(playerId.slice(0, 4), 16)) >>> 0;
  const view = new DataView(mem.buffer, mem.byteOffset, mem.byteLength);
  for (let at = 0x14; at + 4 <= mem.length; at += 4) {
    if (view.getUint32(at, true) >>> 0 !== id) continue;
    const words = Array.from({ length: 8 }, (_, i) => view.getUint16(at - 0x10 + i * 2, true));
    const name = decodeGen5(words);
    if (!name || name.length === 0 || name.length > 7 || !/^[\p{L}\p{N} .'♂♀-]+$/u.test(name)) continue;
    return at - 0x14;
  }
  return null;
}

// The eight badges from Gen 5's badge byte (one bit per badge)
export function gen5BadgeByte(value: number): boolean[] {
  return Array.from({ length: 8 }, (_, i) => (value & (1 << i)) !== 0);
}

// Gen 3 without a save: SaveBlock2 starts with the player's name (7 bytes, as
// every own Pokémon carries it as OT name) and has their trainer id at +0x0A.
// Look-alikes exist (FireRed had three), so a candidate counts only when the
// SaveBlock1 it implies has the "has a Pokémon" flag set. Returns SaveBlock1's
// address and SaveBlock2's, or null.
export function findSaveBlocks(
  mem: Uint8Array,
  base: number,
  otId: number,
  otName: Uint8Array,
  spec: { saveBlock2ToSaveBlock1?: number; flagsInSaveBlock1?: number; hasPokemonFlag?: number },
): { saveBlock1: number; saveBlock2: number } | null {
  const { saveBlock2ToSaveBlock1: dist, flagsInSaveBlock1: flagsIn, hasPokemonFlag: probe } = spec;
  if (dist === undefined || flagsIn === undefined || probe === undefined || otName.length < 7) return null;
  const view = new DataView(mem.buffer, mem.byteOffset, mem.byteLength);
  for (let at = 0; at + 0x0e <= mem.length; at += 2) {
    if (view.getUint32(at + 0x0a, true) >>> 0 !== otId >>> 0) continue;
    let same = true;
    for (let i = 0; i < 7 && same; i++) same = mem[at + i] === otName[i];
    if (!same) continue;
    const flags = at + dist + flagsIn;
    if (flags + (probe >> 3) >= mem.length || !flagSet(mem.subarray(flags), probe)) continue;
    return { saveBlock1: base + at + dist, saveBlock2: base + at };
  }
  return null;
}
