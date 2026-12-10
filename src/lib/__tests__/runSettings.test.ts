import { describe, it, expect } from "vitest";
import {
  RUN_SETTING_KEYS,
  serializePresetSettings,
  parseRunSettings,
  DEFAULT_RUN_SETTINGS,
  NEW_RUN_SETTINGS_JSON,
  showsGameKnowledge,
  withRunProperties,
} from "@/lib/runSettings";

describe("parseRunSettings", () => {
  it("returns all defaults for '{}' and for malformed JSON", () => {
    expect(parseRunSettings("{}")).toEqual(DEFAULT_RUN_SETTINGS);
    expect(parseRunSettings("not json")).toEqual(DEFAULT_RUN_SETTINGS);
    expect(parseRunSettings("null")).toEqual(DEFAULT_RUN_SETTINGS);
  });

  it("applies known boolean keys and ignores unknown ones", () => {
    const s = parseRunSettings('{"speciesClause": false, "somethingElse": true}');
    expect(s.speciesClause).toBe(false);
    expect(s.nicknames).toBe(true); // untouched default
    expect("somethingElse" in s).toBe(false);
  });

  it("carries the legacy evolutionOverrides toggle over to both new keys", () => {
    const s = parseRunSettings('{"evolutionOverrides": false}');
    expect(s.evolutionOverridesImpossible).toBe(false);
    expect(s.evolutionOverridesEasier).toBe(false);
  });

  it("reads and length-caps player names", () => {
    const s = parseRunSettings(
      '{"playerNames":{"PLAYER1":"Ash","PLAYER2":"01234567890123456789EXTRA"}}',
    );
    expect(s.playerNames.PLAYER1).toBe("Ash");
    expect(s.playerNames.PLAYER2).toHaveLength(20);
  });

  it("reads names for players 3 through 5 and leaves missing ones empty", () => {
    const s = parseRunSettings('{"playerNames":{"PLAYER1":"Ash","PLAYER3":"Misty","PLAYER5":"Brock"}}');
    expect(s.playerNames).toEqual({ PLAYER1: "Ash", PLAYER2: "", PLAYER3: "Misty", PLAYER4: "", PLAYER5: "Brock" });
  });

  it("falls back to empty player names when malformed", () => {
    const s = parseRunSettings('{"playerNames":{"PLAYER1": 42}}');
    expect(s.playerNames).toEqual({ PLAYER1: "", PLAYER2: "", PLAYER3: "", PLAYER4: "", PLAYER5: "" });
  });

  it("defaults customSpritesOnly to off and parses it like any other toggle", () => {
    expect(DEFAULT_RUN_SETTINGS.customSpritesOnly).toBe(false);
    expect(parseRunSettings('{"customSpritesOnly": true}').customSpritesOnly).toBe(true);
  });

  it("keeps the run-wide Species Clause unless a variant is switched on", () => {
    expect(DEFAULT_RUN_SETTINGS.speciesClausePerPlayer).toBe(false);
    expect(DEFAULT_RUN_SETTINGS.speciesClauseLinkedLocksAll).toBe(false);
    const s = parseRunSettings('{"speciesClausePerPlayer": true, "speciesClauseLinkedLocksAll": true}');
    const back = parseRunSettings(serializePresetSettings(s));
    expect([back.speciesClausePerPlayer, back.speciesClauseLinkedLocksAll]).toEqual([true, true]);
  });

  it("defaults the Infinite Fusion fusion rules to the game's own behaviour", () => {
    // Splitting and locking both families is what the game and a self-made
    // fusion do; a randomizer fusing everything is an opt-in per run.
    expect(DEFAULT_RUN_SETTINGS.wildFusionSplit).toBe(true);
    expect(DEFAULT_RUN_SETTINGS.fusionLocksBothFamilies).toBe(true);
    expect(DEFAULT_RUN_SETTINGS.randomizerFuseEverything).toBe(false);
    const s = parseRunSettings('{"randomizerFuseEverything": true}');
    expect(s.randomizerFuseEverything).toBe(true);
    expect(parseRunSettings(serializePresetSettings(s)).randomizerFuseEverything).toBe(true);
  });
});

