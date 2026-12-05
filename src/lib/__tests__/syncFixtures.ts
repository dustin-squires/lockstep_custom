// Encoders for the auto-tracking tests: build a Pokémon's bytes the way a
// Generation 3 or 4 game stores them, so the tests never need real game data.
import { encodeGen3, encodeGen4, encodeGen5 } from "@/lib/sync/charmaps";
import { GEN3_PARTY_SIZE, GEN4_BOX_SIZE, GEN4_PARTY_SIZE, GEN5_PARTY_SIZE, gen4Crypt, type RawStats } from "@/lib/sync/gameMon";

const GEN3_ORDER = [
  "GAEM", "GAME", "GEAM", "GEMA", "GMAE", "GMEA", "AGEM", "AGME", "AEGM", "AEMG", "AMGE", "AMEG",
  "EGAM", "EGMA", "EAGM", "EAMG", "EMGA", "EMAG", "MGAE", "MGEA", "MAGE", "MAEG", "MEGA", "MEAG",
];
const GEN4_ORDER = [
  "ABCD", "ABDC", "ACBD", "ACDB", "ADBC", "ADCB", "BACD", "BADC", "BCAD", "BCDA", "BDAC", "BDCA",
  "CABD", "CADB", "CBAD", "CBDA", "CDAB", "CDBA", "DABC", "DACB", "DBAC", "DBCA", "DCAB", "DCBA",
];

export type MonSpec = {
  pid: number;
  tid: number;
  sid: number;
  species: number; // internal number for Gen 3, national for Gen 4
  nickname?: string; // Gen 4: sets the nicknamed flag
  name?: string; // what is stored as the name (Gen 3), default "NAME"
  metLocation?: number;
  metLocationDp?: number; // Gen 4: Diamond/Pearl's field
  isEgg?: boolean;
  form?: number;
  level?: number;
  hp?: number;
  // Battle set fields (gameMon.ts RawBattle), game numbers
  moves?: number[];
  item?: number;
  ability?: number; // Gen 4
  abilitySlot?: number; // Gen 3
  ivs?: RawStats;
  evs?: RawStats;
  nature?: number; // Gen 5's own nature byte
};

// The IV word: five bits per stat in storage order (HP, Atk, Def, Spe, SpA, SpD)
function ivWord(ivs: RawStats | undefined): number {
  if (!ivs) return 0;
  return (ivs.hp | (ivs.atk << 5) | (ivs.def << 10) | (ivs.spe << 15) | (ivs.spa << 20) | (ivs.spd << 25)) >>> 0;
}

function putEvs(bytes: Uint8Array, at: number, evs: RawStats | undefined): void {
  if (!evs) return;
  bytes.set([evs.hp, evs.atk, evs.def, evs.spe, evs.spa, evs.spd], at);
}

export function encodeGen3Mon(spec: MonSpec): Uint8Array {
  const mon = new Uint8Array(GEN3_PARTY_SIZE);
  const v = new DataView(mon.buffer);
  const otid = ((spec.sid << 16) | spec.tid) >>> 0;
  v.setUint32(0, spec.pid >>> 0, true);
  v.setUint32(4, otid, true);
  mon.set(encodeGen3(spec.name ?? "NAME", 10), 0x08);
  mon[0x12] = 2; // language: English
  mon[0x13] = 0x02; // "has species"
  // G, A, E, M in plain order
  const blocks = new Uint8Array(48);
  const b = new DataView(blocks.buffer);
  b.setUint16(0, spec.species, true);
  b.setUint16(2, spec.item ?? 0, true);
  (spec.moves ?? []).forEach((m, i) => b.setUint16(12 + i * 2, m, true));
  putEvs(blocks, 24, spec.evs);
  blocks[36 + 1] = spec.metLocation ?? 0;
  b.setUint32(36 + 4, (ivWord(spec.ivs) | (spec.isEgg ? 1 << 30 : 0) | ((spec.abilitySlot ?? 0) << 31)) >>> 0, true);
  let sum = 0;
  for (let i = 0; i < 48; i += 2) sum = (sum + b.getUint16(i, true)) & 0xffff;
  v.setUint16(0x1c, sum, true);
  const order = GEN3_ORDER[(spec.pid >>> 0) % 24];
  const placed = new Uint8Array(48);
  for (const [pos, letter] of [...order].entries()) {
    const from = "GAEM".indexOf(letter);
    placed.set(blocks.subarray(from * 12, from * 12 + 12), pos * 12);
  }
  const key = ((spec.pid >>> 0) ^ otid) >>> 0;
  const p = new DataView(placed.buffer);
  for (let i = 0; i < 48; i += 4) v.setUint32(0x20 + i, (p.getUint32(i, true) ^ key) >>> 0, true);
  mon[0x54] = spec.level ?? 5;
  v.setUint16(0x56, spec.hp ?? 20, true);
  return mon;
}

