import { describe, expect, it } from "vitest";
import { calcUrl, showdownSet, showdownSpecies, showdownTeam, type ShowdownMon } from "@/lib/showdownExport";

const spread = (n: number) => ({ hp: n, atk: n, def: n, spa: n, spd: n, spe: n });

const garchomp: ShowdownMon = {
  species: "Garchomp",
  nickname: "Jaws",
  level: 48,
  item: "Choice Scarf",
  ability: "Sand Veil",
  nature: "Jolly",
  moves: ["Earthquake", "Dragon Claw", "Crunch", "Fire Fang"],
  ivs: { ...spread(31), spa: 0 },
  evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
};

describe("showdownSet", () => {
  it("writes a full Gen 4 set the way Showdown exports one", () => {
    expect(showdownSet(garchomp, 4)).toBe(
      [
        "Jaws (Garchomp) @ Choice Scarf",
        "Ability: Sand Veil",
        "Level: 48",
        "EVs: 4 HP / 252 Atk / 252 Spe",
        "Jolly Nature",
        "IVs: 0 SpA",
        "- Earthquake",
        "- Dragon Claw",
        "- Crunch",
        "- Fire Fang",
      ].join("\n"),
    );
  });

  it("leaves out what is missing, and the nickname when it is the species", () => {
    const bare: ShowdownMon = { ...garchomp, nickname: "Garchomp", item: null, ability: null, nature: null, moves: [], ivs: null, evs: null, level: 100 };
    expect(showdownSet(bare, 4)).toBe("Garchomp");
  });

  it("drops natures, abilities and EVs before Gen 3 and items in Gen 1", () => {
    const gen2 = showdownSet({ ...garchomp, species: "Tyranitar", nickname: null, ivs: { ...spread(15), atk: 13 } }, 2);
    expect(gen2).toBe("Tyranitar @ Choice Scarf\nLevel: 48\nIVs: 27 Atk\n- Earthquake\n- Dragon Claw\n- Crunch\n- Fire Fang");
    expect(showdownSet({ ...garchomp, nickname: null, moves: [], ivs: null }, 1)).toBe("Garchomp\nLevel: 48");
  });

  it("joins a team with blank lines", () => {
    const team = showdownTeam([{ ...garchomp, moves: [], ivs: null, evs: null }, { ...garchomp, nickname: null, moves: [], ivs: null, evs: null }], 4);
    expect(team.split("\n\n")).toHaveLength(2);
    expect(team.endsWith("\n")).toBe(true);
  });
});

describe("showdownSpecies", () => {
  const formes = { "10001": "Deoxys-Attack" };
  it("spells formes and the Nidoran pair Showdown's way", () => {
    expect(showdownSpecies({ id: 10001, names: { en: "Deoxys" }, baseId: 386 }, formes)).toBe("Deoxys-Attack");
    expect(showdownSpecies({ id: 29, names: { en: "Nidoran♀" } }, formes)).toBe("Nidoran-F");
    expect(showdownSpecies({ id: 32, names: { en: "Nidoran♂" } }, formes)).toBe("Nidoran-M");
    expect(showdownSpecies({ id: 83, names: { en: "Farfetch’d" } }, formes)).toBe("Farfetch’d");
  });
});

describe("calcUrl", () => {
  it("opens the calc in the game's generation", () => {
    expect(calcUrl(3)).toBe("https://calc.pokemonshowdown.com/?gen=3");
    expect(calcUrl(12)).toBe("https://calc.pokemonshowdown.com/?gen=9");
  });
});
