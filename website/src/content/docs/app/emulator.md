---
title: Auto-tracking from the game
description: Let Lockstep read the game running in RetroArch and fill in the run.
sidebar:
  order: 9
---

On a self-hosted Lockstep, the app can read the game you play in **RetroArch**, **mGBA**, **BizHawk** or **DeSmuME** and enter what happens itself: catches, evolutions, nicknames, the team and badges. Deaths it only proposes, so a revive or a reloaded save never kills a Pokémon by mistake.

## Games

- **Generation 3:** Ruby, Sapphire, Emerald, FireRed, LeafGreen, on RetroArch's **mGBA** core.
- **Generation 4:** Diamond, Pearl, Platinum, HeartGold, SoulSilver, Renegade Platinum, Sacred Gold, Storm Silver, on the **melonDS DS** core.

Instead of RetroArch's cores you can use a **Lua script** in mGBA (Gen 3), BizHawk (Gen 3 and 4) or DeSmuME (Gen 4, Windows, needs LuaSocket). Every Western language version works.

## Setting it up

1. In RetroArch, turn on **Network Commands** (Settings → Network, port 55355).
2. Load the game with the core above.
3. In Lockstep, open the run, then **Settings → Auto-tracking from the game**. Enter each player's device address (for example `192.168.1.30`) and press **Test connection**, then **Save**.

Only addresses on this computer, your home network or Tailscale are accepted.

**With a Lua script:** choose *Lua script* for your player and press *Set up a script connection*. Download the script for your emulator from the same page, put the three lines it shows at the top of the script, and load it in the emulator's scripting window. The script connects to Lockstep on port 55356.

## What happens

- A **catch** whose place fits exactly one free route is entered right away. When a place has several routes, or the route is taken, a note above the run's pages asks which route it was.
- Your **first Pokémon** goes to the starter route; roaming legendaries and gifts go to their own static places.
- **Evolutions** follow the game. **Nicknames** too, unless you typed one in Lockstep.
- A **badge** ticks its fight off on the Journey.
- A Pokémon at **0 HP** gives a note: *Mark as dead* or *Dismiss*.
- In a **SoulLink** the shared team follows the games once all connected players have the same links in their team.
- Nothing is ever deleted, even when you load an older save.

Fled and defeated encounters, rivals and the League stay manual.

More details, troubleshooting and the environment variable that switches it off are in the [auto-tracking documentation](https://github.com/smiei/lockstep/blob/master/docs/auto-tracking.md).
