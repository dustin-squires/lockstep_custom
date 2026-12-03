// The Professor Oak Challenge: before each badge the game forces on you,
// catch and evolve every Pokémon you can reach. The lists are Mewlax's
// (r/ProfessorOak), imported from their spreadsheets (ROM hacks: their
// guides' text) into
// data/games/<pack>/oak.json by scripts/import-oak-sheets.py and used with
// their permission on the condition of credit (THIRD_PARTY_NOTICES.md).
// Pure and client-safe; tested in oakChallenge.test.ts.

export type OakEntry = {
  id: number;
  // Where and how to get it, one line per way, in Mewlax's English
  how: string;
  note?: string;
};

export type OakGroup = {
  // all: every species counts. optional: listed, never required (no regional
  // dex entry, or required only after the National Dex). choice: the player
  // picks `pick` of the options (a starter line, an Eevee evolution).
  kind: "all" | "optional" | "choice";
  label?: string;
  species: OakEntry[];
  // choice only: each option is one species or one evolution line
  options?: number[][];
  pick?: number;
  // choice only: a "Remaining ..." group lists every option again, the ones
  // picked before included, and is complete only with `need` of them
  need?: number;
  // choice only: an optional choice (Sword/Shield's Alolan starters)
  optional?: boolean;
};

export type OakSectionData = {
  title: string;
  notes?: string[];
  // A section the sheet does not count (Diamond/Pearl's GBA insertion)
  bonus?: boolean;
  groups: OakGroup[];
};

export type OakEdition = {
  key: string;
  name: string;
  // Mewlax's written guide for the game, and the spreadsheet the list is from
  guide: string;
  sheet: string;
  // ROM hacks: read from the guide's text (its section tables are pictures),
  // so sections and counts can differ a little from the guide's
  approximate?: boolean;
  sections: OakSectionData[];
};

export type OakPlan = {
  source: string;
  // The page Mewlax asked to be credited with (their master guides post)
  credit: string;
  editions: OakEdition[];
};

export type OakProgress = { have: number; total: number };

// Section titles in the app's other languages, keyed by Mewlax's English
// title (data/oak-titles.json, scripts/generate-oak-titles.mjs). The rest of
// the list (places, notes, group labels) stays in Mewlax's English.
export type OakTitles = Record<string, Partial<Record<string, string>>>;

export function localizeOakTitles(edition: OakEdition, titles: OakTitles, lang: string): OakEdition {
  if (lang === "en") return edition;
  return {
    ...edition,
    sections: edition.sections.map((s) => ({ ...s, title: titles[s.title]?.[lang] ?? s.title })),
  };
}

// The run's edition, or the pack's first when the stored key is unknown
export function oakEditionOf(plan: OakPlan, key: string | null): OakEdition | null {
  if (!key) return null;
  return plan.editions.find((e) => e.key === key) ?? plan.editions[0] ?? null;
}

export function oakSpeciesIds(edition: OakEdition): Set<number> {
  const ids = new Set<number>();
  for (const section of edition.sections) for (const group of section.groups) for (const e of group.species) ids.add(e.id);
  return ids;
}

function isOptional(group: OakGroup, section: OakSectionData): boolean {
  return Boolean(section.bonus) || group.kind === "optional" || Boolean(group.optional);
}

// What a group counts towards its section: every species, or for a choice
// the `pick` largest options. An owned option of a "Remaining" group is first
// put down to the picks made before (need - pick of them).
export function oakGroupProgress(group: OakGroup, owned: ReadonlySet<number>): OakProgress {
  if (group.kind !== "choice" || !group.options?.length) {
    return { have: group.species.filter((e) => owned.has(e.id)).length, total: group.species.length };
  }
  const pick = group.pick ?? 1;
  const earlier = Math.max(0, (group.need ?? pick) - pick);
  const total = [...group.options]
    .map((o) => o.length)
    .sort((a, b) => b - a)
    .slice(0, pick)
    .reduce((sum, n) => sum + n, 0);
  const counted = group.options
    .map((o) => ({ size: o.length, have: o.filter((id) => owned.has(id)).length }))
    .sort((a, b) => b.have / b.size - a.have / a.size || b.have - a.have)
    .slice(earlier, earlier + pick)
    .reduce((sum, o) => sum + o.have, 0);
  return { have: Math.min(counted, total), total };
}

// A section's required and optional counts (a bonus section is all optional)
export function oakSectionProgress(
  section: OakSectionData,
  owned: ReadonlySet<number>,
): { required: OakProgress; optional: OakProgress } {
  const required = { have: 0, total: 0 };
  const optional = { have: 0, total: 0 };
  for (const group of section.groups) {
    const p = oakGroupProgress(group, owned);
    const into = isOptional(group, section) ? optional : required;
    into.have += p.have;
    into.total += p.total;
  }
  return { required, optional };
}

export function oakEditionProgress(edition: OakEdition, owned: ReadonlySet<number>): OakProgress {
  const out = { have: 0, total: 0 };
  for (const section of edition.sections) {
    const { required } = oakSectionProgress(section, owned);
    out.have += required.have;
    out.total += required.total;
  }
  return out;
}

// A choice group with an option complete needs nothing more from the others
// (they show as "not needed" rather than missing)
export function oakChoiceSettled(group: OakGroup, owned: ReadonlySet<number>): boolean {
  if (group.kind !== "choice") return false;
  const p = oakGroupProgress(group, owned);
  return p.have >= p.total;
}

// The options a choice has ruled out: once as many options are started (one
// of their species owned) as the group needs, the untouched ones cannot count
// any more (a second starter line). A "Remaining" group needs every option,
// so it never rules one out.
export function oakClosedSpecies(group: OakGroup, owned: ReadonlySet<number>): Set<number> {
  const closed = new Set<number>();
  if (group.kind !== "choice" || !group.options?.length) return closed;
  const started = group.options.filter((o) => o.some((id) => owned.has(id)));
  if (started.length < (group.need ?? group.pick ?? 1)) return closed;
  for (const option of group.options) {
    if (!started.includes(option)) for (const id of option) closed.add(id);
  }
  return closed;
}

// The species a player has from the run itself: every catch and every form
// it evolved through on the way to its current one
export function ownedFromCatches(
  catches: { pokemonId: number; currentPokemonId: number | null }[],
  evolutionPath: (from: number, to: number) => number[],
): Set<number> {
  const owned = new Set<number>();
  for (const c of catches) {
    owned.add(c.pokemonId);
    if (c.currentPokemonId && c.currentPokemonId !== c.pokemonId) {
      for (const id of evolutionPath(c.pokemonId, c.currentPokemonId)) owned.add(id);
      owned.add(c.currentPokemonId);
    }
  }
  return owned;
}
