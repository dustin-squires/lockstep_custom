// What the auto-tracking knows about each supported game engine. A game is
// recognised by the code in its cartridge header (the last letter is the
// language), never by a fixed address per language: the team is found by
// searching memory (scan.ts). Client-safe and pure.
//
// The numbers below come from the public decompilations (pret) and are the same
// in every language, because they are offsets inside structures rather than
// addresses. They are confirmed against running games in the probe run.

export type Engine = "rs" | "e" | "frlg" | "dp" | "pt" | "hgss" | "bw" | "b2w2";

export type Profile = {
  engine: Engine;
  generation: 3 | 4 | 5;
  // Memory regions to search, as [start address, length]
  regions: [number, number][];
  // Gen 3 keeps the player's and the opponent's team side by side (600 bytes
  // each); whether the player's comes first differs between engines.
  playerPartyFirst: boolean;
  // Gen 3: the save block's flag array, relative to the copy of the team the
  // save block keeps (SaveBlock1 + 0x38 in FireRed/LeafGreen, + 0x238 in
  // Ruby/Sapphire/Emerald), the badge flags, and where the trainer flags start
  // ("defeated trainer n" is flag trainerFlags + n; FireRed checked 2026-11-30)
  badgeFlags?: {
    flagsFromParty: number;
    firstFlag: number;
    count: number;
    trainerFlags?: number;
    // The route that needs no save: SaveBlock2 (player name, trainer id at
    // +0x0A) is found by the player's id and name, SaveBlock1 sits this far
    // behind it, its flags at flagsInSaveBlock1, and "has a Pokémon" (set
    // from the starter on) tells the real block from look-alikes. FireRed
    // (0xFA4) and Emerald (0xFAC) measured on 2026-11-30; Ruby/Sapphire from the sources.
    saveBlock2ToSaveBlock1?: number;
    flagsInSaveBlock1?: number;
    hasPokemonFlag?: number;
  };
  // Gen 5: the badge byte sits in the save's misc block, this far behind the
  // start of the player's record (PKHeX: record 0x19400; misc 0x21200 in
  // Black/White, 0x21100 in Black 2/White 2; badges at misc + 4). Assumes
  // the game keeps its save blocks in memory in file order: checked only in
  // the probe run.
  gen5BadgesFromRecord?: number;
};

const EWRAM: [number, number] = [0x02000000, 0x40000];
const IWRAM: [number, number] = [0x03000000, 0x8000];
const DS_MAIN: [number, number] = [0x02000000, 0x400000];
// Where the save block keeps its copy of the team (after a 32-bit count):
// Ruby/Sapphire/Emerald far in, FireRed/LeafGreen near the start (checked
// against FireRed's memory on 2026-11-30: badge 1 at 0xEE0 behind 0x38)
const SAVE_PARTY_RSE = 0x238;
const SAVE_PARTY_FRLG = 0x38;

