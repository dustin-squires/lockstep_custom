// The damage-calc export: a team in Pokémon Showdown's text format, the one
// calc.pokemonshowdown.com (and most fan calcs) import. Pure and client-safe;
// the caller resolves English names (Showdown's dex is English and uses the
// current move and item names) and hands over the battle set
// (src/lib/battleSet.ts). Missing fields are left out, the calc fills its
// defaults. Fields the generation does not have are never written.
import { STAT_KEYS, type StatKey, type StatSpread } from "@/lib/battleSet";

export type ShowdownMon = {
  // Showdown's species name (showdownSpecies)
  species: string;
  nickname: string | null;
  level: number | null;
  item: string | null;
  ability: string | null;
  nature: string | null;
  moves: string[];
  ivs: StatSpread | null;
  evs: StatSpread | null;
};

const STAT_NAMES: Record<StatKey, string> = { hp: "HP", atk: "Atk", def: "Def", spa: "SpA", spd: "SpD", spe: "Spe" };

// Showdown's species name: a forme by its own spelling (data/showdown-formes.json,
// "Deoxys-Attack"), otherwise the English name; the Nidoran pair carry
// their gender as a suffix.
export function showdownSpecies(
  pokemon: { id: number; names: { en: string }; baseId?: number },
  formes: Record<string, string>,
): string {
  const forme = formes[pokemon.id];
  if (forme) return forme;
  return pokemon.names.en.replace(/♀$/, "-F").replace(/♂$/, "-M");
}

function spreadLine(label: string, spread: StatSpread | null, skip: number): string | null {
  if (!spread) return null;
  const parts = STAT_KEYS.filter((k) => spread[k] !== skip).map((k) => `${spread[k]} ${STAT_NAMES[k]}`);
  return parts.length > 0 ? `${label}: ${parts.join(" / ")}` : null;
}

// Gen 1/2 store DVs (0-15); Showdown writes IVs there too and reads a DV as
// half the IV, so DV 15 is the default 31.
function ivsFor(ivs: StatSpread | null, generation: number): StatSpread | null {
  if (!ivs || generation > 2) return ivs;
  const out = { ...ivs };
  for (const k of STAT_KEYS) out[k] = ivs[k] * 2 + 1;
  return out;
}

export function showdownSet(mon: ShowdownMon, generation: number): string {
  const name = mon.nickname && mon.nickname !== mon.species ? `${mon.nickname} (${mon.species})` : mon.species;
  const lines = [mon.item && generation >= 2 ? `${name} @ ${mon.item}` : name];
  if (mon.ability && generation >= 3) lines.push(`Ability: ${mon.ability}`);
  if (mon.level !== null && mon.level !== 100) lines.push(`Level: ${mon.level}`);
  if (generation >= 3) {
    const evs = spreadLine("EVs", mon.evs, 0);
    if (evs) lines.push(evs);
    if (mon.nature) lines.push(`${mon.nature} Nature`);
  }
  const ivs = spreadLine("IVs", ivsFor(mon.ivs, generation), 31);
  if (ivs) lines.push(ivs);
  for (const move of mon.moves) lines.push(`- ${move}`);
  return lines.join("\n");
}

export function showdownTeam(mons: ShowdownMon[], generation: number): string {
  return mons.map((mon) => showdownSet(mon, generation)).join("\n\n") + "\n";
}

// The calc with the game's generation chosen (it knows Gen 1-9)
export function calcUrl(generation: number): string {
  const gen = Math.min(9, Math.max(1, Math.round(generation)));
  return `https://calc.pokemonshowdown.com/?gen=${gen}`;
}
