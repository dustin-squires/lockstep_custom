import { ipAllowed } from "@/lib/sync/hosts";

// The emulator scripts (public/emulators/*.lua) start with three settings: the
// address of the computer running Lockstep, the bridge's port and the
// player's pairing code. The sync page hands each player a copy with theirs
// already filled in. Client-safe and pure.
export function fillScript(script: string, host: string, port: number, pairCode: string): string {
  return script
    .replace(/^(local LOCKSTEP_HOST = )"[^"]*"/m, `$1"${host}"`)
    .replace(/^(local LOCKSTEP_PORT = )\d+/m, `$1${port}`)
    .replace(/^(local PAIR_CODE = )"[^"]*"/m, `$1"${pairCode}"`);
}

// BizHawk opens its connection only when started with it on the command line
// (2.11, checked 2026-11-30: "Socket server was not initialized"), so the
// sync page also hands out a Windows starter for the BizHawk folder.
export function bizhawkStarter(host: string, port: number): string {
  return ["@echo off", `start "" "%~dp0EmuHawk.exe" --socket_ip=${host} --socket_port=${port}`, ""].join("\r\n");
}

// What the address the script connects to says about it. The page offers the
// address it was opened at, which behind a domain (Cloudflare and the like)
// never reaches the bridge's TCP port; BizHawk takes an IPv4 address only.
export type ScriptHostAdvice = "ok" | "localhost" | "notReachable";

export function scriptHostAdvice(host: string): ScriptHostAdvice {
  const value = host.trim();
  if (value === "localhost" || /^127\./.test(value)) return "localhost";
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(value) && ipAllowed(value)) return "ok";
  return "notReachable";
}
