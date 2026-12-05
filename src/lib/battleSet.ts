// A Pokémon's battle set: what a damage calculator needs beyond the species
// (level, nature, ability, held item, moves, IVs and EVs). Stored on the
// Encounter as JSON text (Encounter.battleJson), filled by the auto-tracking
// from the game (source "game") or entered on the Team tab ("manual"), and
// exported in Showdown's format (src/lib/showdownExport.ts).
// Pure and client-safe. Whether a slug names a real move/item/ability is the
// caller's check (the data tables live on the server); this module guards
// the shape and the ranges, per generation.

export const STAT_KEYS = ["hp", "atk", "def", "spa", "spd", "spe"] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type StatSpread = Record<StatKey, number>;

export type BattleSet = {
  level: number | null;
  // Gen 3+ only (null before)
  nature: string | null;
  ability: string | null;
  item: string | null;
  // Move slugs as data/moves.json keys them, at most four, no repeats
  moves: string[];
  // Gen 3+: IVs 0-31. Gen 1/2: the DVs, 0-15 (HP's is derived and ignored).
  ivs: StatSpread | null;
  // Gen 3+: EVs 0-252 each, 510 together. Gen 1/2: null (stat experience is
  // left to the calculator's default, the maximum).
  evs: StatSpread | null;
  source: "game" | "manual";
  // Fingerprint of the last game reading (gameFingerprint), kept through a
  // manual edit: the auto-tracking replaces a manual set only once the game
  // shows something new (mergeGameSet). null for sets the game never read.
  seen: string | null;
};

export const MAX_MOVES = 4;
export const MAX_EV = 252;
export const MAX_EV_TOTAL = 510;

export const maxIv = (generation: number) => (generation <= 2 ? 15 : 31);
export const hasNatures = (generation: number) => generation >= 3;
// Held items exist from Gen 2 on
export const hasItems = (generation: number) => generation >= 2;
export const hasEvs = (generation: number) => generation >= 3;

// The games' nature order (a Gen 3/4 PID % 25, the Gen 5 nature byte)
export const NATURE_ORDER = [
  "hardy", "lonely", "brave", "adamant", "naughty",
  "bold", "docile", "relaxed", "impish", "lax",
  "timid", "hasty", "serious", "jolly", "naive",
  "modest", "mild", "quiet", "bashful", "rash",
  "calm", "gentle", "sassy", "careful", "quirky",
] as const;

const SLUG = /^[a-z0-9-]{1,40}$/;

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

function parseSpread(raw: unknown, max: number): StatSpread | null {
  if (typeof raw !== "object" || raw === null) return null;
  const out = {} as StatSpread;
  for (const key of STAT_KEYS) {
    const value = (raw as Record<string, unknown>)[key];
    if (!isInt(value, 0, max)) return null;
    out[key] = value;
  }
  return out;
}

const slugOrNull = (v: unknown): string | null => (typeof v === "string" && SLUG.test(v) ? v : null);

// Tolerant reading of a stored or submitted set: a field that does not fit
// is dropped (null / left out), never the whole set. null when nothing at all
// is usable or the JSON is broken.
export function parseBattleSet(raw: unknown, generation: number): BattleSet | null {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const r = value as Record<string, unknown>;
  const moves: string[] = [];
  if (Array.isArray(r.moves)) {
    for (const m of r.moves) {
      const slug = slugOrNull(m);
      if (slug && !moves.includes(slug) && moves.length < MAX_MOVES) moves.push(slug);
    }
  }
  let evs = hasEvs(generation) ? parseSpread(r.evs, MAX_EV) : null;
  if (evs && STAT_KEYS.reduce((sum, k) => sum + evs![k], 0) > MAX_EV_TOTAL) evs = null;
  const set: BattleSet = {
    level: isInt(r.level, 1, 100) ? r.level : null,
    nature: hasNatures(generation) && (NATURE_ORDER as readonly string[]).includes(r.nature as string) ? (r.nature as string) : null,
    ability: hasNatures(generation) ? slugOrNull(r.ability) : null,
    item: hasItems(generation) ? slugOrNull(r.item) : null,
    moves,
    ivs: parseSpread(r.ivs, maxIv(generation)),
    evs,
    source: r.source === "game" ? "game" : "manual",
    seen: typeof r.seen === "string" && /^[0-9a-f]{8}$/.test(r.seen) ? r.seen : null,
  };
  return isEmptySet(set) ? null : set;
}

export function isEmptySet(set: BattleSet): boolean {
  return (
    set.level === null &&
    set.nature === null &&
    set.ability === null &&
    set.item === null &&
    set.moves.length === 0 &&
    set.ivs === null &&
    set.evs === null
  );
}

// Stored form: fixed key order, so equal sets give equal text.
export function serializeBattleSet(set: BattleSet): string {
  return JSON.stringify({
    level: set.level,
    nature: set.nature,
    ability: set.ability,
    item: set.item,
    moves: set.moves,
    ivs: set.ivs,
    evs: set.evs,
    source: set.source,
    seen: set.seen,
  });
}

// FNV-1a over a reading's values, 8 hex digits
export function gameFingerprint(set: BattleSet): string {
  const text = serializeBattleSet({ ...set, source: "game", seen: null });
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}

// The game's reading against what is stored: a game set always takes the new
// reading; a manual one (a hand-made correction) stays while the game still
// shows what it showed when the correction was made, and gives way once the
// game moves on (a level up, a new move).
export function mergeGameSet(stored: BattleSet | null, reading: BattleSet): BattleSet {
  const seen = gameFingerprint(reading);
  if (stored && stored.source === "manual" && stored.seen === seen) return stored;
  return { ...reading, source: "game", seen };
}
