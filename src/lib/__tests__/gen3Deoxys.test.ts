import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

// A Gen 3 Deoxys is the forme of the cartridge it is in, and the game data
// stores that forme's moves in Deoxys' own slot: FireRed the Attack Forme's,
// Emerald the Speed Forme's, Ruby/Sapphire the Normal Forme's.
// scripts/generate-learnsets.mjs (GEN3_DEOXYS) copies the forme rows onto 386.
const read = <T>(dir: string, vg: string): T =>
  JSON.parse(readFileSync(path.join(process.cwd(), "data", dir, `${vg}.json`), "utf-8")) as T;

type Moveset = Record<string, [number, string][]>;
type Compat = Record<string, { machine?: { ids: number[] }; tutor?: number[] }>;

const learnedBy = (table: Compat, id: number) =>
  Object.entries(table)
    .filter(([, e]) => e.machine?.ids.includes(id) || e.tutor?.includes(id))
    .map(([slug]) => slug);

describe("Gen 3 Deoxys movepool", () => {
  for (const [vg, forme, signature] of [
    ["firered-leafgreen", 10001, "superpower"],
    ["emerald", 10003, "extreme-speed"],
  ] as const) {
    it(`${vg}: Deoxys learns what its edition's forme learns`, () => {
      const moveset = read<Moveset>("movesets", vg);
      expect(moveset["386"]).toEqual(moveset[String(forme)]);
      expect(moveset["386"].map(([, slug]) => slug)).toContain(signature);
      const compat = read<Compat>("tm-compat", vg);
      expect(learnedBy(compat, 386)).toEqual(learnedBy(compat, forme));
      expect(compat["body-slam"].tutor).toContain(386);
    });
  }

  it("ruby-sapphire keeps the Normal Forme's moves", () => {
    const slugs = read<Moveset>("movesets", "ruby-sapphire")["386"].map(([, slug]) => slug);
    expect(slugs).toContain("cosmic-power");
    expect(slugs).not.toContain("superpower");
  });
});
