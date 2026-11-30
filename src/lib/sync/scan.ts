// Finding the player's team in a running game's memory without knowing where
// it is: every Pokémon carries a checksum, so a team is six slots in a row that
// are valid Pokémon followed by empty ones. Works the same for every language
// of a game. Client-safe and pure: it scans a buffer the caller has read.
import {
  decodeGen3Mon,
  decodeGen4Mon,
  GEN3_BOX_SIZE,
  GEN3_PARTY_SIZE,
  GEN4_BOX_SIZE,
  GEN4_PARTY_SIZE,
  gen4Crypt,
  type GameMon,
} from "@/lib/sync/gameMon";
import type { Profile } from "@/lib/sync/profiles";

export type PartyWindow = {
  address: number;
  mons: GameMon[]; // the filled slots, in order
};

const SLOTS = 6;

// An empty team slot as the games leave it. Gen 3 clears it but marks "no
// mail" (0xFF at 0x55); Gen 4 clears it and then encrypts the zeros like any
// Pokémon (seed 0 for both parts, since PID and checksum are 0).
export function isEmptySlot(mem: Uint8Array, at: number, generation: 3 | 4, kind: "party" | "box" = "party"): boolean {
  const size = generation === 3 ? (kind === "party" ? GEN3_PARTY_SIZE : GEN3_BOX_SIZE) : kind === "party" ? GEN4_PARTY_SIZE : GEN4_BOX_SIZE;
  if (at < 0 || at + size > mem.length) return false;
  if (generation === 3) {
    for (let i = 0; i < size; i++) if (mem[at + i] !== 0 && !(kind === "party" && i === 0x55 && mem[at + i] === 0xff)) return false;
    return true;
  }
  const slot = new Uint8Array(mem.subarray(at, at + size));
  if (slot.every((b) => b === 0)) return true;
  for (let i = 0; i < 8; i++) if (slot[i] !== 0) return false;
  const view = new DataView(slot.buffer);
  gen4Crypt(view, 0x08, GEN4_BOX_SIZE, 0);
  if (kind === "party") gen4Crypt(new DataView(slot.buffer, GEN4_BOX_SIZE), 0, GEN4_PARTY_SIZE - GEN4_BOX_SIZE, 0);
  return slot.every((b) => b === 0);
}

// Cheap checks before the full decode: most offsets are not a Pokémon at all
function plausible(mem: Uint8Array, at: number, generation: 3 | 4): boolean {
  if (generation === 3) {
    const language = mem[at + 0x12];
    return language >= 1 && language <= 7 && (mem[at + 0x13] & 0x02) !== 0;
  }
  // Gen 4: the flag word is zero in a stored Pokémon, the PID is not
  return mem[at + 4] === 0 && mem[at + 5] === 0 && (mem[at] | mem[at + 1] | mem[at + 2] | mem[at + 3]) !== 0;
}

function decodeAt(mem: Uint8Array, at: number, generation: 3 | 4): GameMon | null {
  const size = generation === 3 ? GEN3_PARTY_SIZE : GEN4_PARTY_SIZE;
  if (at + size > mem.length || !plausible(mem, at, generation)) return null;
  const slot = mem.subarray(at, at + size);
  return generation === 3 ? decodeGen3Mon(slot) : decodeGen4Mon(slot);
}

// Every place in `mem` (which starts at address `base`) that holds a team:
// one to six valid Pokémon, then only empty slots.
export function findPartyWindows(mem: Uint8Array, base: number, generation: 3 | 4): PartyWindow[] {
  const size = generation === 3 ? GEN3_PARTY_SIZE : GEN4_PARTY_SIZE;
  const windows: PartyWindow[] = [];
  for (let at = 0; at + size <= mem.length; at += 4) {
    const first = decodeAt(mem, at, generation);
    if (!first) continue;
    const mons = [first];
    let ok = true;
    let ended = false;
    for (let s = 1; s < SLOTS; s++) {
      const slotAt = at + s * size;
      if (slotAt + size > mem.length) {
        ok = false;
        break;
      }
      const mon = ended ? null : decodeAt(mem, slotAt, generation);
      if (mon) mons.push(mon);
      else if (isEmptySlot(mem, slotAt, generation)) ended = true;
      else {
        ok = false;
        break;
      }
    }
    if (ok) windows.push({ address: base + at, mons });
  }
  return windows;
}

// The trainer id that owns the most Pokémon across every window: the
// player's own catches, found twice (the team and the save's copy of it).
export function likelyPlayerId(windows: PartyWindow[]): string | null {
  const counts = new Map<string, number>();
  for (const w of windows) for (const m of w.mons) counts.set(trainerOf(m), (counts.get(trainerOf(m)) ?? 0) + 1);
  let best: string | null = null;
  for (const [id, n] of counts) if (best === null || n > counts.get(best)!) best = id;
  return best;
}

export function trainerOf(mon: GameMon): string {
  return mon.gameKey.split("-")[1];
}

