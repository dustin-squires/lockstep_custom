// One Pokémon as the game stores it, decoded from the bytes of a running
// Generation 3 or 4 game: what the auto-tracking needs, nothing more.
// Client-safe and pure; the byte layouts are the games' own and the same in
// every language.
import { decodeGen3, decodeGen4, decodeGen5 } from "@/lib/sync/charmaps";
import gen3Species from "../../../data/sync/gen3-species.json";

export type GameMon = {
  // PID and trainer ids as hex ("1a2b3c4d-00012345"): survives evolving,
  // renaming and box moves, and tells two Pokémon of the same species apart
  gameKey: string;
  // National dex number
  species: number;
  // Gen 4: the nickname if the Pokémon has one. Gen 3 has no such flag: the
  // name as stored (the species name in capitals when never renamed).
  nickname: string | null;
  isEgg: boolean;
  // The game's own location number where it was met (0 = unknown)
  metLocation: number;
  shiny: boolean;
  form: number;
  // Party only (null for a box Pokémon)
  level: number | null;
  hp: number | null;
  // Gen 4/5 party only: the stat the game keeps beside the HP (finds a
  // Pokémon's battle object in Gen 5)
  maxHp?: number | null;
  // The battle set as the game's numbers (src/lib/sync/battleRead.ts names them)
  battle: RawBattle;
};

// Stats in the games' storage order of IVs and EVs: HP, Atk, Def, Spe, SpA, SpD
export type RawStats = { hp: number; atk: number; def: number; spe: number; spa: number; spd: number };

export type RawBattle = {
  // Move numbers, 0 = empty slot
  moves: number[];
  // The generation's item index, 0 = none
  item: number;
  // Gen 4/5: the ability number. Gen 3: null, see abilitySlot.
  ability: number | null;
  // Gen 3: which of the species' two abilities (0 or 1)
  abilitySlot: number | null;
  // 0-24 in the games' nature order (battleSet.ts NATURE_ORDER)
  nature: number;
  ivs: RawStats;
  evs: RawStats;
};

// The IV word: five bits per stat in storage order
function ivsOf(word: number): RawStats {
  const at = (i: number) => (word >>> (i * 5)) & 31;
  return { hp: at(0), atk: at(1), def: at(2), spe: at(3), spa: at(4), spd: at(5) };
}

function evsOf(bytes: Uint8Array, from: number): RawStats {
  return { hp: bytes[from], atk: bytes[from + 1], def: bytes[from + 2], spe: bytes[from + 3], spa: bytes[from + 4], spd: bytes[from + 5] };
}

export const GEN3_BOX_SIZE = 80;
export const GEN3_PARTY_SIZE = 100;
export const GEN4_BOX_SIZE = 136;
export const GEN4_PARTY_SIZE = 236;
// Gen 5 keeps Gen 4's stored part (same encryption and block order) with a
// shorter battle part (PKHeX PokeCrypto: 136 and 220 bytes)
export const GEN5_BOX_SIZE = 136;
export const GEN5_PARTY_SIZE = 220;

export type Generation = 3 | 4 | 5;
export const PARTY_SIZE: Record<Generation, number> = { 3: GEN3_PARTY_SIZE, 4: GEN4_PARTY_SIZE, 5: GEN5_PARTY_SIZE };
export const BOX_SIZE: Record<Generation, number> = { 3: GEN3_BOX_SIZE, 4: GEN4_BOX_SIZE, 5: GEN5_BOX_SIZE };

const hex = (n: number, width: number) => n.toString(16).padStart(width, "0");

function isShiny(pid: number, tid: number, sid: number): boolean {
  return ((tid ^ sid ^ (pid >>> 16) ^ (pid & 0xffff)) & 0xffff) < 8;
}

// ---------- Generation 3

// Which of the four 12-byte blocks (Growth, Attacks, EVs, Misc) sits at each
// position, by PID % 24
const GEN3_ORDER = [
  "GAEM", "GAME", "GEAM", "GEMA", "GMAE", "GMEA", "AGEM", "AGME", "AEGM", "AEMG", "AMGE", "AMEG",
  "EGAM", "EGMA", "EAGM", "EAMG", "EMGA", "EMAG", "MGAE", "MGEA", "MAGE", "MAEG", "MEGA", "MEAG",
];
const GEN3_INTERNAL: Record<string, number> = gen3Species.internalToNational;

