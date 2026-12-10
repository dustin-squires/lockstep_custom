import { describe, it, expect } from "vitest";
import { parseBackup, BACKUP_FORMAT, BACKUP_VERSION } from "@/lib/backupParse";
import { BACKUP_LIMITS, RULES_MAX, RUN_NAME_MAX } from "@/lib/textLimits";

const envelope = (runs: unknown[], version = BACKUP_VERSION) =>
  JSON.stringify({ format: BACKUP_FORMAT, version, exportedAt: "2026-01-01T00:00:00.000Z", runs });

describe("parseBackup v3 fields", () => {
  it("defaults deathLevelCapId/diedAt/fusedInto to null for an old (v2) file", () => {
    const json = envelope(
      [
        {
          name: "Old Run",
          mode: "SOULLINK",
          gameId: "firered",
          rulesMarkdown: "",
          settingsJson: "{}",
          createdAt: "2026-01-01T00:00:00.000Z",
          soulLinks: [{ routeId: 3, status: "DEAD", teamPosition: null }],
          encounters: [
            {
              routeId: 3, player: "PLAYER1", pokemonId: 1, currentPokemonId: 1,
              familyId: 1, status: "CAUGHT", isStatic: false, shiny: false,
            },
          ],
        },
      ],
      2,
    );
    const parsed = parseBackup(json)!;
    expect(parsed.version).toBe(2);
    expect(parsed.runs[0].soulLinks[0].deathLevelCapId).toBeNull();
    expect(parsed.runs[0].soulLinks[0].diedAt).toBeNull();
    expect(parsed.runs[0].encounters[0].fusedInto).toBeNull();
  });

  it("reads deathLevelCapId/diedAt/fusedInto when present", () => {
    const json = envelope([
      {
        name: "Fusion Run",
        mode: "SOULLINK",
        gameId: "infinite-fusion-classic",
        rulesMarkdown: "",
        settingsJson: "{}",
        createdAt: "2026-01-01T00:00:00.000Z",
        soulLinks: [
          {
            routeId: 3, status: "DEAD", teamPosition: null,
            deathLevelCapId: 5, diedAt: "2026-02-01T00:00:00.000Z",
          },
        ],
        encounters: [
          {
            routeId: 3, player: "PLAYER1", pokemonId: 1, currentPokemonId: 1,
            familyId: 1, status: "CAUGHT", isStatic: false, shiny: false,
            fusedInto: { routeId: 6, player: "PLAYER1" },
          },
        ],
      },
    ]);
    const parsed = parseBackup(json)!;
    expect(parsed.runs[0].soulLinks[0].deathLevelCapId).toBe(5);
    expect(parsed.runs[0].soulLinks[0].diedAt).toBe("2026-02-01T00:00:00.000Z");
    // No deathCapIsNext in the file: the old meaning (last fight won).
    expect(parsed.runs[0].soulLinks[0].deathCapIsNext).toBe(false);
    expect(parsed.runs[0].encounters[0].fusedInto).toEqual({ routeId: 6, player: "PLAYER1" });
  });

  it("rejects a malformed fusedInto instead of throwing", () => {
    const json = envelope([
      {
        name: "Run",
        mode: "SOULLINK",
        gameId: "firered",
        rulesMarkdown: "",
        settingsJson: "{}",
        createdAt: "2026-01-01T00:00:00.000Z",
        soulLinks: [],
        encounters: [
          {
            routeId: 3, player: "PLAYER1", pokemonId: 1, currentPokemonId: 1,
            familyId: 1, status: "CAUGHT", isStatic: false, shiny: false,
            fusedInto: { routeId: "not-a-number", player: "PLAYER1" },
          },
        ],
      },
    ]);
    const parsed = parseBackup(json)!;
    expect(parsed.runs[0].encounters[0].fusedInto).toBeNull();
  });
});

describe("parseBackup v4 fields", () => {
  it("restores a run's player count and defaults an older or broken one to two", () => {
    const counts = parseBackup(
      envelope([
        { name: "Four", playerCount: 4, soulLinks: [], encounters: [] },
        { name: "Five", playerCount: 5, soulLinks: [], encounters: [] },
        { name: "Old", soulLinks: [], encounters: [] },
        { name: "Broken", playerCount: 9, soulLinks: [], encounters: [] },
      ]),
    )!.runs.map((r) => r.playerCount);
    expect(counts).toEqual([4, 5, 2, 2]);
  });

  it("keeps encounters of players 3, 4 and 5", () => {
    const parsed = parseBackup(
      envelope([
        {
          name: "Five",
          playerCount: 5,
          soulLinks: [],
          encounters: [
            { routeId: 3, player: "PLAYER3", pokemonId: 1, status: "CAUGHT" },
            { routeId: 3, player: "PLAYER4", pokemonId: 4, status: "CAUGHT" },
            { routeId: 3, player: "PLAYER5", pokemonId: 5, status: "CAUGHT" },
          ],
        },
      ]),
    )!;
    expect(parsed.runs[0].encounters.map((e) => e.player)).toEqual(["PLAYER3", "PLAYER4", "PLAYER5"]);
  });

  const run = (soulLinks: unknown[]) => ({
    name: "Run",
    mode: "SOULLINK",
    gameId: "infinite-fusion-classic",
    rulesMarkdown: "",
    settingsJson: "{}",
    createdAt: "2026-01-01T00:00:00.000Z",
    soulLinks,
    encounters: [],
  });

  it("reads a link's bond by the route it is bound to", () => {
    const parsed = parseBackup(
      envelope([run([{ routeId: 5, status: "ALIVE" }, { routeId: -1, status: "ALIVE", boundToRouteId: 5 }])]),
    )!;
    expect(parsed.runs[0].soulLinks.map((sl) => sl.boundToRouteId)).toEqual([null, 5]);
  });

  it("leaves every link unbound in an older (v3) file or a malformed one", () => {
    const parsed = parseBackup(
      envelope([run([{ routeId: 5, status: "ALIVE" }, { routeId: -1, status: "ALIVE", boundToRouteId: "5" }])], 3),
    )!;
    expect(parsed.runs[0].soulLinks.map((sl) => sl.boundToRouteId)).toEqual([null, null]);
  });
});