describe("serializePresetSettings", () => {
  it("permanent blindflug forces blindflug on, whatever is stored", () => {
    const settings = parseRunSettings('{"blindflug": false, "blindflugPermanent": true}');
    expect(settings.blindflug).toBe(true);
    expect(settings.blindflugPermanent).toBe(true);
    // Switching the lock off again leaves the stored blindflug in charge.
    expect(parseRunSettings('{"blindflug": false, "blindflugPermanent": false}').blindflug).toBe(false);
    expect(parseRunSettings("{}").blindflugPermanent).toBe(false);
  });

  it("carries blindflug, because it is a house rule about the whole run", () => {
    // Blindflug is something both players agreed to, so a saved ruleset must bring it along.
    const settings = parseRunSettings('{"blindflug": true}');
    expect(settings.blindflug).toBe(true);
    expect(parseRunSettings(serializePresetSettings(settings)).blindflug).toBe(true);
    expect(parseRunSettings("{}").blindflug).toBe(false);
  });

  it("keeps every rule toggle", () => {
    const settings = parseRunSettings('{"speciesClause": false, "statics": false}');
    const json = JSON.parse(serializePresetSettings(settings)) as Record<string, boolean>;
    for (const key of RUN_SETTING_KEYS) expect(typeof json[key]).toBe("boolean");
    expect(json.speciesClause).toBe(false);
    expect(json.statics).toBe(false);
    expect(json.nicknames).toBe(true);
  });

  it("carries the team's distance to the cap, and reads a bad one as the default", () => {
    const settings = parseRunSettings('{"capTeamOffset": 0}');
    expect(settings.capTeamOffset).toBe(0);
    expect(parseRunSettings(serializePresetSettings(settings)).capTeamOffset).toBe(0);
    for (const bad of ['{"capTeamOffset": -1}', '{"capTeamOffset": 99}', '{"capTeamOffset": "3"}', '{"capTeamOffset": 1.5}', "{}"]) {
      expect(parseRunSettings(bad).capTeamOffset).toBe(2);
    }
  });

  it("never carries player names into a preset", () => {
    // The one part of a run's settings that is about *that* run: a preset
    // holding it would rename the players of every run it is applied to.
    const settings = parseRunSettings('{"playerNames":{"PLAYER1":"Ash","PLAYER2":"Gary"}}');
    const json = serializePresetSettings(settings);
    expect(json).not.toContain("playerNames");
    expect(json).not.toContain("Ash");
  });

  it("round-trips back through parseRunSettings with default names", () => {
    const settings = parseRunSettings(
      '{"shinyClause": false, "playerNames":{"PLAYER1":"Ash","PLAYER2":"Gary"}}',
    );
    const back = parseRunSettings(serializePresetSettings(settings));
    expect(back.shinyClause).toBe(false);
    expect(back.playerNames).toEqual({ PLAYER1: "", PLAYER2: "", PLAYER3: "", PLAYER4: "", PLAYER5: "" });
  });
});

describe("NEW_RUN_SETTINGS_JSON", () => {
  it("starts a run with nothing to inherit with the randomizer adjustments off", () => {
    expect(parseRunSettings(NEW_RUN_SETTINGS_JSON)).toEqual({
      ...DEFAULT_RUN_SETTINGS,
      evolutionOverridesImpossible: false,
      evolutionOverridesEasier: false,
      evolutionOverridesTimeBased: false,
    });
  });

  it("has the gym-only caps on unless a run switched them off", () => {
    expect(parseRunSettings("{}").capsGymsOnly).toBe(true);
    expect(parseRunSettings('{"capsGymsOnly": false}').capsGymsOnly).toBe(false);
  });

  it("leaves existing runs without the keys on the old defaults", () => {
    const old = parseRunSettings("{}");
    expect(old.evolutionOverridesImpossible).toBe(true);
    expect(old.evolutionOverridesEasier).toBe(true);
    expect(old.evolutionOverridesTimeBased).toBe(true);
  });
});

describe("randomized (does the run play a randomized copy?)", () => {
  it("is unknown for every run that never answered, and only a real boolean counts", () => {
    expect(parseRunSettings("{}").randomized).toBeNull();
    expect(parseRunSettings('{"randomized": "yes"}').randomized).toBeNull();
    expect(parseRunSettings('{"randomized": true}').randomized).toBe(true);
    expect(parseRunSettings('{"randomized": false}').randomized).toBe(false);
  });

  it("is not a toggle and never travels in a preset", () => {
    expect(RUN_SETTING_KEYS).not.toContain("randomized");
    const json = JSON.parse(serializePresetSettings({ ...DEFAULT_RUN_SETTINGS, randomized: true }));
    expect(json).not.toHaveProperty("randomized");
  });

  it("shows the game data's encounters and teams only to an unrandomized run", () => {
    expect(showsGameKnowledge({ randomized: false })).toBe(true);
    expect(showsGameKnowledge({ randomized: true })).toBe(false);
    expect(showsGameKnowledge({ randomized: null })).toBe(false);
  });

  it("lets a new run answer for itself instead of inheriting the answer", () => {
    const inherited = JSON.stringify({ blindflug: true, randomized: true });
    expect(parseRunSettings(withRunProperties(inherited, false))).toMatchObject({ blindflug: true, randomized: false });
    expect(parseRunSettings(withRunProperties(inherited, null)).randomized).toBeNull();
    expect(parseRunSettings(withRunProperties("not json", true)).randomized).toBe(true);
  });
});