export function gen3National(internal: number, speciesMap?: Uint16Array): number | null {
  // Gaia has its own non-sequential species IDs. When its ROM-derived
  // species-to-National table is available, it takes precedence over vanilla.
  if (speciesMap) {
    const national = speciesMap[internal];
    return national > 0 ? national : null;
  }
  if (internal >= 1 && internal <= 251) return internal;
  const vanilla = GEN3_INTERNAL[String(internal)];
  return vanilla ?? null;
}

// The 48 data bytes in G, A, E, M order, decrypted
export function gen3Blocks(mon: Uint8Array): Uint8Array {
  const view = new DataView(mon.buffer, mon.byteOffset, mon.byteLength);
  const key = (view.getUint32(0, true) ^ view.getUint32(4, true)) >>> 0;
  const data = new Uint8Array(48);
  const dv = new DataView(data.buffer);
  for (let i = 0; i < 48; i += 4) dv.setUint32(i, (view.getUint32(0x20 + i, true) ^ key) >>> 0, true);
  const order = GEN3_ORDER[view.getUint32(0, true) % 24];
  const out = new Uint8Array(48);
  for (const [want, letter] of ["G", "A", "E", "M"].entries()) {
    const at = order.indexOf(letter);
    out.set(data.subarray(at * 12, at * 12 + 12), want * 12);
  }
  return out;
}

// Safe diagnostics for failed Gen 3 decoding; deliberately excludes names and IDs.
export function gen3DecodeDiagnostics(mon: Uint8Array, speciesMap?: Uint16Array) {
  if (mon.length < GEN3_BOX_SIZE) return { length: mon.length };
  const view = new DataView(mon.buffer, mon.byteOffset, mon.byteLength);
  const blocks = gen3Blocks(mon);
  const b = new DataView(blocks.buffer);
  let sum = 0;
  for (let i = 0; i < 48; i += 2) sum = (sum + b.getUint16(i, true)) & 0xffff;
  const internal = b.getUint16(0, true);
  return {
    storedChecksum: view.getUint16(0x1c, true),
    calculatedChecksum: sum,
    checksumMatches: sum === view.getUint16(0x1c, true),
    decryptedInternalSpecies: internal,
    mappedNationalSpecies: speciesMap ? (speciesMap[internal] || null) : gen3National(internal),
    plaintextInternalSpecies: view.getUint16(0x20, true),
    partyLevel: mon.length >= GEN3_PARTY_SIZE ? view.getUint8(0x54) : null,
    flags: view.getUint8(0x13),
  };
}

