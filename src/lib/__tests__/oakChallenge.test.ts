import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  oakChoiceSettled,
  oakClosedSpecies,
  oakEditionOf,
  oakEditionProgress,
  oakGroupProgress,
  oakSectionProgress,
  oakSpeciesIds,
  ownedFromCatches,
  localizeOakTitles,
  type OakGroup,
  type OakPlan,
  type OakTitles,
} from "@/lib/oakChallenge";
import { parseOakEdition, parseRunSettings, withRunProperties } from "@/lib/runSettings";

const GAMES = path.join(process.cwd(), "data", "games");
const packs = fs.readdirSync(GAMES).filter((id) => fs.existsSync(path.join(GAMES, id, "oak.json")));
const plan = (id: string) => JSON.parse(fs.readFileSync(path.join(GAMES, id, "oak.json"), "utf8")) as OakPlan;
const pokemonIds = new Set(
  (JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "pokemon.json"), "utf8")) as { id: number }[]).map((p) => p.id),
);
const none = new Set<number>();

// Required count per section with nothing owned, added up as the sheets do
function cumulative(id: string, key: string): number[] {
  const edition = plan(id).editions.find((e) => e.key === key)!;
  let sum = 0;
  return edition.sections.map((s) => (sum += oakSectionProgress(s, none).required.total));
}

describe("Oak Challenge lists (data/games/*/oak.json)", () => {
  it("exist for the games Mewlax has guides for; a ROM hack's list is marked approximate", () => {
    expect(packs.length).toBe(30);
    for (const id of packs) {
      const game = JSON.parse(fs.readFileSync(path.join(GAMES, id, "game.json"), "utf8")) as { kind?: string };
      const official = (game.kind ?? "official") === "official";
      for (const edition of plan(id).editions) expect(Boolean(edition.approximate), id).toBe(!official);
    }
    expect(packs.filter((id) => plan(id).editions[0].approximate).sort()).toEqual([
      "emerald-kaizo",
      "inclement-emerald",
      "radical-red",
    ]);
  });

  it.each(packs)("%s: every species exists, every choice is split into its options", (id) => {
    const p = plan(id);
    expect(p.credit).toBe("https://www.reddit.com/r/ProfessorOak/comments/bj6yeh/professor_oak_challenge_guides/");
    expect(new Set(p.editions.map((e) => e.key)).size).toBe(p.editions.length);
    for (const edition of p.editions) {
      expect(edition.key).toMatch(/^[a-z0-9-]+$/);
      expect(edition.guide).toMatch(/^https:\/\/docs\.google\.com\/document\/d\//);
      expect(edition.sections.length).toBeGreaterThan(0);
      for (const section of edition.sections) {
        for (const group of section.groups) {
          expect(group.species.length).toBeGreaterThan(0);
          for (const e of group.species) {
            expect(pokemonIds.has(e.id), `${edition.key}: ${e.id}`).toBe(true);
            expect(e.how.length).toBeGreaterThan(0);
          }
          if (group.kind === "choice") {
            const flat = group.options!.flat().sort((a, b) => a - b);
            expect(flat).toEqual(group.species.map((e) => e.id).sort((a, b) => a - b));
            expect(group.pick).toBeGreaterThanOrEqual(1);
            expect(group.pick).toBeLessThanOrEqual(group.options!.length);
          }
        }
      }
    }
  });

  it("have every section title in every other language (data/oak-titles.json)", () => {
    const titles = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "oak-titles.json"), "utf8")) as OakTitles;
    for (const id of packs) {
      for (const edition of plan(id).editions) {
        for (const section of edition.sections) {
          for (const lang of ["de", "fr", "es", "it"]) expect(titles[section.title]?.[lang], `${section.title} (${lang})`).toBeTruthy();
        }
      }
    }
    const red = localizeOakTitles(plan("red-blue").editions[0], titles, "de");
    expect(red.sections[0].title).toBe(titles[plan("red-blue").editions[0].sections[0].title].de);
    expect(localizeOakTitles(plan("red-blue").editions[0], titles, "en").sections[0].title).toBe(plan("red-blue").editions[0].sections[0].title);
  });

  it("count what the sheets' own totals say", () => {
    // "End of Part N - Total X Pokemon Caught" in Mewlax's sheets
    expect(cumulative("red-blue", "red")).toEqual([21, 47, 105, 121, 122, 123, 124]);
    expect(cumulative("crystal", "crystal").at(-1)).toBe(207);
    // FireRed: the sheet's final line says 170 but leaves out the remaining
    // Eevee (2) and Tyrogue (1) evolutions its own post-game lists
    expect(cumulative("firered", "firered")).toEqual([19, 51, 103, 117, 119, 121, 173]);
    expect(cumulative("platinum", "platinum").slice(0, 4)).toEqual([36, 76, 90, 139]);
    // ROM hacks, read from the guides' text: the guides' "Caught" lines are
    // 212 240 260 293 306 322 344 349 359 386 (Emerald Kaizo) and, from part
    // 5 on, 894 895 916 936 949 990 (Radical Red)
    expect(cumulative("emerald-kaizo", "emerald-kaizo")).toEqual([212, 240, 260, 293, 308, 324, 344, 349, 359, 386]);
    expect(cumulative("radical-red", "radical-red").slice(4)).toEqual([894, 895, 916, 936, 949, 989]);
  });
});