const PROFILES: Record<string, Profile> = {
  AXV: { engine: "rs", generation: 3, regions: [IWRAM, EWRAM], playerPartyFirst: true, badgeFlags: { flagsFromParty: 0x1220 - SAVE_PARTY_RSE, firstFlag: 0x807, count: 8, trainerFlags: 0x500, saveBlock2ToSaveBlock1: 0x890, flagsInSaveBlock1: 0x1220, hasPokemonFlag: 0x800 } },
  AXP: { engine: "rs", generation: 3, regions: [IWRAM, EWRAM], playerPartyFirst: true, badgeFlags: { flagsFromParty: 0x1220 - SAVE_PARTY_RSE, firstFlag: 0x807, count: 8, trainerFlags: 0x500, saveBlock2ToSaveBlock1: 0x890, flagsInSaveBlock1: 0x1220, hasPokemonFlag: 0x800 } },
  BPE: { engine: "e", generation: 3, regions: [EWRAM], playerPartyFirst: true, badgeFlags: { flagsFromParty: 0x1270 - SAVE_PARTY_RSE, firstFlag: 0x867, count: 8, trainerFlags: 0x500, saveBlock2ToSaveBlock1: 0xfac, flagsInSaveBlock1: 0x1270, hasPokemonFlag: 0x860 } },
  BPR: { engine: "frlg", generation: 3, regions: [EWRAM], playerPartyFirst: false, badgeFlags: { flagsFromParty: 0x0ee0 - SAVE_PARTY_FRLG, firstFlag: 0x820, count: 8, trainerFlags: 0x500, saveBlock2ToSaveBlock1: 0xfa4, flagsInSaveBlock1: 0x0ee0, hasPokemonFlag: 0x828 } },
  BPG: { engine: "frlg", generation: 3, regions: [EWRAM], playerPartyFirst: false, badgeFlags: { flagsFromParty: 0x0ee0 - SAVE_PARTY_FRLG, firstFlag: 0x820, count: 8, trainerFlags: 0x500, saveBlock2ToSaveBlock1: 0xfa4, flagsInSaveBlock1: 0x0ee0, hasPokemonFlag: 0x828 } },
  // Pokémon Gaia v3.2 replaces the FireRed header code with GAIA; its Gen 3
  // memory layout is based on FireRed, so use the verified FRLG profile.
  GAI: { engine: "frlg", generation: 3, regions: [EWRAM], playerPartyFirst: false, badgeFlags: { flagsFromParty: 0x0ee0 - SAVE_PARTY_FRLG, firstFlag: 0x820, count: 8, trainerFlags: 0x500, saveBlock2ToSaveBlock1: 0xfa4, flagsInSaveBlock1: 0x0ee0, hasPokemonFlag: 0x828 } },
  ADA: { engine: "dp", generation: 4, regions: [DS_MAIN], playerPartyFirst: true },
  APA: { engine: "dp", generation: 4, regions: [DS_MAIN], playerPartyFirst: true },
  CPU: { engine: "pt", generation: 4, regions: [DS_MAIN], playerPartyFirst: true },
  IPK: { engine: "hgss", generation: 4, regions: [DS_MAIN], playerPartyFirst: true },
  IPG: { engine: "hgss", generation: 4, regions: [DS_MAIN], playerPartyFirst: true },
  // Black/White and Black 2/White 2 (the Blaze Black / Volt White hacks and
  // Redux keep these codes). Not yet checked with a real game.
  IRB: { engine: "bw", generation: 5, regions: [DS_MAIN], playerPartyFirst: true, gen5BadgesFromRecord: 0x21200 - 0x19400 + 4 },
  IRA: { engine: "bw", generation: 5, regions: [DS_MAIN], playerPartyFirst: true, gen5BadgesFromRecord: 0x21200 - 0x19400 + 4 },
  IRE: { engine: "b2w2", generation: 5, regions: [DS_MAIN], playerPartyFirst: true, gen5BadgesFromRecord: 0x21100 - 0x19400 + 4 },
  IRD: { engine: "b2w2", generation: 5, regions: [DS_MAIN], playerPartyFirst: true, gen5BadgesFromRecord: 0x21100 - 0x19400 + 4 },
};

export const LANGUAGES: Record<string, string> = { E: "en", D: "de", F: "fr", I: "it", S: "es", J: "ja", K: "ko", P: "en", A: "en" };

// "BPRD" -> FireRed, German. null for a game the auto-tracking does not know.
export function profileFor(gameCode: string): (Profile & { language: string | null }) | null {
  if (!/^[A-Z0-9]{4}$/.test(gameCode)) return null;
  const profile = PROFILES[gameCode.slice(0, 3)];
  if (!profile) return null;
  return { ...profile, language: LANGUAGES[gameCode[3]] ?? null };
}

// Where the cartridge's game code sits in memory: the GBA header in the
// cartridge area, the DS header copy at the top of main memory
export const GAME_CODE_ADDRESS = { 3: 0x080000ac, 4: 0x027ffe0c, 5: 0x027ffe0c } as const;

// Which packs a game belongs to (Lockstep's game ids), for "is this the run's game?"
export const PACKS_BY_ENGINE: Record<Engine, string[]> = {
  rs: ["ruby", "sapphire"],
  e: ["emerald"],
  frlg: ["firered", "gaia"],
  dp: ["diamond-pearl"],
  pt: ["platinum", "renegade-platinum"],
  hgss: ["heartgold", "soulsilver", "sacred-gold", "storm-silver"],
  bw: ["black", "white", "blaze-black", "volt-white"],
  b2w2: ["black-2-white-2", "blaze-black-2-volt-white-2-redux", "blaze-black-2-volt-white-2-redux-v1-4-1"],
};

// "BPRD" -> "FireRed/LeafGreen (DE)", for the settings page's status line
const ENGINE_NAMES: Record<Engine, { de: string; en: string }> = {
  rs: { de: "Rubin/Saphir", en: "Ruby/Sapphire" },
  e: { de: "Smaragd", en: "Emerald" },
  frlg: { de: "Feuerrot/Blattgrün", en: "FireRed/LeafGreen" },
  dp: { de: "Diamant/Perl", en: "Diamond/Pearl" },
  pt: { de: "Platin", en: "Platinum" },
  hgss: { de: "HeartGold/SoulSilver", en: "HeartGold/SoulSilver" },
  bw: { de: "Schwarz/Weiß", en: "Black/White" },
  b2w2: { de: "Schwarz 2/Weiß 2", en: "Black 2/White 2" },
};

export function gameLabel(gameCode: string, lang: string): string {
  const profile = profileFor(gameCode);
  if (!profile) return gameCode;
  const names = ENGINE_NAMES[profile.engine];
  return `${lang === "de" ? names.de : names.en} (${gameCode[3] === "D" ? "DE" : (profile.language ?? "?").toUpperCase()})`;
}
