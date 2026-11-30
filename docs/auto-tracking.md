[← Back to the README](../README.md)

# Auto-tracking from the game

Lockstep can read the game you are playing in RetroArch, mGBA, BizHawk or DeSmuME and fill in the run itself: catches, evolutions, nicknames, the team and badges. Deaths it only proposes, for you to confirm.

It works on a self-hosted Lockstep (Windows app, Docker, Pinokio, Node.js), never on a public instance, and only reads: nothing it sends changes anything in the game.

## Supported games and emulators

| Generation | Games | RetroArch core | Or with a Lua script |
|---|---|---|---|
| 3 | Ruby, Sapphire, Emerald, FireRed, LeafGreen | mGBA | mGBA 0.10+, BizHawk 2.9+ |
| 4 | Diamond, Pearl, Platinum, HeartGold, SoulSilver, and the hacks Renegade Platinum, Sacred Gold, Storm Silver | melonDS DS | BizHawk 2.9+, DeSmuME (Windows, with LuaSocket) |

Every Western language version works (English, German, French, Italian, Spanish): Lockstep finds the team in the game's memory by structure, not by addresses that differ per language. Japanese versions work too, without nicknames.

## Setting it up with RetroArch

1. **RetroArch:** Settings → User Interface → Show Advanced Settings, then Settings → Network: turn on **Network Commands** (port 55355).
2. Load the game with the core from the table.
3. **Lockstep:** open the run, **Settings → Auto-tracking from the game**. Enter the address of the device running RetroArch for each player (for example `192.168.1.30`, or `127.0.0.1` if it is the same computer) and press **Test connection**.
4. Save. The status line shows which game was recognised and when it was last read.

Allowed addresses are this computer, your home network (`10.x`, `172.16-31.x`, `192.168.x`) and Tailscale (`100.64.x` to `100.127.x`). A public address is refused, so the server can never be used to send packets to strangers. With [accounts](self-hosting.md#accounts-optional) on, only the run's owner (or the first account) can set addresses.

**Docker:** the container needs to reach the device by UDP. On a normal bridge network that works for addresses in the home network; for a game running on the Docker host itself use `host.docker.internal` (Docker Desktop) or the host's network address.

## Setting it up with a Lua script (mGBA, BizHawk, DeSmuME)

With a script the emulator connects to Lockstep, not the other way round.

1. **Lockstep:** open the run, **Settings → Auto-tracking from the game**, choose **Lua script** for your player and press **Set up a script connection**. The page shows a pairing code and three lines, and links to the scripts (they are also in [`public/emulators/`](../public/emulators/)).
2. Download the script for your emulator and put the three lines at its top: Lockstep's address, the port (55356) and the pairing code.
3. Load the script:
   - **mGBA:** Tools → Scripting…, then File → Load script.
   - **BizHawk:** Tools → Lua Console, then Script → Open Script.
   - **DeSmuME:** Tools → Lua Scripting → New Lua Script Window, Browse, Run.
4. The emulator's script console says "connected to Lockstep"; the settings page shows the recognised game.

Each script asks Lockstep for work every two frames and answers with blocks of memory, so the emulator never waits on the network except right after it asked. **Make a new code** on the settings page cuts off a script that should no longer connect.

**Docker and firewalls:** Lockstep listens on TCP port **55356** for the scripts (`LOCKSTEP_BRIDGE_PORT` changes it). Publish it from the container (`docker-compose.yml` does; on Unraid it is the "Emulator scripts" port), and allow it in the firewall of the computer running Lockstep. RetroArch does not need it.

**DeSmuME needs LuaSocket.** DeSmuME's Lua 5.1 has no network support of its own: it needs a LuaSocket build for Lua 5.1 in the same architecture as DeSmuME (x86 or x64): `socket/core.dll` (and `socket.lua`) next to `DeSmuME.exe`. Lockstep does not ship these files.

## What is entered and what is asked

| In the game | In Lockstep |
|---|---|
| A new catch whose place fits exactly one free route | entered as caught, with nickname and shiny mark |
| A new catch that could belong to several routes, or whose route is taken | a note above the run's pages: choose the route, or dismiss |
| Your very first Pokémon | entered on the starter route |
| A roaming legendary, a gift, a static | placed on its own static route by species |
| An evolution | follows the game |
| A nickname | taken over, unless you typed one in Lockstep yourself |
| A badge | ticks off its fight on the Journey, never back |
| A Pokémon at 0 HP | a note: mark as dead, or dismiss; it goes away by itself if the HP come back |
| The team (SoulLink) | follows the games once every connected player has the same links in their team |
| A Pokémon that vanished (an older save loaded) | nothing is deleted |

Catches that go straight to the PC (full team) show up within about a minute: the boxes are read a slice at a time. Fled or defeated encounters, fights without a badge (rivals, the League) and your own custom routes stay manual. Eggs are ignored until they hatch.

Switching it on in the middle of a run is fine: an entry you made by hand on the right route, of the same evolution family, is taken as that Pokémon instead of creating a twin.

## Switching it off

- Per player: untick **Track** on the settings page, or remove the address.
- For the whole installation: the environment variable `LOCKSTEP_SYNC=off` stops the background reader entirely.

## Troubleshooting

| Status | Meaning |
|---|---|
| No answer from RetroArch | network commands are off, the address or port is wrong, or a firewall blocks UDP 55355 |
| The script in the emulator is not connected | the script is not loaded, its three lines are wrong, or TCP 55356 is blocked or not published from the container |
| No game is running | RetroArch answers, but nothing is loaded |
| Auto-tracking does not know this game | a game or core outside the table above |
| A different game than this run | the cartridge does not match the run's game |
| The team was not found | load a save that has at least one Pokémon in the team |

## How it works

Lockstep asks RetroArch for blocks of memory over its network commands (`READ_CORE_MEMORY`), or the emulator script for the same over its own connection (`src/lib/sync/server/bridge.ts` describes the protocol), finds the team by the checksum every stored Pokémon carries, decrypts it with the games' own scheme, and maps the place each Pokémon was met (a number in its data) to the pack's routes through `data/games/<pack>/locations.json`. The rules that turn what it sees into entries are in `src/lib/sync/reconcile.ts`; they write through the same code as a click in the app, so the team slots, history and live sync behave exactly the same.