describe("progress", () => {
  const starter: OakGroup = {
    kind: "choice",
    label: "Pick One Starter",
    species: [1, 2, 3, 4, 5, 6].map((id) => ({ id, how: "x" })),
    options: [
      [1, 2, 3],
      [4, 5, 6],
    ],
    pick: 1,
  };

  it("counts a choice as its picked option", () => {
    expect(oakGroupProgress(starter, none)).toEqual({ have: 0, total: 3 });
    expect(oakGroupProgress(starter, new Set([4, 5]))).toEqual({ have: 2, total: 3 });
    expect(oakGroupProgress(starter, new Set([1, 2, 3, 4]))).toEqual({ have: 3, total: 3 });
    expect(oakChoiceSettled(starter, new Set([4, 5, 6]))).toBe(true);
    expect(oakChoiceSettled(starter, new Set([4, 5]))).toBe(false);
  });

  it("rules out the other options once a choice is made", () => {
    expect([...oakClosedSpecies(starter, none)]).toEqual([]);
    expect([...oakClosedSpecies(starter, new Set([4]))].sort()).toEqual([1, 2, 3]);
    const remaining: OakGroup = { ...starter, label: "Remaining", need: 2 };
    expect([...oakClosedSpecies(remaining, new Set([4]))]).toEqual([]);
    expect([...oakClosedSpecies({ kind: "all", species: starter.species }, new Set([4]))]).toEqual([]);
  });

  it("puts a 'Remaining' group's first owned option down to the earlier pick", () => {
    const remaining: OakGroup = {
      kind: "choice",
      label: "Remaining Moon Stone Evolution",
      species: [31, 34].map((id) => ({ id, how: "x" })),
      options: [[31], [34]],
      pick: 1,
      need: 2,
    };
    expect(oakGroupProgress(remaining, new Set([34]))).toEqual({ have: 0, total: 1 });
    expect(oakGroupProgress(remaining, new Set([31, 34]))).toEqual({ have: 1, total: 1 });
  });

  it("keeps optional groups out of the required count", () => {
    const section = {
      title: "x",
      groups: [
        { kind: "all" as const, species: [{ id: 1, how: "x" }] },
        { kind: "optional" as const, label: "Optional", species: [{ id: 2, how: "x" }] },
      ],
    };
    expect(oakSectionProgress(section, new Set([1, 2]))).toEqual({
      required: { have: 1, total: 1 },
      optional: { have: 1, total: 1 },
    });
    expect(oakSectionProgress({ ...section, bonus: true }, none).required.total).toBe(0);
  });

  it("reads a whole edition and its species", () => {
    const edition = oakEditionOf(plan("firered"), "leafgreen")!;
    expect(edition.name).toBe("LeafGreen");
    expect(oakEditionOf(plan("firered"), "nonsense")!.key).toBe("firered");
    expect(oakEditionOf(plan("firered"), null)).toBeNull();
    expect(oakSpeciesIds(edition).has(1)).toBe(true);
    expect(oakEditionProgress(edition, none).have).toBe(0);
  });

  it("owns every form a catch passed through", () => {
    const from = new Map([
      [5, 4],
      [6, 5],
    ]);
    const path = (a: number, b: number) => {
      const out: number[] = [];
      for (let id = from.get(b); id !== undefined && id !== a; id = from.get(id)) out.push(id);
      return out;
    };
    expect([...ownedFromCatches([{ pokemonId: 4, currentPokemonId: 6 }], path)].sort()).toEqual([4, 5, 6]);
    expect([...ownedFromCatches([{ pokemonId: 4, currentPokemonId: null }], path)]).toEqual([4]);
  });
});

describe("the run's edition setting", () => {
  it("is parsed strictly and never inherited by a new run", () => {
    expect(parseOakEdition("black-2")).toBe("black-2");
    expect(parseOakEdition("Black 2")).toBeNull();
    expect(parseOakEdition(3)).toBeNull();
    expect(parseRunSettings("{}").oakEdition).toBeNull();
    const inherited = JSON.stringify({ blindflug: true, oakEdition: "red" });
    expect(parseRunSettings(withRunProperties(inherited, false)).oakEdition).toBeNull();
    expect(parseRunSettings(withRunProperties(inherited, false, "blue")).oakEdition).toBe("blue");
  });
});
