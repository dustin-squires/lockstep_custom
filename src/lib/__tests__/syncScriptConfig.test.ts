import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fillScript } from "@/lib/sync/scriptConfig";

const SCRIPTS = ["lockstep-mgba.lua", "lockstep-bizhawk.lua", "lockstep-desmume.lua"];

describe("emulator scripts with the player's values", () => {
  it.each(SCRIPTS)("%s gets address, port and code filled in, and nothing else changes", (file) => {
    const script = fs.readFileSync(path.join(process.cwd(), "public", "emulators", file), "utf8");
    const filled = fillScript(script, "127.0.0.1", 55366, "ABCD2345");
    expect(filled).toMatch(/^local LOCKSTEP_HOST = "127\.0\.0\.1"/m);
    expect(filled).toMatch(/^local LOCKSTEP_PORT = 55366/m);
    expect(filled).toMatch(/^local PAIR_CODE = "ABCD2345"/m);
    // Only those three lines differ
    const before = script.split("\n");
    const after = filled.split("\n");
    expect(after).toHaveLength(before.length);
    expect(after.filter((line, i) => line !== before[i])).toHaveLength(3);
  });

  it.each(SCRIPTS)("%s waits longer after each failed connection, so a wrong address never stalls the game", (file) => {
    const script = fs.readFileSync(path.join(process.cwd(), "public", "emulators", file), "utf8");
    expect(script).toMatch(/^local RETRY_MAX_FRAMES = \d+/m);
    expect(script).toMatch(/retry_wait = math\.min\(retry_wait \* 2, RETRY_MAX_FRAMES\)/);
  });
});
