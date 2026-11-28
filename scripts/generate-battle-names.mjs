// Names of items, abilities and natures in the five languages, for the opponent
// teams of trainers.json (held item, ability, nature):
//   data/items.json      { source, generatedAt, items:     { <slug>: { names } } }
//   data/abilities.json  { source, generatedAt, abilities: { <slug>: { names } } }
//   data/natures.json    { source, generatedAt, natures:   { <slug>: { names, up?, down? } } }
// up/down are the raised and lowered stat (KP/Ang./... keys of PokemonStats);
// neutral natures have neither. Read from PokeAPI's own CSV tables (the data
// its API serves), a handful of downloads instead of thousands of requests.
// A hack's own items and abilities are not here: they come with the pack.
// Run manually: node scripts/generate-battle-names.mjs   (network, a few seconds)
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv";
// PokeAPI's language ids
const LANG_IDS = { 5: "fr", 6: "de", 7: "es", 8: "it", 9: "en" };
const STAT_KEYS = { 2: "Ang.", 3: "Vert.", 4: "Sp.-A.", 5: "Sp.-V.", 6: "Init." };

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

// RFC 4180 enough for PokeAPI's tables (quoted fields may hold commas and quotes).
function parse(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, k) => [h, r[k] ?? ""])));
}

// <slug table> + <names table> -> { slug: { names } }, sorted, English required.
async function named(base, namesTable, idField) {
  const [things, names] = await Promise.all([table(base), table(namesTable)]);
  const byId = new Map(things.map((t) => [t.id, { slug: t.identifier, row: t, names: {} }]));
  for (const n of names) {
    const lang = LANG_IDS[n.local_language_id];
    const entry = byId.get(n[idField]);
    if (lang && entry && n.name) entry.names[lang] = n.name;
  }
  const out = {};
  for (const e of [...byId.values()].sort((a, b) => a.slug.localeCompare(b.slug))) {
    if (!e.names.en) continue;
    out[e.slug] = { names: Object.fromEntries(["de", "en", "fr", "es", "it"].filter((l) => e.names[l]).map((l) => [l, e.names[l]])), row: e.row };
  }
  return out;
}

const now = new Date().toISOString();
const source = "PokeAPI (github.com/PokeAPI/pokeapi, data/v2/csv)";
const write = (file, key, value) =>
  writeFile(path.join(DATA, file), JSON.stringify({ source, generatedAt: now, [key]: value }, null, 1) + "\n", "utf-8");

const items = await named("items", "item_names", "item_id");
const abilities = await named("abilities", "ability_names", "ability_id");
const natures = await named("natures", "nature_names", "nature_id");
const strip = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { names: v.names }]));
const natureOut = Object.fromEntries(
  Object.entries(natures).map(([slug, v]) => {
    const up = STAT_KEYS[v.row.increased_stat_id];
    const down = STAT_KEYS[v.row.decreased_stat_id];
    return [slug, up === down ? { names: v.names } : { names: v.names, up, down }];
  }),
);
await write("items.json", "items", strip(items));
await write("abilities.json", "abilities", strip(abilities));
await write("natures.json", "natures", natureOut);
console.log(`items ${Object.keys(items).length}, abilities ${Object.keys(abilities).length}, natures ${Object.keys(natureOut).length}`);
