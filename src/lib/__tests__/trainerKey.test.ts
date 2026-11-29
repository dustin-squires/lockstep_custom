import { describe, expect, it } from "vitest";
import { TRAINER_KEY_PATTERN, trainerKey } from "@/lib/battleKnowledge";
import type { Trainer } from "@/lib/battleData";

const youngster: Trainer = {
  name: { en: "Joey" },
  class: { en: "Youngster", de: "Knirps" },
  team: [{ pokemonId: 19, level: 4, moves: ["tackle"] }],
};

describe("trainerKey", () => {
  it("is eight hex digits and stable", () => {
    expect(trainerKey(youngster)).toMatch(TRAINER_KEY_PATTERN);
    expect(trainerKey(youngster)).toBe(trainerKey({ ...youngster }));
  });

  it("ignores translations, moves and items", () => {
    const other = { ...youngster, class: { en: "Youngster", fr: "Gamin" }, team: [{ pokemonId: 19, level: 4, item: "oran-berry" }] };
    expect(trainerKey(other)).toBe(trainerKey(youngster));
  });

  it("tells starter variants, teams and fusions apart", () => {
    expect(trainerKey({ ...youngster, variant: "starter-fire" })).not.toBe(trainerKey(youngster));
    expect(trainerKey({ ...youngster, team: [{ pokemonId: 19, level: 5 }] })).not.toBe(trainerKey(youngster));
    expect(trainerKey({ ...youngster, team: [{ pokemonId: 19, bodyId: 16, level: 4 }] })).not.toBe(trainerKey(youngster));
  });
});
