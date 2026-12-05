// The game's own numbers for what a battle set holds, so the auto-tracking
// (src/lib/sync/gameMon.ts) can name a Pokémon's moves, held item and ability:
//   data/sync/battle-indices.json
//   { source, generatedAt,
//     moves:     { "<move number>": "<move slug>" }          (Gen 3-5: 1-559)
//     abilities: { "<ability number>": "<ability slug>" }    (Gen 3-5: 1-164)
//     items:     { "3"|"4"|"5": { "<item index>": "<item slug>" } }
//     gen3Abilities: { "<national dex>": ["<slot 0>", "<slot 1>"] } }
// Gen 3 stores only which of the species' two abilities a Pokémon has, so the
// species' abilities as they were in Gen 3 come along (PokeAPI's past
// abilities roll later changes back: Gengar had Levitate).
// Read from PokeAPI's own CSV tables, the same source as generate-battle-names.mjs.
// Run manually: node scripts/generate-sync-battle-indices.mjs   (network, a few seconds)
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "sync", "battle-indices.json");
const CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv";
const MAX_MOVE = 559;
const MAX_ABILITY = 164;
const GEN3_DEX = 386;

async function table(name) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${CSV}/${name}.csv`);
      if (res.ok) return parse(await res.text());
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
  throw new Error(`download failed: ${name}.csv`);
}

// The tables used here hold no quoted fields.
function parse(text) {
  const [head, ...body] = text.split(/\r?\n/).filter(Boolean).map((line) => line.split(","));
  return body.map((r) => Object.fromEntries(head.map((h, k) => [h, r[k] ?? ""])));
}

const [moves, abilities, items, itemIndices, pokemonAbilities, pastAbilities] = await Promise.all([
  table("moves"),
  table("abilities"),
  table("items"),
  table("item_game_indices"),
  table("pokemon_abilities"),
  table("pokemon_abilities_past"),
]);

const moveOut = {};
for (const m of moves) if (Number(m.id) >= 1 && Number(m.id) <= MAX_MOVE) moveOut[m.id] = m.identifier;

const abilityById = new Map(abilities.map((a) => [a.id, a.identifier]));
const abilityOut = {};
for (const a of abilities) if (Number(a.id) >= 1 && Number(a.id) <= MAX_ABILITY) abilityOut[a.id] = a.identifier;

const itemSlug = new Map(items.map((i) => [i.id, i.identifier]));
const itemOut = { 3: {}, 4: {}, 5: {} };
for (const row of itemIndices) {
  const gen = Number(row.generation_id);
  const slug = itemSlug.get(row.item_id);
  if (itemOut[gen] && slug) itemOut[gen][row.game_index] = slug;
}

// Gen 3 abilities: today's slots 1 and 2, overridden by the earliest past
// entry that still covers Gen 3 (generation_id = the last generation it held).
const gen3Out = {};
for (let dex = 1; dex <= GEN3_DEX; dex++) {
  const slots = { 1: null, 2: null };
  for (const row of pokemonAbilities) {
    if (Number(row.pokemon_id) === dex && row.is_hidden === "0") slots[row.slot] = abilityById.get(row.ability_id) ?? null;
  }
  const past = pastAbilities.filter((row) => Number(row.pokemon_id) === dex && Number(row.generation_id) >= 3 && row.is_hidden !== "1");
  if (past.length > 0) {
    const gen = Math.min(...past.map((row) => Number(row.generation_id)));
    for (const row of past) {
      if (Number(row.generation_id) === gen && (row.slot === "1" || row.slot === "2")) {
        slots[row.slot] = row.ability_id ? (abilityById.get(row.ability_id) ?? null) : null;
      }
    }
  }
  if (!slots[1]) continue;
  // Abilities from after Gen 3 cannot be a Gen 3 slot
  const known = (slug) => slug && Number([...abilityById].find(([, s]) => s === slug)?.[0]) <= 76;
  const first = known(slots[1]) ? slots[1] : null;
  const second = known(slots[2]) ? slots[2] : first;
  if (first) gen3Out[dex] = [first, second];
}

await writeFile(
  OUT,
  JSON.stringify(
    {
      source: "PokeAPI (github.com/PokeAPI/pokeapi, data/v2/csv)",
      generatedAt: new Date().toISOString(),
      moves: moveOut,
      abilities: abilityOut,
      items: itemOut,
      gen3Abilities: gen3Out,
    },
    null,
    1,
  ) + "\n",
  "utf-8",
);
console.log(
  `moves ${Object.keys(moveOut).length}, abilities ${Object.keys(abilityOut).length}, items ${Object.values(itemOut).map((t) => Object.keys(t).length).join("/")}, gen3 species ${Object.keys(gen3Out).length}`,
);
