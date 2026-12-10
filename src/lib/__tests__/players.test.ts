import { describe, it, expect } from "vitest";
import { Player, RunMode } from "@/generated/prisma/enums";
import { clampPlayerCount, comparePlayers, runPlayers } from "@/lib/players";
import { parsePlayerNames } from "@/lib/runSettings";

describe("runPlayers", () => {
  it("is Player 1 alone in a Classic run, whatever the count says", () => {
    expect(runPlayers(RunMode.CLASSIC, 4)).toEqual([Player.PLAYER1]);
  });

  it("lists the first n players of a SoulLink run", () => {
    expect(runPlayers(RunMode.SOULLINK, 2)).toEqual([Player.PLAYER1, Player.PLAYER2]);
    expect(runPlayers(RunMode.SOULLINK, 4)).toEqual([
      Player.PLAYER1,
      Player.PLAYER2,
      Player.PLAYER3,
      Player.PLAYER4,
    ]);
    expect(runPlayers(RunMode.SOULLINK, 5)).toEqual([
      Player.PLAYER1,
      Player.PLAYER2,
      Player.PLAYER3,
      Player.PLAYER4,
      Player.PLAYER5,
    ]);
  });

  it("falls back to two players for a count out of range", () => {
    expect(runPlayers(RunMode.SOULLINK, 1)).toHaveLength(2);
    expect(runPlayers(RunMode.SOULLINK, 7)).toHaveLength(2);
  });
});

describe("clampPlayerCount", () => {
  it("keeps 2-5 and replaces everything else with 2", () => {
    expect([2, 3, 4, 5].map(clampPlayerCount)).toEqual([2, 3, 4, 5]);
    expect([0, 6, 2.5, "3", null, undefined].map(clampPlayerCount)).toEqual([2, 2, 2, 2, 2, 2]);
  });
});

describe("comparePlayers", () => {
  it("sorts by player number", () => {
    const sorted = [Player.PLAYER3, Player.PLAYER1, Player.PLAYER5, Player.PLAYER4, Player.PLAYER2].sort(comparePlayers);
    expect(sorted).toEqual([Player.PLAYER1, Player.PLAYER2, Player.PLAYER3, Player.PLAYER4, Player.PLAYER5]);
  });
});

describe("parsePlayerNames", () => {
  it("keeps a fifth player's custom name and defaults missing names", () => {
    expect(parsePlayerNames({ PLAYER5: "Player Five" })).toEqual({
      PLAYER1: "",
      PLAYER2: "",
      PLAYER3: "",
      PLAYER4: "",
      PLAYER5: "Player Five",
    });
  });
});
