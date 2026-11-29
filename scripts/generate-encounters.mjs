// Writes data/games/<pack>/encounters.json from PokeAPI's encounter data
// (location-area -> pokemon_encounters -> version_details). One generic
// generator for the official games; the place each PokeAPI area belongs to is
// the pack route of the same English name, else scripts/encounter-maps/<pack>.json
// ({ "<area slug>": <route id> | null }, null = leave out). A pack built from a
// game's own data (Platinum Kaizo) is not touched by this script.
//
//   node scripts/generate-encounters.mjs <pack>... [--write]
//
// Without --write it prints what it would write and the areas it could not
// place. Responses are cached in tmp/pokeapi-cache (gitignored), so a rerun
// costs no requests.
//
// Translation of PokeAPI's slots: every encounter detail is one slot with its
// chance and conditions. Base slots (no condition, a time of day, radar-off,
// swarm-no, slot2-none) are the ordinary method; swarm-yes becomes "swarm",
// radar-on "radar", radio-hoenn/radio-sinnoh "radio"; slot2-<game> (a GBA cartridge in the DS's second slot) is
// left out. time-*/season-* become the slot's time/season. Chances of one
// species, method, time, season and version add up.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(ROOT, "tmp", "pokeapi-cache");
const API = "https://pokeapi.co/api/v2/";

// pack -> the PokeAPI versions it covers (a two-version pack marks exclusives
// with "version")
const PACKS = {
  platinum: ["platinum"],
  "diamond-pearl": ["diamond", "pearl"],
  heartgold: ["heartgold"],
  soulsilver: ["soulsilver"],
  "red-blue": ["red", "blue"],
  yellow: ["yellow"],
  "gold-silver": ["gold"],
  silver: ["silver"],
  crystal: ["crystal"],
  ruby: ["ruby"],
  sapphire: ["sapphire"],
  emerald: ["emerald"],
  firered: ["firered"],
  black: ["black"],
  white: ["white"],
  "black-2-white-2": ["black-2", "white-2"],
  "x-y": ["x", "y"],
  "omega-ruby": ["omega-ruby"],
  "alpha-sapphire": ["alpha-sapphire"],
  sun: ["sun"],
  moon: ["moon"],
  "ultra-sun": ["ultra-sun"],
  "ultra-moon": ["ultra-moon"],
};

const METHOD = {
  walk: "walk",
  "dark-grass": "dark-grass",
  "grass-spots": "rustling",
  "cave-spots": "rustling",
  "bridge-spots": "rustling",
  "rough-terrain": "walk",
  "yellow-flowers": "walk",
  "purple-flowers": "walk",
  "red-flowers": "walk",
  surf: "surf",
  "surf-spots": "rippling-surf",
  "old-rod": "old-rod",
  "good-rod": "good-rod",
  "super-rod": "super-rod",
  "super-rod-spots": "rippling-fish",
  "feebas-tile-fishing": "super-rod",
  "rock-smash": "rock-smash",
  headbutt: "headbutt",
  "headbutt-low": "headbutt",
  "headbutt-normal": "headbutt",
  "headbutt-high": "headbutt",
  "honey-tree": "honey",
  "hidden-grotto": "hidden-grotto",
  horde: "horde",
  sos: "sos",
  "sos-from-bubbling-spot": "sos",
  "roaming-grass": "roaming",
  "roaming-water": "roaming",
  gift: "gift",
  "gift-egg": "egg",
  "npc-trade": "trade",
  static: "static",
  pokeflute: "static",
  "squirt-bottle": "static",
  "wailmer-pail": "static",
  "devon-scope": "static",
  "island-scan": "static",
  seaweed: "walk",
};
const TIME = { "time-morning": "morning", "time-day": "day", "time-night": "night" };
const SEASON = { "season-spring": "spring", "season-summer": "summer", "season-autumn": "autumn", "season-winter": "winter" };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  const rel = url.replace(API, "").replace(/\/$/, "");
  const file = path.join(CACHE, rel.replace(/[/?=&]/g, "_") + ".json");
  if (existsSync(file)) return JSON.parse(await readFile(file, "utf-8"));
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url.startsWith("http") ? url : API + url);
      if (res.ok) {
        const json = await res.json();
        await mkdir(CACHE, { recursive: true });
        await writeFile(file, JSON.stringify(json));
        return json;
      }
      if (res.status === 404) return null;
    } catch {
      // retry
    }
    await sleep(800 * (attempt + 1));
  }
  throw new Error(`fetch failed: ${url}`);
}

