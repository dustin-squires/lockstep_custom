import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

// data/cover-sources.json drives scripts/download-covers.mjs (and the public
// instance's hotlinks). Every official game has a cover; a ROM hack or fan game
// only where a source exists (else GameCover draws its tile). Only the two
// sources THIRD_PARTY_NOTICES.md names may appear.
const root = process.cwd();
type SteamGrid = { game: number; grid: number; by: string };
const { covers, steamgriddb, steamgriddbPublic } = JSON.parse(readFileSync(path.join(root, "data", "cover-sources.json"), "utf-8")) as {
  covers: Record<string, string | string[] | { url: string; half?: string; halves?: boolean }>;
  steamgriddb: Record<string, SteamGrid | SteamGrid[]>;
  steamgriddbPublic: Record<string, SteamGrid | SteamGrid[]>;
};
const urlsOf = (src: (typeof covers)[string]): string[] => (typeof src === "string" ? [src] : Array.isArray(src) ? src : [src.url]);
const packs = readdirSync(path.join(root, "data", "games"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => JSON.parse(readFileSync(path.join(root, "data", "games", entry.name, "game.json"), "utf-8")) as { id: string; kind?: string; names: { en: string } });

describe("cover sources", () => {
  it("name only existing packs", () => {
    const ids = new Set(packs.map((p) => p.id));
    expect(Object.keys(covers).filter((id) => !ids.has(id))).toEqual([]);
  });

  it("cover every official game", () => {
    const official = packs.filter((p) => (p.kind ?? "official") === "official").map((p) => p.id);
    expect(official.filter((id) => !covers[id])).toEqual([]);
  });

  it("come from libretro-thumbnails or Wikipedia only", () => {
    for (const [id, src] of Object.entries(covers)) {
      for (const url of urlsOf(src)) {
        expect(url, id).toMatch(
          /^https:\/\/(raw\.githubusercontent\.com\/libretro-thumbnails\/|upload\.wikimedia\.org\/wikipedia\/en\/)/,
        );
      }
    }
  });

  it("are one picture, two (a pack of two games), or a half of one", () => {
    for (const [id, src] of Object.entries(covers)) {
      const ok =
        typeof src === "string" ||
        (Array.isArray(src) && src.length === 2) ||
        (!Array.isArray(src) && typeof src.url === "string" && (src.halves === true || src.half === "left" || src.half === "right"));
      expect(ok, id).toBe(true);
    }
  });

  // A combined cover belongs to a pack of two games ("Red / Blue"), never to
  // one game (Gold kept the Gold/Silver picture after Silver got its own pack)
  it("combine two covers only for a pack of two games", () => {
    const names = new Map(packs.map((p) => [p.id, p.names.en]));
    for (const [id, src] of Object.entries(covers)) {
      const combined = Array.isArray(src) || (typeof src !== "string" && src.halves === true);
      expect(combined, `${id} (${names.get(id)})`).toBe(names.get(id)!.includes(" / "));
    }
  });

  // ROM hacks and fan games: a chosen SteamGridDB grid, fetched only with the user's own key
  it("name SteamGridDB grids only for existing ROM hacks and fan games", () => {
    const kinds = new Map(packs.map((p) => [p.id, p.kind ?? "official"]));
    for (const [id, src] of Object.entries(steamgriddb)) {
      expect(["romhack", "fangame"], id).toContain(kinds.get(id));
      const entries = Array.isArray(src) ? src : [src];
      expect(entries.length, id).toBeLessThanOrEqual(2);
      for (const entry of entries) {
        expect(Number.isInteger(entry.game) && Number.isInteger(entry.grid), id).toBe(true);
        expect(entry.by, id).toMatch(/\S/);
      }
    }
  });

  // Public instance only: games whose box art is a Wikipedia image, which it does not link
  it("give SteamGridDB picks on the public instance only to games with a Wikipedia cover", () => {
    for (const [id, src] of Object.entries(steamgriddbPublic)) {
      const box = covers[id];
      expect(box, id).toBeDefined();
      expect(urlsOf(box).every((url) => url.startsWith("https://upload.wikimedia.org/")), id).toBe(true);
      for (const entry of Array.isArray(src) ? src : [src]) expect(Number.isInteger(entry.grid), id).toBe(true);
    }
  });
});
