// What a place offers and who fights there: the two optional pack files
// data/games/<id>/encounters.json and trainers.json, keyed by the stable
// route id (the same ids as routes.json). Client-safe: types and vocabulary
// only; loading lives in gameData.ts, checking in gamePack.ts.

// How a wild Pokémon is met. A fixed vocabulary, so the UI can group and
// label it; generators map their source's names onto it.
export const ENCOUNTER_METHODS = [
  "walk", // grass, cave floor, sand: the ordinary walking encounter
  "dark-grass", // Gen 5 dark grass (double battles)
  "rustling", // Gen 5 shaking grass / dust clouds / shadows
  "surf",
  "rippling-surf", // Gen 5 rippling water while surfing
  "old-rod",
  "good-rod",
  "super-rod",
  "rippling-fish", // Gen 5 fishing in rippling water
  "rock-smash",
  "headbutt",
  "honey", // honey trees
  "swarm", // mass outbreaks
  "radar", // Poké Radar
  "radio", // HeartGold/SoulSilver: the Pokégear's Hoenn/Sinnoh sound
  "hidden-grotto",
  "horde", // Gen 6 hordes
  "sos", // Gen 7 SOS calls
  "roaming",
  "static", // a single fixed Pokémon on the map
  "gift",
  "egg",
  "trade",
  "other",
] as const;
export type EncounterMethod = (typeof ENCOUNTER_METHODS)[number];

export const ENCOUNTER_TIMES = ["morning", "day", "night"] as const;
export type EncounterTime = (typeof ENCOUNTER_TIMES)[number];
export const ENCOUNTER_SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type EncounterSeason = (typeof ENCOUNTER_SEASONS)[number];

// Names of things only some languages have (a hack's trainers, a sub-area):
// English is required, the other languages fall back to it.
export type LooseNames = { en: string } & Partial<Record<"de" | "fr" | "es" | "it", string>>;

export type EncounterSlot = {
  method: EncounterMethod;
  pokemonId: number;
  minLevel: number;
  maxLevel: number;
  // Percent of this method's encounters, when the game rolls for them.
  chance?: number;
  time?: EncounterTime;
  season?: EncounterSeason;
  // A version-exclusive in a two-version pack ("firered", "black-2", ...).
  version?: string;
  // The part of a merged pack route the slot belongs to ("1F", "Area 3").
  area?: LooseNames;
};

// Route id (as a string key) -> what can be met there.
export type EncounterTable = Record<string, EncounterSlot[]>;

export type TrainerMon = {
  // An Infinite Fusion fusion: pokemonId is its head, bodyId its body.
  pokemonId: number;
  bodyId?: number;
  level: number;
  moves?: string[];
  item?: string;
  ability?: string;
  nature?: string;
};

// Which team a rival brings, by the player's starter (decided from the run's
// catch on the starter route), or a hack's difficulty setting.
export const STARTER_VARIANTS = ["starter-grass", "starter-fire", "starter-water"] as const;

export type Trainer = {
  name: LooseNames;
  class?: LooseNames;
  // The level-cap fight this trainer is (bosses only).
  levelCapId?: number;
  // "starter-grass" etc.: the team shown when the player picked that starter.
  // Anything else names a hack's difficulty or route split.
  variant?: string;
  double?: boolean;
  // Can be skipped (no line of sight, a rematch, an optional boss).
  optional?: boolean;
  // A multi battle: who fights alongside this trainer (their team is a
  // trainer of its own on the same route).
  partner?: LooseNames;
  // The game's own trainer number: "defeated" is the flag TRAINER_FLAGS_START
  // + this, which the auto-tracking reads (src/lib/sync). Only in packs
  // generated from the games' data.
  gameTrainerId?: number;
  team: TrainerMon[];
};

// Route id (as a string key) -> the trainers fought there, in game order.
export type TrainerTable = Record<string, Trainer[]>;
