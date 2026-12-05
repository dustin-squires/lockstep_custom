[← Back to the README](../README.md)

# Auto-tracking from the game

Lockstep can read the game you are playing in RetroArch, mGBA, BizHawk or DeSmuME and fill in the run itself: catches, evolutions, nicknames, the team, badges and, if you want, deaths. Per run you choose what it enters itself, what it only suggests and what it leaves alone.

It works on a self-hosted Lockstep (Windows app, Docker, Pinokio, Node.js), never on a public instance, and only reads: nothing it sends changes anything in the game. A step-by-step guide with every menu is on the [website](https://smiei.github.io/lockstep/tracking/overview/).

## Supported games and emulators

| Generation | Games | RetroArch core | Or with a Lua script |
|---|---|---|---|
| 3 | Ruby, Sapphire, Emerald, FireRed, LeafGreen | mGBA | mGBA 0.10+, BizHawk 2.9+ |
| 4 | Diamond, Pearl, Platinum, HeartGold, SoulSilver, and the hacks Renegade Platinum, Sacred Gold, Storm Silver | melonDS DS | BizHawk 2.9+, DeSmuME (Windows, with LuaSocket; experimental) |
| 5 | Black, White, Black 2, White 2, and the hacks Blaze Black, Volt White, Blaze Black 2 / Volt White 2 Redux (checked with White in RetroArch; Black 2, White 2 and the hacks not yet) | melonDS DS | BizHawk 2.9+, DeSmuME (Windows, with LuaSocket; experimental) |

Every Western language version works (English, German, French, Italian, Spanish): Lockstep finds the team in the game's memory by structure, not by addresses that differ per language.

For the team it also reads each Pokémon's battle set (moves, held item, nature, ability, IVs, EVs and level) for the Team tab's damage-calc export. A set corrected by hand stays until the game shows new values.

**Checked with real games** (2026-11-30): FireRed (English), Emerald, HeartGold (also randomized, in a SoulLink) and Platinum (German), through RetroArch, mGBA and BizHawk. The other games share the code with these but have not been played through yet, notably the badges of Ruby/Sapphire/Emerald, Diamond/Pearl, the hacks and DeSmuME. Gen 5 is built from the documented save structure (PKHeX) and was checked on 2026-12-05 with White (German) in RetroArch with melonDS DS: team, battle sets, catches, badges and the fight going on (wild and trainer; the Battle & Catch tab's opponent, without its status condition). Black 2, White 2, the hacks, BizHawk and DeSmuME share the code but have not been played yet. Its layout in memory matches what PokeDaisy reads from the retail games.

## Setting it up with RetroArch

1. **RetroArch:** Settings → User Interface → Show Advanced Settings, then Settings → Network, far down below the netplay settings: turn on **Network Commands** (port 55355). Not the netplay port (55435). Restart RetroArch.
2. Load the game with the core from the table. melonDS DS must run in DS mode (core option *Console Mode*: DS), not DSi, also for a game file marked "NDSi Enhanced".
3. **Lockstep:** open the run, **Settings → Auto-tracking from the game**. Enter the address of the device running RetroArch for each player (for example `192.168.1.30`, or `127.0.0.1` if it is the same computer) and press **Test connection**.
4. Save. The status line shows which game was recognised and when it was last read.

Allowed addresses are this computer, your home network (`10.x`, `172.16-31.x`, `192.168.x`) and Tailscale (`100.64.x` to `100.127.x`). A public address is refused, so the server can never be used to send packets to strangers. With [accounts](self-hosting.md#accounts-optional) on, only the run's owner (or the first account) can set addresses.

The DS cores describe no memory map to RetroArch, so `READ_CORE_MEMORY` is refused there; Lockstep then reads through `READ_CORE_RAM` by itself. Nothing to set up.

**Docker:** the container needs to reach the device by UDP. On a normal bridge network that works for addresses in the home network; for a game running on the Docker host itself use `host.docker.internal` (Docker Desktop) or the host's network address.

## Setting it up with a Lua script (mGBA, BizHawk, DeSmuME)

With a script the emulator connects to Lockstep, not the other way round.

1. **Lockstep:** open the run, **Settings → Auto-tracking from the game**, choose **Lua script** for your player and press **Set up a script connection**.
2. Check the **address of the computer running Lockstep**. It must be an IP address in the home network or on Tailscale: the address you open Lockstep at in the browser may be a domain (Cloudflare and the like), which never reaches the script port. The page warns about that.
3. Download the script for your emulator. It comes with the address, the port and the pairing code already filled in, named `lockstep-<emulator>-<CODE>.lua`. (The plain scripts are in [`public/emulators/`](../public/emulators/).)
4. Load the script:
   - **mGBA:** Tools → Scripting…, then File → Load script.
   - **BizHawk:** start it with `lockstep-bizhawk-start.bat` from the same page (next to `EmuHawk.exe`) or with `EmuHawk.exe --socket_ip=<address> --socket_port=<port>`: BizHawk opens its socket only when started with them. Then Tools → Lua Console, Script → Open Script, and keep the Lua Console open; closing it stops the script.
   - **DeSmuME:** Tools → Lua Scripting → New Lua Script Window, Browse, Run.
5. The emulator's script console says "connected to Lockstep"; the settings page shows the recognised game.

Each script asks Lockstep for work every two frames and answers with blocks of memory, so the emulator never waits on the network except right after it asked. Connecting blocks the emulator until it fails, so a script that cannot reach Lockstep waits twice as long after each try, up to about a minute. **Make a new code** on the settings page cuts off a script that should no longer connect.

**Docker and firewalls:** Lockstep listens on TCP port **55356** for the scripts (`LOCKSTEP_BRIDGE_PORT` changes it). Publish it from the container (`docker-compose.yml` does; on Unraid it is the "Emulator scripts" port), and allow it in the firewall of the computer running Lockstep. RetroArch does not need it.

**DeSmuME needs LuaSocket.** DeSmuME's Lua 5.1 has no network support of its own: it needs a LuaSocket build for Lua 5.1 in the same architecture as DeSmuME (x86 or x64): `socket/core.dll` (and `socket.lua`) next to `DeSmuME.exe`. Lockstep does not ship these files.

## Playing with friends over the internet

The emulators and Lockstep must reach each other directly (UDP 55355 for RetroArch, TCP 55356 for scripts), and only home network and Tailscale addresses are allowed. Players in different homes join one Tailscale network; then each player's Tailscale address is entered for RetroArch, or each script gets the Tailscale address of the computer running Lockstep. A Cloudflare tunnel or another web proxy only carries the web page, not these ports.

## What is entered, suggested or left alone

On the settings page, **What is taken over** sets for the whole run, per kind of change, *automatically*, *only as a suggestion* or *not at all*:

| Kind | Default | As a suggestion |
|---|---|---|
| Catches, evolutions and nicknames | automatically | every new catch becomes a note with its route preselected; evolutions and nicknames of entered Pokémon still follow the game |
| Badges | automatically | a note per won fight, to tick off |
| Deaths | only as a suggestion | a note with an optional cause of death; *automatically* marks the link dead at once (a revive or an older save no longer helps) |

With the defaults:

| In the game | In Lockstep |
|---|---|
| A new catch whose place fits exactly one free route | entered as caught, with nickname and shiny mark |
| A new catch that could belong to several routes, or whose route is taken | a note above the run's pages: choose the route, or dismiss |
| Your very first Pokémon | entered on the starter route |
| A roaming legendary, a gift, a fossil, a gift egg, a static | placed on its own static route by species |
| An evolution | follows the game |
| A nickname | taken over, unless you typed one in Lockstep yourself |
| A badge | ticks off its fight on the Journey, never back |
| A won rival, villain or League fight (Generation 3) | ticked off on the Journey like a badge, from the game's own trainer flags |
| A fight going on | shown in Battle & Catch with the opponent's species, level, HP and status (see below) |
| A Pokémon at 0 HP | a note: mark as dead (with an optional cause), or dismiss; it goes away by itself if the HP come back |
| A Pokémon put in the PC or taken out | leaves or joins the team |
| The team (SoulLink) | follows the games once every connected player has the same links in their team |
| A Pokémon that vanished (an older save loaded) | nothing is deleted |

A dismissed note stays dismissed until things change (a death returns only after the Pokémon had HP in between). Catches that go straight to the PC (full team) show up within about a minute: the boxes are read a slice at a time. Fled or defeated encounters, fights without a badge in Generation 4 (rivals, villains, the League: those games keep no trainer flag for scripted fights), the Kanto gyms of HeartGold/SoulSilver and your own custom routes stay manual. Eggs are ignored until they hatch. Badges and won fights count from the moment they happen, no save needed. In a randomized game more catches come as notes, because the species no longer tells which of a place's entries is meant.

Switching it on in the middle of a run is fine: an entry you made by hand on the right route, of the same evolution family, is taken as that Pokémon instead of creating a twin, and your own nicknames stay. If the same family sits by hand on a route the game does not name, a note comes instead of a second entry.

### The fight going on (Battle & Catch)

While a player is in a fight, Battle & Catch shows a line above the cards: "<player> is fighting <species> Lv. <level>", with HP and status. **Use** fills one card on this device with it: a wild Pokémon goes into the catch calculator (species, level, HP share, status), a trainer's into the type analysis.

- The card then **follows** the game. How far is chosen in the fight box: *this Pokémon*, *this fight* (default: every Pokémon the opponent sends out in it) or *always* (every later fight too). *Stop* ends following at any time.
- *My own changes stop following* (on by default): typing on the card yourself stops it, so the game never overwrites your input.
- In a **SoulLink**, once a device follows a player's fight, that fight's line disappears on the other devices: each device takes its own player's fight.
- Wild and Trainer tabs stay free to switch while following.
- Both choices are kept per device. The stream overlay never shows the opponent.

Generation 3 and 4 (HeartGold/SoulSilver and Platinum checked in their real memory; Diamond/Pearl share the engine). In Generation 4 the line shows within about ten seconds of the first fight of a session, then within a few seconds.

## Switching it off

- Per kind of change: **What is taken over** → *not at all*.
- Per player: untick **Track** on the settings page, or remove the connection.
- For the whole installation: the environment variable `LOCKSTEP_SYNC=off` stops the background reader entirely.

## Troubleshooting

| Status | Meaning |
|---|---|
| No answer from RetroArch | network commands are off, the netplay port was set instead, the address or port is wrong, or a firewall blocks UDP 55355 |
| The script in the emulator is not connected | the script is not loaded, its address is a domain name or its code is from an older download, TCP 55356 is blocked or not published from the container, or BizHawk was not started with the socket arguments |
| No game is running | RetroArch answers, but nothing is loaded |
| Auto-tracking does not know this game | a game or core outside the table above |
| A different game than this run | the cartridge does not match the run's game |
| The team was not found | play until your first own Pokémon |

## How it works

Lockstep asks RetroArch for blocks of memory over its network commands (`READ_CORE_MEMORY`, or `READ_CORE_RAM` for cores without a memory map), or the emulator script for the same over its own connection (`src/lib/sync/server/bridge.ts` describes the protocol), finds the team by the checksum every stored Pokémon carries, decrypts it with the games' own scheme, and maps the place each Pokémon was met (a number in its data) to the pack's routes through `data/games/<pack>/locations.json`. Big searches run in pieces with pauses, so the web pages stay quick while a DS's 4 MB are searched; a stretch over 100 ms is logged. The rules that turn what it sees into entries are in `src/lib/sync/reconcile.ts`; they write through the same code as a click in the app, so the team slots, history and live sync behave exactly the same.
