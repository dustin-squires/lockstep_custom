// Puts the official games' starters, gifts, eggs and one-time encounters on
// their own static places, where the Encounter tab offers them and
// auto-tracking looks for them, instead of the town or route the encounter
// generators found them on. Idempotent; run it after any encounter generator
// (scripts/generate-encounters.mjs, the game-data tools).
//
//   node scripts/fix-static-routes.mjs [--write]
//
// 1. Starters (MOVES): each game's trio onto its starter route, off the place
//    where the player picks them (Pallet Town, Route 101, Route 201, ...); a
//    target without a slot for a species gets a level-5 gift. Only "gift"
//    slots move; a wild encounter of the same species stays.
// 2. Every still-empty static place of an official pack takes the static,
//    gift and egg slots of the place its name contains ("Lapras Union Cave"
//    <- Union Cave): first the places that name a species (only that
//    species), then the others ("Fossil, Nacrene City", "Primo Egg") with
//    what is left there. Trades and wild slots stay.
// ROM hacks are left alone: their data comes from their own games.
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const KANTO = [1, 4, 7];
const JOHTO = [152, 155, 158];
const HOENN = [252, 255, 258];
const SINNOH = [387, 390, 393];
const UNOVA = [495, 498, 501];

// pack -> [species, target route's English name][]
const MOVES = {
  "red-blue": [[KANTO, "Starter"]],
  firered: [[KANTO, "Starter"]],
  yellow: [[[25], "Starter"]],
  "gold-silver": [[JOHTO, "Starter"]],
  silver: [[JOHTO, "Starter"]],
  crystal: [[JOHTO, "Starter"]],
  heartgold: [
    [JOHTO, "New Bark Town (Starter)"],
    [KANTO, "Pallet Town (Kanto Starter)"],
  ],
  soulsilver: [
    [JOHTO, "New Bark Town (Starter)"],
    [KANTO, "Pallet Town (Kanto Starter)"],
  ],
  ruby: [[HOENN, "Starter"]],
  sapphire: [[HOENN, "Starter"]],
  emerald: [
    [HOENN, "Starter"],
    [JOHTO, "Littleroot Town (Johto Starter)"],
  ],
  "diamond-pearl": [[SINNOH, "Starter"]],
  platinum: [[SINNOH, "Starter"]],
  black: [[UNOVA, "Starter"]],
  white: [[UNOVA, "Starter"]],
  "black-2-white-2": [[UNOVA, "Starter"]],
  "x-y": [[[650, 653, 656], "Starter"]],
  "omega-ruby": [[HOENN, "Starter"]],
  "alpha-sapphire": [[HOENN, "Starter"]],
  sun: [[[722, 725, 728], "Starter"]],
  moon: [[[722, 725, 728], "Starter"]],
  "ultra-sun": [[[722, 725, 728], "Starter"]],
  "ultra-moon": [[[722, 725, 728], "Starter"]],
  sword: [[[810, 813, 816], "Starter"]],
  shield: [[[810, 813, 816], "Starter"]],
  "brilliant-diamond-shining-pearl": [[SINNOH, "Starter"]],
  "scarlet-violet": [[[906, 909, 912], "Starter"]],
};
// Gifts whose static place names another town than the one they come from
// (the fossils of Mt. Moon and Pewter City are revived on Cinnabar Island)
for (const pack of ["red-blue", "firered", "yellow"]) {
  MOVES[pack].push([[138, 140], "Fossil Mt. Moon"], [[142], "Old Amber Pewter City"]);
}
const SPECIAL = new Set(["static", "gift", "egg"]);
const species = JSON.parse(await readFile(path.join(ROOT, "data", "pokemon.json"), "utf-8"));
const speciesByName = new Map(species.filter((p) => p.baseId === undefined).map((p) => [p.names.en.toLowerCase(), p.id]));

// "Kecleon Route 119" names Route 119, not Route 11 (as namesPlace in src/lib/sync/reconcile.ts)
function namesPlace(staticName, routeName) {
  for (let at = staticName.indexOf(routeName); at >= 0; at = staticName.indexOf(routeName, at + 1)) {
    const after = staticName[at + routeName.length];
    if (after === undefined || !/[\p{L}\p{N}]/u.test(after)) return true;
  }
  return false;
}