export function encodeGen4Mon(spec: MonSpec): Uint8Array {
  const mon = new Uint8Array(GEN4_PARTY_SIZE);
  const v = new DataView(mon.buffer);
  v.setUint32(0, spec.pid >>> 0, true);
  const blocks = new Uint8Array(128);
  const b = new DataView(blocks.buffer);
  b.setUint16(0x00, spec.species, true);
  b.setUint16(0x04, spec.tid, true);
  b.setUint16(0x06, spec.sid, true);
  b.setUint16(0x02, spec.item ?? 0, true);
  blocks[0x0d] = spec.ability ?? 0;
  putEvs(blocks, 0x10, spec.evs);
  (spec.moves ?? []).forEach((m, i) => b.setUint16(0x20 + i * 2, m, true));
  b.setUint32(0x20 + 0x10, (ivWord(spec.ivs) | (spec.isEgg ? 1 << 30 : 0) | (spec.nickname ? 1 << 31 : 0)) >>> 0, true);
  blocks[0x20 + 0x18] = (spec.form ?? 0) << 3;
  b.setUint16(0x20 + 0x1e, spec.metLocation ?? 0, true);
  encodeGen4(spec.nickname ?? "NAME", 11).forEach((w, i) => b.setUint16(0x40 + i * 2, w, true));
  b.setUint16(0x60 + 0x18, spec.metLocationDp ?? 0, true);
  let sum = 0;
  for (let i = 0; i < 128; i += 2) sum = (sum + b.getUint16(i, true)) & 0xffff;
  v.setUint16(0x06, sum, true);
  const order = GEN4_ORDER[((spec.pid >>> 13) & 31) % 24];
  for (const [pos, letter] of [...order].entries()) {
    const from = "ABCD".indexOf(letter);
    mon.set(blocks.subarray(from * 32, from * 32 + 32), 0x08 + pos * 32);
  }
  gen4Crypt(v, 0x08, 0x88, sum);
  const party = new DataView(mon.buffer, GEN4_BOX_SIZE);
  party.setUint8(0x04, spec.level ?? 5);
  party.setUint16(0x06, spec.hp ?? 20, true);
  party.setUint16(0x08, Math.max(spec.hp ?? 20, 1), true);
  gen4Crypt(party, 0, GEN4_PARTY_SIZE - GEN4_BOX_SIZE, spec.pid);
  return mon;
}

// Gen 5, synthetic: built from the documented structure (PKHeX PK5: Gen 4's
// layout and encryption, UTF-16 nickname, nature byte at 0x41, met location
// at 0x80 only, 220 bytes in the party), not from a running game yet.
export function encodeGen5Mon(spec: MonSpec): Uint8Array {
  const mon = new Uint8Array(GEN5_PARTY_SIZE);
  const v = new DataView(mon.buffer);
  v.setUint32(0, spec.pid >>> 0, true);
  const blocks = new Uint8Array(128);
  const b = new DataView(blocks.buffer);
  b.setUint16(0x00, spec.species, true);
  b.setUint16(0x02, spec.item ?? 0, true);
  b.setUint16(0x04, spec.tid, true);
  b.setUint16(0x06, spec.sid, true);
  blocks[0x0d] = spec.ability ?? 0;
  putEvs(blocks, 0x10, spec.evs);
  (spec.moves ?? []).forEach((m, i) => b.setUint16(0x20 + i * 2, m, true));
  b.setUint32(0x20 + 0x10, (ivWord(spec.ivs) | (spec.isEgg ? 1 << 30 : 0) | (spec.nickname ? 1 << 31 : 0)) >>> 0, true);
  blocks[0x20 + 0x18] = (spec.form ?? 0) << 3;
  blocks[0x20 + 0x19] = spec.nature ?? 0;
  encodeGen5(spec.nickname ?? "NAME", 11).forEach((w, i) => b.setUint16(0x40 + i * 2, w, true));
  b.setUint16(0x60 + 0x18, spec.metLocation ?? 0, true);
  let sum = 0;
  for (let i = 0; i < 128; i += 2) sum = (sum + b.getUint16(i, true)) & 0xffff;
  v.setUint16(0x06, sum, true);
  const order = GEN4_ORDER[((spec.pid >>> 13) & 31) % 24];
  for (const [pos, letter] of [...order].entries()) {
    const from = "ABCD".indexOf(letter);
    mon.set(blocks.subarray(from * 32, from * 32 + 32), 0x08 + pos * 32);
  }
  gen4Crypt(v, 0x08, 0x88, sum);
  const party = new DataView(mon.buffer, GEN4_BOX_SIZE);
  party.setUint8(0x04, spec.level ?? 5);
  party.setUint16(0x06, spec.hp ?? 20, true);
  party.setUint16(0x08, Math.max(spec.hp ?? 20, 1), true);
  gen4Crypt(party, 0, GEN5_PARTY_SIZE - GEN4_BOX_SIZE, spec.pid);
  return mon;
}