// Which window is the player's team. Gen 3 keeps the player's and the
// opponent's team side by side, 600 bytes apart, in an order fixed per engine;
// a window counts only when its neighbour on the other side is a team or empty.
// Among the rest the one with the most of the player's own catches wins.
export function choosePlayerParty(
  windows: PartyWindow[],
  profile: Pick<Profile, "generation" | "playerPartyFirst">,
  isTeamOrEmptyAt: (address: number) => boolean,
  // Gen 3's save block keeps a copy of the team behind a 32-bit count: that
  // copy only changes when the game saves, so it is never the live team
  isSaveCopy: (window: PartyWindow) => boolean = () => false,
): PartyWindow | null {
  if (windows.length === 0) return null;
  const pairSpan = SLOTS * (profile.generation === 3 ? GEN3_PARTY_SIZE : GEN4_PARTY_SIZE);
  const partnerOf = (w: PartyWindow) => (profile.playerPartyFirst ? w.address + pairSpan : w.address - pairSpan);
  const live = windows.filter((w) => !isSaveCopy(w));
  const base = live.length > 0 ? live : windows;
  const candidates = profile.generation === 3 ? base.filter((w) => isTeamOrEmptyAt(partnerOf(w))) : base;
  const pool = candidates.length > 0 ? candidates : base;
  const player = likelyPlayerId(windows);
  // The player's own catches first; then a real team as the neighbour beats an empty stretch
  const pairedWithTeam = new Set(windows.map((w) => w.address));
  const score = (w: PartyWindow) => w.mons.filter((m) => trainerOf(m) === player).length * 2 + (pairedWithTeam.has(partnerOf(w)) ? 1 : 0);
  return pool.reduce((a, b) => (score(b) > score(a) ? b : a));
}

// Every stored Pokémon in a stretch of memory, box-sized (Gen 3: 80 bytes,
// Gen 4: 136): the PC boxes, where catches go once the team is full. A box
// holds its Pokémon back to back, so the next slot is a Pokémon or an empty
// slot; behind a team member (the opponent's too, and a wild one carries the
// player's trainer id) come its level and HP instead, which rules it out.
// Only Pokémon starting before `limit` count: the caller reads two slots
// more than that, so the neighbour is always there to check.
export function findBoxMons(mem: Uint8Array, generation: 3 | 4, limit = mem.length): GameMon[] {
  const size = generation === 3 ? GEN3_BOX_SIZE : GEN4_BOX_SIZE;
  const decode = (at: number) => (plausible(mem, at, generation) ? (generation === 3 ? decodeGen3Mon : decodeGen4Mon)(mem.subarray(at, at + size)) : null);
  const out: GameMon[] = [];
  for (let at = 0; at < limit && at + size <= mem.length; at += 4) {
    const mon = decode(at);
    if (!mon) continue;
    const next = at + size;
    if (next + size <= mem.length && (decode(next) !== null || isEmptySlot(mem, next, generation, "box"))) {
      out.push(mon);
      at += size - 4;
    }
  }
  return out;
}

// The same searches over a big stretch (a DS's 4 MB) in pieces, with `pause`
// awaited between them. The poller shares its process with the web pages: one
// search over 4 MB kept the server busy for a quarter of a second (more on a
// small home server), a piece for a few milliseconds. Each piece reaches one
// team (or two box slots) into the next, so nothing that spans the border is
// missed, and what two pieces both see counts once.
export const SCAN_PIECE = 0x40000;

export async function findPartyWindowsPaced(
  mem: Uint8Array,
  base: number,
  generation: 3 | 4,
  pause: () => Promise<void>,
  piece = SCAN_PIECE,
): Promise<PartyWindow[]> {
  const span = SLOTS * (generation === 3 ? GEN3_PARTY_SIZE : GEN4_PARTY_SIZE);
  const found = new Map<number, PartyWindow>();
  for (let start = 0; start < mem.length; start += piece) {
    const part = mem.subarray(start, Math.min(mem.length, start + piece + span));
    for (const w of findPartyWindows(part, base + start, generation)) if (!found.has(w.address)) found.set(w.address, w);
    await pause();
  }
  return [...found.values()].sort((a, b) => a.address - b.address);
}

export async function findBoxMonsPaced(
  mem: Uint8Array,
  generation: 3 | 4,
  pause: () => Promise<void>,
  limit = mem.length,
  piece = SCAN_PIECE,
): Promise<GameMon[]> {
  const size = generation === 3 ? GEN3_BOX_SIZE : GEN4_BOX_SIZE;
  const found = new Map<string, GameMon>();
  for (let start = 0; start < limit; start += piece) {
    const part = mem.subarray(start, Math.min(mem.length, start + piece + 2 * size));
    for (const mon of findBoxMons(part, generation, Math.min(piece, limit - start))) if (!found.has(mon.gameKey)) found.set(mon.gameKey, mon);
    await pause();
  }
  return [...found.values()];
}
