// Showdown's spelling of every alternate forme in data/pokemon.json (ids
// 10001+), for the damage-calc export (src/lib/showdownExport.ts):
//   data/showdown-formes.json  { source, generatedAt, formes: { "<id>": "Deoxys-Attack" } }
// Showdown names a forme "<Species>-<Forme>", which is PokeAPI's identifier
// with each part capitalised (deoxys-attack, raichu-alola, rotom-heat). Read
// from PokeAPI's own CSV tables, like generate-battle-names.mjs.
// Run manually: node scripts/generate-showdown-formes.mjs   (network, a few seconds)
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data", "showdown-formes.json");
const CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon.csv";

const res = await fetch(CSV);
if (!res.ok) throw new Error(`download failed: ${res.status}`);
const [head, ...rows] = (await res.text()).split(/\r?\n/).filter(Boolean).map((line) => line.split(","));
const idAt = head.indexOf("id");
const slugAt = head.indexOf("identifier");
const slugById = new Map(rows.map((r) => [Number(r[idAt]), r[slugAt]]));

const list = JSON.parse(await readFile(path.join(ROOT, "data", "pokemon.json"), "utf-8"));
const pokemon = Array.isArray(list) ? list : Object.values(list);

// Each hyphen-separated part capitalised; Showdown writes a few parts its own way
const SPECIAL = { "mr-mime": "Mr. Mime", "mime-jr": "Mime Jr.", "mr-rime": "Mr. Rime", "farfetchd": "Farfetch’d", "sirfetchd": "Sirfetch’d" };
function showdownName(slug) {
  for (const [from, to] of Object.entries(SPECIAL)) {
    if (slug === from) return to;
    if (slug.startsWith(`${from}-`)) return `${to}-${showdownName(slug.slice(from.length + 1))}`;
  }
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("-");
}

const formes = {};
for (const p of pokemon) {
  if (p.id < 10001 || p.id > 19999) continue;
  const slug = slugById.get(p.id);
  if (slug) formes[p.id] = showdownName(slug);
}
await writeFile(
  OUT,
  JSON.stringify({ source: "PokeAPI (github.com/PokeAPI/pokeapi, data/v2/csv)", generatedAt: new Date().toISOString(), formes }, null, 1) + "\n",
  "utf-8",
);
console.log(`formes ${Object.keys(formes).length}`);
