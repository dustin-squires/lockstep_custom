import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseBackup } from "@/lib/backupParse";

// The public instance's demo copies one of these files (src/lib/demo.ts) for every visitor.
describe.each(["firered", "radical-red", "infinite-fusion-classic"])("demo run %s", (game) => {
  const raw = readFileSync(path.join(process.cwd(), "data", "demo", `demo-${game}.json`), "utf8");
  const backup = parseBackup(raw);

  it("plays its own game", () => {
    expect(backup!.runs[0].gameId).toBe(game);
  });

  it("is a backup holding exactly one run", () => {
    expect(backup).not.toBeNull();
    expect(backup!.runs).toHaveLength(1);
  });

  it("shows game knowledge, has something to look at and no overlay numbers", () => {
    const run = backup!.runs[0];
    expect(JSON.parse(run.settingsJson).randomized).toBe(false);
    expect(run.encounters.length).toBeGreaterThan(10);
    expect(run.levelCapProgress.length).toBeGreaterThan(0);
    expect(run.overlayJson).toBe("{}");
  });
});
