// Every game the app ships, read from the app's own packs (data/games/*/game.json)
// at build time, so the landing page never lists fewer games than the app has.
// Main series grouped by generation, ROM hacks by the console they run on, fan
// games apart; each game under its name in the page's language.
import fs from "node:fs";
import path from "node:path";
import { PACKS_BY_ENGINE } from "../../../src/lib/sync/profiles";

type Pack = { id: string; sort: number; kind: string; generation: number; names: Record<string, string> };

const packs = Object.values(
  import.meta.glob<Pack>("../../../data/games/*/game.json", { eager: true, import: "default" }),
).sort((a, b) => a.sort - b.sort || a.id.localeCompare(b.id));

export type GameRow = { label: string; games: string[] };
export type GameGroup = { kind: "official" | "romhack" | "fangame"; rows: GameRow[] };

// The console a ROM hack's base game ran on
const CONSOLE: Record<number, string> = { 1: "Game Boy", 2: "Game Boy Color", 3: "GBA", 4: "DS", 5: "DS", 6: "3DS", 7: "3DS" };

function rows(list: Pack[], labelOf: (pack: Pack) => string, lang: string): GameRow[] {
  const out: GameRow[] = [];
  for (const pack of list) {
    const label = labelOf(pack);
    const name = pack.names[lang] ?? pack.names.en;
    const row = out.find((r) => r.label === label);
    if (row) row.games.push(name);
    else out.push({ label, games: [name] });
  }
  return out;
}

export function gameGroups(lang: string, genLabel: string): GameGroup[] {
  const of = (kind: string) => packs.filter((p) => p.kind === kind);
  return [
    { kind: "official" as const, rows: rows(of("official"), (p) => genLabel.replace("{n}", String(p.generation)), lang) },
    { kind: "romhack" as const, rows: rows(of("romhack"), (p) => CONSOLE[p.generation] ?? "", lang) },
    { kind: "fangame" as const, rows: rows(of("fangame"), () => "PC", lang) },
  ].filter((group) => group.rows.length > 0);
}

// How many ROM hacks the app knows besides the ones a sentence names: versions
// of one hack ("Blazing Emerald v1.5.1" / "v1.6") count once
export function moreHacks(named: number): number {
  const hacks = new Set(packs.filter((p) => p.kind === "romhack").map((p) => p.names.en.replace(/\s+v\d[\d.]*$/, "")));
  return Math.max(0, hacks.size - named);
}

// The Games page's table: every pack on its own row, with what Lockstep does
// for it, read from the app itself so the table never claims more than ships.
// General support = the pack's wild Pokémon (encounters.json) on top of what
// every pack has (types, moves and stats of its generation, catch rates,
// evolutions). Auto-tracking = the packs src/lib/sync knows the memory of.
// Oak Challenge = a list of Mewlax's (oak.json); "approx" when it was read from
// a ROM hack guide's text.

// Read with fs rather than import.meta.glob: the files are large and only
// whether they exist (and the Oak lists' flag) matters. Astro builds from
// website/, so the app's packs are one folder up.
const gamesDir = path.resolve(process.cwd(), "..", "data", "games");
const encounterFiles = new Set(packs.map((p) => p.id).filter((id) => fs.existsSync(path.join(gamesDir, id, "encounters.json"))));
const oakEditions: Record<string, { approximate?: boolean }[]> = Object.fromEntries(
  packs
    .map((p) => p.id)
    .filter((id) => fs.existsSync(path.join(gamesDir, id, "oak.json")))
    .map((id) => [id, JSON.parse(fs.readFileSync(path.join(gamesDir, id, "oak.json"), "utf-8")).editions]),
);
const tracked = new Set(Object.values(PACKS_BY_ENGINE).flat());

export type SupportRow = {
  id: string;
  name: string;
  label: string;
  general: boolean;
  emulator: boolean;
  oak: "yes" | "approx" | null;
};
export type SupportGroup = { kind: GameGroup["kind"]; rows: SupportRow[] };

export function supportGroups(lang: string, genLabel: string): SupportGroup[] {
  const row = (pack: Pack, label: string): SupportRow => {
    const oak = oakEditions[pack.id];
    return {
      id: pack.id,
      name: pack.names[lang] ?? pack.names.en,
      label,
      general: encounterFiles.has(pack.id) && pack.generation >= 1 && pack.generation <= 9,
      emulator: tracked.has(pack.id),
      oak: !oak ? null : oak.some((e) => e.approximate) ? "approx" : "yes",
    };
  };
  const of = (kind: string) => packs.filter((p) => p.kind === kind);
  return [
    { kind: "official" as const, rows: of("official").map((p) => row(p, genLabel.replace("{n}", String(p.generation)))) },
    { kind: "romhack" as const, rows: of("romhack").map((p) => row(p, CONSOLE[p.generation] ?? "")) },
    { kind: "fangame" as const, rows: of("fangame").map((p) => row(p, "PC")) },
  ].filter((group) => group.rows.length > 0);
}
