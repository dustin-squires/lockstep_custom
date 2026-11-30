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