// null for an empty slot, a failed checksum (a read in the middle of the game
// writing) or an unknown species
export function decodeGen3Mon(mon: Uint8Array, speciesMap?: Uint16Array): GameMon | null {
  if (mon.length < GEN3_BOX_SIZE) return null;
  const view = new DataView(mon.buffer, mon.byteOffset, mon.byteLength);
  const pid = view.getUint32(0, true);
  const otid = view.getUint32(4, true);
  if (pid === 0 && otid === 0) return null;
  const blocks = gen3Blocks(mon);
  const b = new DataView(blocks.buffer);
  let sum = 0;
  for (let i = 0; i < 48; i += 2) sum = (sum + b.getUint16(i, true)) & 0xffff;
  if (sum !== view.getUint16(0x1c, true)) {
    // Gaia v3.2 stores its party records in the plaintext FireRed-shaped
    // layout used by PokeDaisy's verified Gaia reader. Fall back only when
    // a Gaia ROM species map was supplied; never weaken vanilla validation.
    if (!speciesMap) return null;
    const internal = view.getUint16(0x20, true);
    const national = speciesMap[internal] || 0;
    if (national < 1 || national > 721) return null;
    const ivWord = view.getUint32(0x48, true);
    return {
      gameKey: `${hex(pid, 8)}-${hex(otid, 8)}`,
      species: national,
      nickname: decodeGen3(mon.subarray(0x08, 0x12)),
      isEgg: ((ivWord >>> 30) & 1) === 1,
      metLocation: 0,
      shiny: isShiny(pid, otid & 0xffff, otid >>> 16),
      form: 0,
      level: mon.length >= GEN3_PARTY_SIZE ? mon[0x54] : null,
      hp: mon.length >= GEN3_PARTY_SIZE ? view.getUint16(0x56, true) : null,
      battle: {
        moves: [0, 1, 2, 3].map((i) => view.getUint16(0x2c + i * 2, true)),
        item: view.getUint16(0x22, true),
        ability: null,
        abilitySlot: ivWord >>> 31,
        nature: pid % 25,
        ivs: ivsOf(ivWord),
        evs: evsOf(mon, 0x38),
      },
    };
  }
  const species = gen3National(b.getUint16(0, true), speciesMap);
  if (species === null) return null;
  const ivWord = b.getUint32(36 + 4, true);
  const party = mon.length >= GEN3_PARTY_SIZE;
  return {
    gameKey: `${hex(pid, 8)}-${hex(otid, 8)}`,
    species,
    nickname: decodeGen3(mon.subarray(0x08, 0x12)),
    isEgg: ((ivWord >>> 30) & 1) === 1,
    metLocation: blocks[36 + 1],
    shiny: isShiny(pid, otid & 0xffff, otid >>> 16),
    form: 0,
    level: party ? mon[0x54] : null,
    hp: party ? view.getUint16(0x56, true) : null,
    battle: {
      moves: [0, 1, 2, 3].map((i) => b.getUint16(12 + i * 2, true)),
      item: b.getUint16(2, true),
      ability: null,
      abilitySlot: ivWord >>> 31,
      nature: pid % 25,
      ivs: ivsOf(ivWord),
      evs: evsOf(blocks, 24),
    },
  };
}

// ---------- Generation 4

// Which block (A-D, 32 bytes each) sits at each position, by ((PID >> 13) & 31) % 24
const GEN4_ORDER = [
  "ABCD", "ABDC", "ACBD", "ACDB", "ADBC", "ADCB", "BACD", "BADC", "BCAD", "BCDA", "BDAC", "BDCA",
  "CABD", "CADB", "CBAD", "CBDA", "CDAB", "CDBA", "DABC", "DACB", "DBAC", "DBCA", "DCAB", "DCBA",
];

// The games' pseudo-random stream: each 16-bit word is XORed with the next value's top half
export function gen4Crypt(words: DataView, from: number, to: number, seed: number): void {
  let s = seed >>> 0;
  for (let i = from; i < to; i += 2) {
    s = (Math.imul(s, 0x41c64e6d) + 0x6073) >>> 0;
    words.setUint16(i, words.getUint16(i, true) ^ (s >>> 16), true);
  }
}

// The 128 data bytes in A, B, C, D order, decrypted (a copy; the input stays)
export function gen4Blocks(mon: Uint8Array, encrypted = true): Uint8Array {
  const copy = new Uint8Array(mon.subarray(0, GEN4_BOX_SIZE));
  const view = new DataView(copy.buffer);
  if (encrypted) gen4Crypt(view, 0x08, 0x88, view.getUint16(0x06, true));
  const order = GEN4_ORDER[((view.getUint32(0, true) >>> 13) & 31) % 24];
  const out = new Uint8Array(128);
  for (const [want, letter] of ["A", "B", "C", "D"].entries()) {
    const at = order.indexOf(letter);
    out.set(copy.subarray(0x08 + at * 32, 0x08 + at * 32 + 32), want * 32);
  }
  return out;
}

export function decodeGen4Mon(mon: Uint8Array): GameMon | null {
  return decodeNdsMon(mon, 4);
}

// Gen 5 differs from Gen 4 only in what the blocks hold: species up to 649,
// the nickname in UTF-16, its own nature byte (block B +0x19, the PID no
// longer decides it) and one met-location field (block D +0x18).
export function decodeGen5Mon(mon: Uint8Array): GameMon | null {
  return decodeNdsMon(mon, 5);
}

export function decodeMon(generation: Generation, mon: Uint8Array, speciesMap?: Uint16Array): GameMon | null {
  return generation === 3 ? decodeGen3Mon(mon, speciesMap) : decodeNdsMon(mon, generation);
}

