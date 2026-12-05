import { describe, it, expect } from "vitest";
import { primaryTypesOf, teamTypeClashes, typesTakenByTeam, type TypedCard } from "@/lib/primaryTypeRule";

const card = (id: number, ...types: string[][]): TypedCard => ({ id, encounters: types.map((t) => ({ types: t })) });

describe("primaryTypesOf", () => {
  it("takes each Pokémon's first type once", () => {
    expect(primaryTypesOf(card(1, ["water", "ground"], ["water"], ["fire", "flying"]))).toEqual(["water", "fire"]);
  });

  it("ignores a Pokémon without types", () => {
    expect(primaryTypesOf(card(1, []))).toEqual([]);
  });
});

describe("teamTypeClashes", () => {
  it("lets a pair share its own primary type", () => {
    expect(teamTypeClashes([card(1, ["water"], ["water", "ice"])]).size).toBe(0);
  });

  it("marks both cards that share a primary type across players", () => {
    const clashes = teamTypeClashes([
      card(1, ["fire"], ["grass"]),
      card(2, ["bug"], ["fire", "flying"]),
      card(3, ["normal"], ["rock"]),
    ]);
    expect(clashes.get(1)).toEqual(["fire"]);
    expect(clashes.get(2)).toEqual(["fire"]);
    expect(clashes.has(3)).toBe(false);
  });

  it("does not count a secondary type", () => {
    expect(teamTypeClashes([card(1, ["water", "flying"]), card(2, ["flying"])]).size).toBe(0);
  });
});

describe("typesTakenByTeam", () => {
  const team = [card(1, ["fire"], ["grass"]), card(2, ["water"], ["bug"])];

  it("lists the primary types a box card would duplicate", () => {
    expect(typesTakenByTeam(team, card(9, ["grass", "poison"], ["electric"]))).toEqual(["grass"]);
  });

  it("does not hold a team card against itself", () => {
    expect(typesTakenByTeam(team, team[0])).toEqual([]);
  });
});
