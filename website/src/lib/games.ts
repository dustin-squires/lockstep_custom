// Every game the app ships, read from the app's own packs (data/games/*/game.json)
// at build time, so the landing page never lists fewer games than the app has.
// Main series grouped by generation, ROM hacks by the console they run on, fan
// games apart; each game under its name in the page's language.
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