function decodeNdsMon(mon: Uint8Array, generation: 4 | 5): GameMon | null {
  const partySize = PARTY_SIZE[generation];
  if (mon.length < GEN4_BOX_SIZE) return null;
  const view = new DataView(mon.buffer, mon.byteOffset, mon.byteLength);
  const pid = view.getUint32(0, true);
  const checksum = view.getUint16(0x06, true);
  if (pid === 0 && checksum === 0) return null;
  // The game decrypts a Pokémon in place while it works on it and says so in
  // the flags after the PID (bit 1 the blocks, bit 0 the party fields);
  // HeartGold/SoulSilver even keep one party member's blocks plain between
  // frames with the flags clear. So: the flagged way first, then whichever
  // way the checksum adds up (PokeDaisy's finding, see THIRD_PARTY_NOTICES).
  const flags = view.getUint16(0x04, true);
  const sums = (blocks: Uint8Array) => {
    const v = new DataView(blocks.buffer);
    let sum = 0;
    for (let i = 0; i < 128; i += 2) sum = (sum + v.getUint16(i, true)) & 0xffff;
    return sum === checksum;
  };
  const blocks = [gen4Blocks(mon, (flags & 2) === 0), gen4Blocks(mon, (flags & 2) !== 0)].find(sums);
  if (!blocks) return null;
  const b = new DataView(blocks.buffer);
  const species = b.getUint16(0x00, true);
  if (species < 1 || species > (generation === 4 ? 493 : 649)) return null;
  const tid = b.getUint16(0x04, true);
  const sid = b.getUint16(0x06, true);
  const ivWord = b.getUint32(0x20 + 0x10, true);
  const nicknamed = (ivWord >>> 31) === 1;
  const nameWords: number[] = [];
  for (let i = 0; i < 11; i++) nameWords.push(b.getUint16(0x40 + i * 2, true));
  // Platinum and HeartGold/SoulSilver keep their own met location in block B; Diamond/Pearl's field is in D
  const metPt = b.getUint16(0x20 + 0x1e, true);
  const metDp = b.getUint16(0x60 + 0x18, true);
  let level: number | null = null;
  let hp: number | null = null;
  let maxHp: number | null = null;
  if (mon.length >= partySize) {
    // The party fields have no checksum: take the reading whose level and HP
    // make sense, the flagged way first
    const partyFields = (encrypted: boolean) => {
      const party = new Uint8Array(mon.subarray(GEN4_BOX_SIZE, partySize));
      const pv = new DataView(party.buffer);
      if (encrypted) gen4Crypt(pv, 0, party.length, pid);
      const maxHp = pv.getUint16(0x08, true);
      const fields = { level: party[0x04], hp: pv.getUint16(0x06, true), maxHp };
      return fields.level >= 1 && fields.level <= 100 && maxHp >= 1 && maxHp <= 999 && fields.hp <= maxHp ? fields : null;
    };
    const fields = partyFields((flags & 1) === 0) ?? partyFields((flags & 1) !== 0);
    level = fields?.level ?? null;
    hp = fields?.hp ?? null;
    maxHp = fields?.maxHp ?? null;
  }
  return {
    gameKey: `${hex(pid, 8)}-${hex(tid, 4)}${hex(sid, 4)}`,
    species,
    nickname: nicknamed ? (generation === 4 ? decodeGen4(nameWords) : decodeGen5(nameWords)) : null,
    isEgg: ((ivWord >>> 30) & 1) === 1,
    metLocation: generation === 4 ? metPt || metDp : metDp,
    shiny: isShiny(pid, tid, sid),
    form: blocks[0x20 + 0x18] >>> 3,
    level,
    hp,
    maxHp,
    battle: {
      moves: [0, 1, 2, 3].map((i) => b.getUint16(0x20 + i * 2, true)),
      item: b.getUint16(0x02, true),
      ability: blocks[0x0d],
      abilitySlot: null,
      // Gen 5's own byte, the PID's when it holds no nature
      nature: generation === 5 && blocks[0x20 + 0x19] < 25 ? blocks[0x20 + 0x19] : pid % 25,
      ivs: ivsOf(ivWord),
      evs: evsOf(blocks, 0x10),
    },
  };
}
