import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { bizhawkStarter, fillScript, scriptHostAdvice } from "@/lib/sync/scriptConfig";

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

describe("BizHawk's starter", () => {
  it("opens EmuHawk next to it with Lockstep's address and port", () => {
    const text = bizhawkStarter("192.168.1.20", 55356);
    expect(text).toContain('start "" "%~dp0EmuHawk.exe" --socket_ip=192.168.1.20 --socket_port=55356');
    expect(text.split("\r\n")[0]).toBe("@echo off");
  });
});

describe("the address the script connects to", () => {
  it("accepts a home network or Tailscale IPv4 address", () => {
    expect(scriptHostAdvice("192.168.1.20")).toBe("ok");
    expect(scriptHostAdvice("10.0.0.5")).toBe("ok");
    expect(scriptHostAdvice("100.101.102.103")).toBe("ok");
  });
  it("tells this computer apart, and warns about names and public addresses", () => {
    expect(scriptHostAdvice("127.0.0.1")).toBe("localhost");
    expect(scriptHostAdvice("localhost")).toBe("localhost");
    expect(scriptHostAdvice("lockstep.example.com")).toBe("notReachable"); // behind Cloudflare, say
    expect(scriptHostAdvice("8.8.8.8")).toBe("notReachable");
    expect(scriptHostAdvice("")).toBe("notReachable");
  });
});
