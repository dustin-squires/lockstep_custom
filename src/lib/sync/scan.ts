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
  type GameMon,
} from "@/lib/sync/gameMon";
import type { Profile } from "@/lib/sync/profiles";

export type PartyWindow = {
  address: number;
  mons: GameMon[]; // the filled slots, in order
};

const SLOTS = 6;

function isEmpty(mem: Uint8Array, at: number, size: number): boolean {
  for (let i = 0; i < size; i++) if (mem[at + i] !== 0) return false;
  return true;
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
      else if (isEmpty(mem, slotAt, size)) ended = true;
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
// Gen 4: 136): the PC boxes, where catches go once the team is full.
export function findBoxMons(mem: Uint8Array, generation: 3 | 4): GameMon[] {
  const size = generation === 3 ? GEN3_BOX_SIZE : GEN4_BOX_SIZE;
  const out: GameMon[] = [];
  for (let at = 0; at + size <= mem.length; at += 4) {
    if (!plausible(mem, at, generation)) continue;
    const slot = mem.subarray(at, at + size);
    const mon = generation === 3 ? decodeGen3Mon(slot) : decodeGen4Mon(slot);
    if (mon) {
      out.push(mon);
      at += size - 4;
    }
  }
  return out;
}