describe("gamePacks (v5)", () => {
  it("keeps the custom game packs the runs play and drops anything else", () => {
    const pack = { format: "lockstep-game-pack", version: 1, game: { id: "custom-hack" } };
    const parsed = parseBackup(JSON.stringify({ ...JSON.parse(envelope([])), gamePacks: { "custom-hack": pack, firered: pack, "custom-bad": 3 } }));
    expect(Object.keys(parsed?.gamePacks ?? {})).toEqual(["custom-hack"]);
  });

  it("leaves the field out when a backup has none", () => {
    expect(parseBackup(envelope([]))?.gamePacks).toBeUndefined();
  });
});

describe("rulePresets (v6)", () => {
  const withPresets = (rulePresets: unknown) =>
    parseBackup(JSON.stringify({ ...JSON.parse(envelope([])), rulePresets }));

  it("keeps valid presets, trims names and drops broken or duplicate ones", () => {
    const parsed = withPresets([
      { name: "  Hardcore ", settingsJson: '{"speciesClause":true}', rulesMarkdown: "# Rules" },
      { name: "Hardcore", settingsJson: "{}", rulesMarkdown: "second copy" },
      { name: "", settingsJson: "{}" },
      { settingsJson: "{}" },
      "nonsense",
      { name: "Casual" },
    ]);
    expect(parsed?.rulePresets).toEqual([
      { name: "Hardcore", settingsJson: '{"speciesClause":true}', rulesMarkdown: "# Rules" },
      { name: "Casual", settingsJson: "{}", rulesMarkdown: "" },
    ]);
  });

  it("leaves the field out for older files and empty lists", () => {
    expect(parseBackup(envelope([]))?.rulePresets).toBeUndefined();
    expect(withPresets([])?.rulePresets).toBeUndefined();
  });

  it("is version 12", () => {
    expect(BACKUP_VERSION).toBe(12);
  });
});

describe("overlay numbers (v9)", () => {
  const run = (extra: Record<string, unknown>) =>
    envelope([
      {
        name: "Overlay Run",
        mode: "CLASSIC",
        gameId: "firered",
        rulesMarkdown: "",
        settingsJson: "{}",
        createdAt: "2026-01-01T00:00:00.000Z",
        soulLinks: [],
        encounters: [],
        levelCapProgress: [],
        ...extra,
      },
    ]);

  it("keeps the overlay settings and defaults them for older files", () => {
    expect(parseBackup(run({ overlayJson: '{"attempt":2,"best":3}' }))?.runs[0].overlayJson).toBe('{"attempt":2,"best":3}');
    expect(parseBackup(run({}))?.runs[0].overlayJson).toBe("{}");
  });
});

describe("level cap progress (v7 statistics)", () => {
  const run = (levelCapProgress: unknown[]) =>
    envelope([
      {
        name: "Stats Run",
        mode: "CLASSIC",
        gameId: "firered",
        rulesMarkdown: "",
        settingsJson: "{}",
        createdAt: "2026-01-01T00:00:00.000Z",
        soulLinks: [],
        encounters: [],
        levelCapProgress,
      },
    ]);

  it("reads when a fight was won and the team that won it", () => {
    const team = JSON.stringify([{ player: "PLAYER1", routeId: 3, pokemonId: 4, bodyPokemonId: null, nickname: null }]);
    const parsed = parseBackup(
      run([{ levelCapId: 1, defeated: true, updatedAt: "2026-02-01T00:00:00.000Z", defeatedAt: "2026-01-15T00:00:00.000Z", teamJson: team }]),
    )!;
    expect(parsed.runs[0].levelCapProgress[0]).toMatchObject({ defeatedAt: "2026-01-15T00:00:00.000Z", teamJson: team });
  });

  it("leaves both null in an older file", () => {
    const parsed = parseBackup(run([{ levelCapId: 1, defeated: true, updatedAt: "2026-02-01T00:00:00.000Z" }]))!;
    expect(parsed.runs[0].levelCapProgress[0]).toMatchObject({ defeatedAt: null, teamJson: null });
  });
});

