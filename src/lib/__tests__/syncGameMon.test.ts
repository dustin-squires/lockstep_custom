import { describe, expect, it } from "vitest";
import { decodeGen3Mon, decodeGen4Mon, gen3National, GEN3_BOX_SIZE, GEN4_BOX_SIZE } from "@/lib/sync/gameMon";
import { decodeGen3, decodeGen4, encodeGen3, encodeGen4 } from "@/lib/sync/charmaps";
import { encodeGen3Mon, encodeGen4Mon } from "./syncFixtures";
import { battleSetFromGame } from "@/lib/sync/battleRead";
import { NATURE_ORDER } from "@/lib/battleSet";

describe("character tables", () => {
  it("round-trip Western names, accents included", () => {
    for (const name of ["Flammi", "BISASAM", "Pépé", "Ärger!", "Mr. Mime", "NIDORAN♀"]) {
      expect(decodeGen3(encodeGen3(name, 10))).toBe(name);
      expect(decodeGen4(encodeGen4(name, 11))).toBe(name);
    }
  });

  it("give up on characters outside the table", () => {
    expect(decodeGen3(new Uint8Array([0xbb, 0x50, 0xff]))).toBeNull();
    expect(decodeGen4([0x012b, 0x0001, 0xffff])).toBeNull();
  });
});

describe("Gen 3 species numbers", () => {
  it("keep 1-251 and map Hoenn's internal order", () => {
    expect(gen3National(25)).toBe(25);
    expect(gen3National(277)).toBe(252); // Treecko
    expect(gen3National(252)).toBeNull(); // unused slot
  });
});

describe("Gen 3 Pokémon", () => {
  it("decodes every block order", () => {
    for (let order = 0; order < 24; order++) {
      const pid = 0x1000 * 24 + order; // pid % 24 = order
      const mon = decodeGen3Mon(encodeGen3Mon({ pid, tid: 12345, sid: 54321, species: 280, name: "FLAMMI", metLocation: 16, level: 12, hp: 31 }));
      expect(mon).toMatchObject({ species: 255, nickname: "FLAMMI", metLocation: 16, level: 12, hp: 31, isEgg: false });
    }
  });

  it("keys a Pokémon by PID and trainer ids, and finds shinies", () => {
    const mon = decodeGen3Mon(encodeGen3Mon({ pid: 0x0001_0001, tid: 0, sid: 0, species: 1 }));
    expect(mon?.gameKey).toBe("00010001-00000000");
    expect(mon?.shiny).toBe(true);
    expect(decodeGen3Mon(encodeGen3Mon({ pid: 0x1234_5678, tid: 1, sid: 2, species: 1 }))?.shiny).toBe(false);
  });

  it("reads eggs, box entries and rejects a bad checksum or an empty slot", () => {
    expect(decodeGen3Mon(encodeGen3Mon({ pid: 7, tid: 1, sid: 1, species: 1, isEgg: true }))?.isEgg).toBe(true);
    const box = decodeGen3Mon(encodeGen3Mon({ pid: 7, tid: 1, sid: 1, species: 1 }).subarray(0, GEN3_BOX_SIZE));
    expect(box).toMatchObject({ species: 1, level: null, hp: null });
    const bad = encodeGen3Mon({ pid: 7, tid: 1, sid: 1, species: 1 });
    bad[0x20] ^= 0xff;
    expect(decodeGen3Mon(bad)).toBeNull();
    expect(decodeGen3Mon(new Uint8Array(100))).toBeNull();
  });
});

describe("Gen 4 Pokémon", () => {
  it("decodes every block order", () => {
    for (let order = 0; order < 24; order++) {
      const pid = (order << 13) | 0x55; // ((pid >> 13) & 31) % 24 = order
      const mon = decodeGen4Mon(encodeGen4Mon({ pid, tid: 4242, sid: 777, species: 155, nickname: "Funki", metLocation: 129, level: 18, hp: 47, form: 0 }));
      expect(mon).toMatchObject({ species: 155, nickname: "Funki", metLocation: 129, level: 18, hp: 47 });
    }
  });

  it("leaves the name out when the Pokémon was never renamed", () => {
    expect(decodeGen4Mon(encodeGen4Mon({ pid: 99, tid: 1, sid: 1, species: 25 }))?.nickname).toBeNull();
  });

  it("falls back to Diamond/Pearl's met location, reads forms, eggs and the key", () => {
    const mon = decodeGen4Mon(encodeGen4Mon({ pid: 0xabcdef01, tid: 0x1234, sid: 0x5678, species: 201, metLocationDp: 33, form: 5, isEgg: true }));
    expect(mon).toMatchObject({ metLocation: 33, form: 5, isEgg: true, gameKey: "abcdef01-12345678" });
  });

  it("rejects a bad checksum, an unknown species and an empty slot", () => {
    const bad = encodeGen4Mon({ pid: 5, tid: 1, sid: 1, species: 25 });
    bad[0x30] ^= 0x01;
    expect(decodeGen4Mon(bad)).toBeNull();
    expect(decodeGen4Mon(encodeGen4Mon({ pid: 5, tid: 1, sid: 1, species: 600 }))).toBeNull();
    expect(decodeGen4Mon(new Uint8Array(GEN4_BOX_SIZE))).toBeNull();
  });
});

describe("battle sets from the game", () => {
  const ivs = { hp: 31, atk: 30, def: 29, spe: 28, spa: 27, spd: 26 };
  const evs = { hp: 4, atk: 252, def: 0, spe: 252, spa: 0, spd: 0 };
  const named = { hp: 31, atk: 30, def: 29, spa: 27, spd: 26, spe: 28 };
  const namedEvs = { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 };

  it("reads a Gen 3 set in every block order, the ability by its slot", () => {
    for (let order = 0; order < 24; order++) {
      const pid = 0x1000 * 24 + order * 1201; // varies both the block order (pid % 24) and the nature (pid % 25)
      const mon = decodeGen3Mon(
        encodeGen3Mon({ pid, tid: 1, sid: 2, species: 81, level: 30, moves: [89, 85, 0, 0], item: 200, abilitySlot: 1, ivs, evs }),
      )!;
      const set = battleSetFromGame(mon, 3);
      expect(set).toMatchObject({ level: 30, item: "leftovers", ability: "sturdy", moves: ["earthquake", "thunderbolt"], ivs: named, evs: namedEvs });
      expect(set.nature).toBe(NATURE_ORDER[pid % 25]);
    }
  });

  it("reads a Gen 4 set in every block order, the ability by its number", () => {
    for (let order = 0; order < 24; order++) {
      const pid = (order << 13) | 0x55;
      const mon = decodeGen4Mon(
        encodeGen4Mon({ pid, tid: 1, sid: 2, species: 392, level: 41, moves: [394, 370, 7, 0], item: 234, ability: 66, ivs, evs }),
      )!;
      expect(battleSetFromGame(mon, 4)).toMatchObject({
        level: 41,
        nature: NATURE_ORDER[pid % 25],
        ability: "blaze",
        item: "leftovers",
        moves: ["flare-blitz", "close-combat", "fire-punch"],
        ivs: named,
        evs: namedEvs,
        source: "game",
      });
    }
  });

  it("leaves out numbers it does not know", () => {
    const mon = decodeGen4Mon(encodeGen4Mon({ pid: 9, tid: 1, sid: 2, species: 25, moves: [900, 85], item: 9999, ability: 250 }))!;
    expect(battleSetFromGame(mon, 4)).toMatchObject({ moves: ["thunderbolt"], item: null, ability: null });
  });
});
