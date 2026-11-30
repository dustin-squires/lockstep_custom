---
title: Troubleshooting
description: What the auto-tracking's status line means, and what to do.
sidebar:
  order: 6
---

The settings page (**Settings → Auto-tracking from the game**) shows a status line per player.

| Status | What to do |
|---|---|
| No answer from RetroArch | Network commands are off (see [RetroArch](../retroarch/)), the netplay port is set instead of `55355`, the address or port is wrong, or a firewall blocks UDP 55355. |
| The script in the emulator is not connected | Load the script in the emulator. The address must be an IP in your home network or on Tailscale (not a domain name). TCP 55356 must be open and published with Docker. With BizHawk: open it with the starter and keep the Lua Console open. |
| No game running in RetroArch | Load the game in the emulator. |
| Auto-tracking does not know this game | Only Generation 3 and 4 games and the hacks from the [overview](../overview/) are supported. For GBA in RetroArch, use the mGBA core. |
| Another game than this run's | The game in the emulator does not match the run. Open the right run or load the right game. Another run asking the same RetroArch says so too; remove the connection there. |
| The team was not found | Play until your first own Pokémon; before that there is no team. |

## The badge is not ticked off

In Generation 3, Lockstep finds the badges through the save data in memory, which exists only after you have **saved once**. After that they arrive within a minute. In HeartGold and SoulSilver only the eight Johto badges are recognised; the Kanto gyms stay manual. With **Badges: only as a suggestion**, a note to tick it off appears instead.

## The script cannot find Lockstep

- The address in the script is a name (such as the address you open Lockstep at in the browser, through Cloudflare): enter the **IP address** of the computer running Lockstep on the settings page and download the script again.
- An older file with another code was loaded: the code is in the file name (`lockstep-mgba-<CODE>.lua`) and must match the one on the settings page.
- BizHawk says "BizHawk was started without Lockstep's settings": open BizHawk with `lockstep-bizhawk-start.bat`.

A script without a connection waits longer after each try, up to a minute; the game runs normally in between.

## Something is on the wrong route

Change it in the Encounter tab like any other entry. A note with a route choice appears when a place has several routes, the route is already taken, or you entered the same Pokémon by hand on another route; pick the right one there or dismiss it.

## A Pokémon fainted and was revived

The death note goes away by itself once its HP are back. A Pokémon is only marked dead when you confirm the note, unless **Deaths: automatically** is set.

## A note should not come back

Lockstep remembers **Dismiss**. The same note returns only when things have changed, for example a Pokémon dropping to 0 HP again after being revived.

## I loaded an older save

Nothing is deleted. Pokémon that no longer exist in the game stay in Lockstep; remove them by hand if needed.

## Switching it off

For RetroArch untick **Track**, or press **Remove** on the settings page. Single kinds of changes are switched off under **What is taken over**. Whoever runs Lockstep can switch auto-tracking off for the whole installation with `LOCKSTEP_SYNC=off`.