const norm = (s) => (s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const idOf = (url) => Number(url.replace(/\/$/, "").split("/").pop());

async function areasOf(versions) {
  const regions = new Set();
  for (const v of versions) {
    const version = await get(`version/${v}`);
    const group = await get(version.version_group.url);
    for (const r of group.regions) regions.add(r.name);
  }
  const areas = [];
  for (const region of regions) {
    const data = await get(`region/${region}`);
    for (const loc of data.locations) {
      const location = await get(loc.url);
      for (const a of location.areas) areas.push({ area: a, location });
    }
  }
  return areas;
}

function translate(detailsByVersion, versions, inGame) {
  // (method, time, season, version, species) -> entry
  const acc = new Map();
  for (const { pokemonId, version, details } of detailsByVersion) {
    if (!inGame(pokemonId)) continue;
    for (const d of details) {
      let method = METHOD[d.method.name];
      if (!method) continue;
      const conds = d.condition_values.map((c) => c.name);
      if (conds.some((c) => c.startsWith("slot2-") && c !== "slot2-none")) continue;
      if (conds.includes("swarm-yes")) method = "swarm";
      if (conds.includes("radar-on")) method = "radar";
      // HeartGold/SoulSilver: the Pokégear's Hoenn/Sinnoh sound replaces two grass slots - not plain grass
      if (conds.includes("radio-hoenn") || conds.includes("radio-sinnoh")) method = "radio";
      const time = conds.map((c) => TIME[c]).find(Boolean);
      const season = conds.map((c) => SEASON[c]).find(Boolean);
      const key = [method, time ?? "", season ?? "", version, pokemonId].join("|");
      const chance = method === "gift" || method === "egg" || method === "static" || method === "trade" ? undefined : d.chance;
      const e = acc.get(key);
      if (e) {
        e.minLevel = Math.min(e.minLevel, d.min_level);
        e.maxLevel = Math.max(e.maxLevel, d.max_level);
        if (chance !== undefined) e.chance = (e.chance ?? 0) + chance;
      } else {
        acc.set(key, {
          method,
          pokemonId,
          minLevel: d.min_level,
          maxLevel: d.max_level,
          ...(chance !== undefined ? { chance } : {}),
          ...(time ? { time } : {}),
          ...(season ? { season } : {}),
          version,
        });
      }
    }
  }
  // A slot every version of the pack has needs no version mark.
  const out = [];
  const byRest = new Map();
  for (const e of acc.values()) {
    const { version, ...rest } = e;
    const k = JSON.stringify(rest);
    if (!byRest.has(k)) byRest.set(k, { rest, versions: new Set() });
    byRest.get(k).versions.add(version);
  }
  for (const { rest, versions: vs } of byRest.values()) {
    if (versions.length === 1 || vs.size === versions.length) out.push(rest);
    else for (const v of vs) out.push({ ...rest, version: v });
  }
  for (const e of out) if (e.chance !== undefined) e.chance = Math.min(100, Math.round(e.chance * 10) / 10);
  return out;
}

// "1f route 207" -> "1F Route 207", "0 9 different unown caught" -> "0-9 Different Unown Caught".
const areaLabel = (label) =>
  label
    .replace(/(\d+) (\d+)/g, "$1-$2")
    .split(" ")
    .map((w) => (/^b?\d+f$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");

const ORDER = ["walk", "dark-grass", "rustling", "swarm", "radar", "honey", "headbutt", "rock-smash", "surf", "rippling-surf", "old-rod",
  "good-rod", "super-rod", "rippling-fish", "horde", "sos", "hidden-grotto", "roaming", "static", "gift", "egg", "trade", "other"];
const TIME_ORDER = { undefined: 0, morning: 1, day: 2, night: 3 };

async function generate(pack, write) {
  const versions = PACKS[pack];
  if (!versions) throw new Error(`unknown pack ${pack} (known: ${Object.keys(PACKS).join(", ")})`);
  const dir = path.join(ROOT, "data", "games", pack);
  const game = JSON.parse(await readFile(path.join(dir, "game.json"), "utf-8"));
  const routes = JSON.parse(await readFile(path.join(dir, "routes.json"), "utf-8"));
  const mapFile = path.join(ROOT, "scripts", "encounter-maps", `${pack}.json`);
  const manual = existsSync(mapFile) ? JSON.parse(await readFile(mapFile, "utf-8")) : {};
  const byName = new Map(routes.map((r) => [norm(r.names.en), r.id]));
  // The game's species and their formes (Alolan Rattata is PokeAPI's 10091): a forme counts when its species does.
  const baseOf = new Map(pokemon.map((p) => [p.id, p.baseId ?? p.id]));
  const inGame = (id) => baseOf.has(id) && baseOf.get(id) <= game.dexLimit;
  const areas = await areasOf(versions);
  const perRoute = new Map();
  const unplaced = [];
  for (const { area, location } of areas) {
    const data = await get(area.url);
    const details = [];
    for (const pe of data.pokemon_encounters) {
      for (const vd of pe.version_details) {
        if (versions.includes(vd.version.name)) details.push({ pokemonId: idOf(pe.pokemon.url), version: vd.version.name, details: vd.encounter_details });
      }
    }
    if (details.length === 0) continue;
    const slots = translate(details, versions, inGame);
    if (slots.length === 0) continue;
    const locName = location.names.find((n) => n.language.name === "en")?.name ?? location.name;
    // "Sea Route 19" / "Kanto Power Plant": PokeAPI's region and sea prefixes are not in the pack names
    const bare = locName.replace(/^(Kanto|Johto|Hoenn|Sinnoh|Unova|Kalos|Alola)\s+/i, "").replace(/^Sea\s+/i, "");
    let routeId = area.name in manual ? manual[area.name] : (byName.get(norm(locName)) ?? byName.get(norm(bare)));
    if (routeId === undefined) {
      unplaced.push(`${area.name} (${locName})`);
      continue;
    }
    if (routeId === null) continue;
    // The part of the place this area is ("1F", "B1F"), when the location has several.
    const label = location.areas.length > 1 ? area.name.replace(location.name, "").replace(/^-|-area$/g, "").replace(/-/g, " ").trim() : "";
    if (!perRoute.has(routeId)) perRoute.set(routeId, []);
    perRoute.get(routeId).push({ label, slots });
  }
  const out = {};
  for (const route of routes) {
    const parts = perRoute.get(route.id);
    if (!parts) continue;
    const sorted = (list) =>
      list.sort((a, b) => ORDER.indexOf(a.method) - ORDER.indexOf(b.method) || TIME_ORDER[a.time] - TIME_ORDER[b.time] || (b.chance ?? 0) - (a.chance ?? 0));
    if (parts.length === 1) out[route.id] = sorted(parts[0].slots);
    else out[route.id] = parts.flatMap((p) => sorted(p.slots).map((e) => (p.label ? { ...e, area: { en: areaLabel(p.label) } } : e)));
  }
  const withData = Object.keys(out).length;
  console.log(`${pack}: ${withData} of ${routes.length} places with encounters; ${unplaced.length} areas not placed`);
  for (const u of unplaced) console.log("   not placed:", u);
  const missing = routes.filter((r) => r.type === "route" && !out[r.id]).map((r) => `${r.id} ${r.names.en}`);
  if (missing.length) console.log("   places without data:", missing.join(", "));
  if (write) {
    await writeFile(path.join(dir, "encounters.json"), JSON.stringify(out, null, 1) + "\n", "utf-8");
    console.log(`   written ${path.relative(ROOT, path.join(dir, "encounters.json"))}`);
  }
}

const pokemon = JSON.parse(await readFile(path.join(ROOT, "data", "pokemon.json"), "utf-8"));
const args = process.argv.slice(2);
const write = args.includes("--write");
for (const pack of args.filter((a) => !a.startsWith("--"))) await generate(pack, write);