describe("trainer checks (v8)", () => {
  const run = (extra: Record<string, unknown>) =>
    envelope([{ name: "Ticks", mode: "CLASSIC", gameId: "heartgold", rulesMarkdown: "", soulLinks: [], encounters: [], ...extra }]);

  it("reads the ticked trainers", () => {
    const parsed = parseBackup(run({ trainerChecks: [{ routeId: 7, trainerKey: "0a1b2c3d", checkedAt: "2026-11-29T10:00:00.000Z" }] }));
    expect(parsed?.runs[0].trainerChecks).toEqual([{ routeId: 7, trainerKey: "0a1b2c3d", checkedAt: "2026-11-29T10:00:00.000Z" }]);
  });

  it("defaults to none for older files and drops malformed keys", () => {
    expect(parseBackup(run({}))?.runs[0].trainerChecks).toEqual([]);
    expect(parseBackup(run({ trainerChecks: [{ routeId: 7, trainerKey: "not a key" }] }))?.runs[0].trainerChecks).toEqual([]);
  });
});

describe("Oak Challenge ticks (v10)", () => {
  const run = (extra: Record<string, unknown>) =>
    envelope([{ name: "Oak", mode: "SOULLINK", gameId: "firered", rulesMarkdown: "", soulLinks: [], encounters: [], ...extra }]);

  it("reads each player's ticks", () => {
    const parsed = parseBackup(run({ oakChecks: [{ player: "PLAYER2", pokemonId: 25, checkedAt: "2026-12-03T10:00:00.000Z" }] }));
    expect(parsed?.runs[0].oakChecks).toEqual([{ player: "PLAYER2", pokemonId: 25, checkedAt: "2026-12-03T10:00:00.000Z" }]);
  });

  it("defaults to none for older files and drops malformed rows", () => {
    expect(parseBackup(run({}))?.runs[0].oakChecks).toEqual([]);
    expect(
      parseBackup(run({ oakChecks: [{ player: "PLAYER9", pokemonId: 25 }, { player: "PLAYER1", pokemonId: -1 }, { player: "PLAYER1", pokemonId: 1.5 }] }))
        ?.runs[0].oakChecks,
    ).toEqual([]);
  });
});

describe("battle sets (v11)", () => {
  const enc = (extra: Record<string, unknown>) => ({ routeId: 3, player: "PLAYER1", pokemonId: 25, familyId: 25, ...extra });
  const run = (e: Record<string, unknown>) =>
    envelope([{ name: "Sets", mode: "CLASSIC", gameId: "platinum", rulesMarkdown: "", soulLinks: [], encounters: [enc(e)] }]);

  it("keeps a stored battle set as its text", () => {
    const text = JSON.stringify({ level: 30, moves: ["thunderbolt"], source: "manual" });
    expect(parseBackup(run({ battleJson: text }))?.runs[0].encounters[0].battleJson).toBe(text);
  });

  it("defaults to none for older files and drops what is not a JSON object", () => {
    expect(parseBackup(run({}))?.runs[0].encounters[0].battleJson).toBeNull();
    expect(parseBackup(run({ battleJson: "[1,2]" }))?.runs[0].encounters[0].battleJson).toBeNull();
    expect(parseBackup(run({ battleJson: "{" }))?.runs[0].encounters[0].battleJson).toBeNull();
    expect(parseBackup(run({ battleJson: { level: 3 } }))?.runs[0].encounters[0].battleJson).toBeNull();
    expect(parseBackup(run({ battleJson: `{"x":"${"a".repeat(3000)}"}` }))?.runs[0].encounters[0].battleJson).toBeNull();
  });
});

describe("parseBackup limits", () => {
  it("takes no game id that is not a pack folder name", () => {
    expect(parseBackup(envelope([{ gameId: "../../etc" }]))?.runs[0].gameId).toBe("firered");
    expect(parseBackup(envelope([{ gameId: "custom-my-hack" }]))?.runs[0].gameId).toBe("custom-my-hack");
  });

  it("caps texts and lists like the app's own actions", () => {
    const parsed = parseBackup(
      envelope([
        {
          name: "N".repeat(500),
          rulesMarkdown: "R".repeat(RULES_MAX + 10),
          encounters: [{ routeId: 1, player: "PLAYER1", pokemonId: 1, nickname: "VeryLongNickname" }],
          routeEntries: Array.from({ length: BACKUP_LIMITS.routeEntries + 5 }, (_, i) => ({ routeId: i })),
        },
      ]),
    );
    const run = parsed!.runs[0];
    expect(run.name).toHaveLength(RUN_NAME_MAX);
    expect(run.rulesMarkdown).toHaveLength(RULES_MAX);
    expect(run.encounters[0].nickname).toBe("VeryLongNi");
    expect(run.routeEntries).toHaveLength(BACKUP_LIMITS.routeEntries);
  });

  it("imports at most BACKUP_LIMITS.runs runs from one file", () => {
    expect(parseBackup(envelope(Array.from({ length: BACKUP_LIMITS.runs + 3 }, () => ({}))))?.runs).toHaveLength(BACKUP_LIMITS.runs);
  });
});
