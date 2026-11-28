import { describe, it, expect } from "vitest";
import { isStarterRoute, starterVariants, visibleTrainers } from "@/lib/battleKnowledge";
import type { Trainer } from "@/lib/battleData";

const types: Record<number, string[]> = { 387: ["grass"], 390: ["fire"], 393: ["water"], 25: ["electric"] };
const typesOf = (id: number) => types[id];
const mon = { pokemonId: 1, level: 5 };
const rival = (variant: string): Trainer => ({ name: { en: "Barry" }, variant, team: [mon] });
const trainers: Trainer[] = [
  { name: { en: "Joey" }, team: [mon] },
  rival("starter-grass"),
  rival("starter-fire"),
  rival("starter-water"),
  { name: { en: "Ace" }, variant: "challenge", team: [mon] },
];

describe("isStarterRoute", () => {
  it("knows the plain and the HeartGold naming", () => {
    expect(isStarterRoute({ names: { en: "Starter" } })).toBe(true);
    expect(isStarterRoute({ names: { en: "New Bark Town (Starter)" } })).toBe(true);
    expect(isStarterRoute({ names: { en: "Route 1" } })).toBe(false);
  });
});

describe("starterVariants", () => {
  it("reads each player's starter type from the catch on the starter route", () => {
    const encounters = [
      { routeId: 1, player: "PLAYER1" as const, pokemonId: 390 },
      { routeId: 1, player: "PLAYER2" as const, pokemonId: 25 },
      { routeId: 2, player: "PLAYER2" as const, pokemonId: 393 },
    ];
    const v = starterVariants(["PLAYER1", "PLAYER2"], new Set([1]), encounters, typesOf);
    expect([...v]).toEqual([["PLAYER1", "starter-fire"]]);
  });
});

describe("visibleTrainers", () => {
  it("shows every rival team, unassigned, while no starter is known", () => {
    const shown = visibleTrainers(trainers, new Map());
    expect(shown).toHaveLength(5);
    expect(shown.filter((t) => t.forPlayers).map((t) => t.variant)).toEqual(["starter-grass", "starter-fire", "starter-water"]);
  });

  it("keeps only the team for each player's starter and names the players", () => {
    const shown = visibleTrainers(trainers, new Map([["PLAYER1", "starter-fire"], ["PLAYER2", "starter-fire"]]));
    expect(shown.map((t) => t.variant ?? t.name.en)).toEqual(["Joey", "starter-fire", "challenge"]);
    expect(shown[1].forPlayers).toEqual(["PLAYER1", "PLAYER2"]);
  });

  it("shows one team per starter when the players picked different ones", () => {
    const shown = visibleTrainers(trainers, new Map([["PLAYER1", "starter-grass"], ["PLAYER2", "starter-water"]]));
    expect(shown.filter((t) => t.forPlayers).map((t) => [t.variant, t.forPlayers])).toEqual([
      ["starter-grass", ["PLAYER1"]],
      ["starter-water", ["PLAYER2"]],
    ]);
  });
});