// The species a static place's English name mentions ("Braviary/Mandibuzz, Route 4" -> both)
function namedSpecies(name) {
  const words = name.replace(/[(),/]/g, " ").split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < words.length; i++) {
    for (let j = Math.min(words.length, i + 3); j > i; j--) {
      const id = speciesByName.get(words.slice(i, j).join(" ").toLowerCase());
      if (id) out.push(id);
    }
  }
  return out;
}

const write = process.argv.includes("--write");
let changed = 0;
for (const pack of (await readdir(path.join(ROOT, "data", "games"))).sort()) {
  const moves = MOVES[pack] ?? [];
  const dir = path.join(ROOT, "data", "games", pack);
  const routes = JSON.parse(await readFile(path.join(dir, "routes.json"), "utf-8"));
  const file = path.join(dir, "encounters.json");
  const text = await readFile(file, "utf-8");
  const encounters = JSON.parse(text);
  const notes = [];
  for (const [species, targetName] of moves) {
    const target = routes.find((r) => r.names.en === targetName);
    if (!target) throw new Error(`${pack}: no route "${targetName}"`);
    const kept = new Map(); // species -> the first gift slot found (its levels)
    for (const [routeId, slots] of Object.entries(encounters)) {
      const out = [];
      for (const slot of slots) {
        if (slot.method === "gift" && species.includes(slot.pokemonId)) {
          if (!kept.has(slot.pokemonId)) kept.set(slot.pokemonId, slot);
          if (Number(routeId) !== target.id) {
            const from = routes.find((r) => r.id === Number(routeId));
            notes.push(`${slot.pokemonId} off ${from?.names.en ?? routeId}`);
          }
          continue;
        }
        out.push(slot);
      }
      if (out.length > 0) encounters[routeId] = out;
      else delete encounters[routeId];
    }
    const gifts = species.map((id) => {
      const slot = kept.get(id);
      return slot ? { ...slot } : { method: "gift", pokemonId: id, minLevel: 5, maxLevel: 5 };
    });
    const rest = (encounters[target.id] ?? []).filter((s) => !(s.method === "gift" && species.includes(s.pokemonId)));
    encounters[target.id] = [...gifts, ...rest];
  }
  const game = JSON.parse(await readFile(path.join(dir, "game.json"), "utf-8"));
  if ((game.kind ?? "official") === "official") {
    for (const pass of ["species", "rest"]) {
      for (const target of routes.filter((r) => r.type === "static" && !(encounters[r.id] ?? []).length)) {
        const named = namedSpecies(target.names.en);
        if ((pass === "species") !== named.length > 0) continue;
        const place = routes
          .filter((r) => r.type !== "static" && namesPlace(target.names.en, r.names.en))
          .sort((x, y) => y.names.en.length - x.names.en.length)[0];
        if (!place) continue;
        const slots = encounters[place.id] ?? [];
        const moving = slots.filter((x) => SPECIAL.has(x.method) && (named.length === 0 || named.includes(x.pokemonId)));
        if (moving.length === 0) continue;
        encounters[target.id] = moving;
        const left = slots.filter((x) => !moving.includes(x));
        if (left.length > 0) encounters[place.id] = left;
        else delete encounters[place.id];
        notes.push(`${target.names.en} <- ${place.names.en}`);
      }
    }
  }
  // Written as the file was (route ids, being numbers, keep ascending order by themselves)
  const indent = /^\{\r?\n( +)/.exec(text)?.[1].length ?? 1;
  const next = JSON.stringify(encounters, null, indent) + (text.endsWith("\n") ? "\n" : "");
  if (JSON.stringify(encounters) !== JSON.stringify(JSON.parse(text))) {
    changed++;
    console.log(`${pack}: ${notes.length ? notes.join("; ") : "starters added"}`);
    if (write) await writeFile(file, next);
  }
}
console.log(changed === 0 ? "static places: all in place" : `${changed} pack(s) ${write ? "written" : "to change (run with --write)"}`);
