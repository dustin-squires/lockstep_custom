---
title: Troubleshooting
description: What the status line on the auto-tracking page means, and what to do.
sidebar:
  order: 6
---

The settings page (**Settings → Auto-tracking from the game**) shows one status line per player.

| Status | What to do |
|---|---|
| No answer from RetroArch | Network commands are off (see [RetroArch](../retroarch/)), the address or port is wrong, or a firewall blocks UDP 55355. |
| The script in the emulator is not connected | Load the script in the emulator; check its three lines; make sure TCP 55356 is open and, with Docker, published. |
| No game is running | Load your game in the emulator. |
| Auto-tracking does not know this game | Only Generation 3 and 4 games and the hacks listed on the [overview](../overview/) are supported. |
| A different game than this run | The game in the emulator is not the run's game. Open the right run, or load the right game. |
| The team was not found | Load a save that has at least one Pokémon in the team. |

## Something was entered on the wrong route

Change it on the Encounter tab like any other entry. A note that asks for a route appears when a place has several routes or the route is already taken; pick the right one there.

## A Pokémon fainted but was revived

The death note goes away by itself once its HP are back. A Pokémon is only ever marked dead when you confirm the note.

## I loaded an older save

Nothing is deleted. Pokémon that no longer exist in the game stay in Lockstep; remove them by hand if you want.

## Switching it off

Untick **Track** (RetroArch) or press **Remove** on the settings page. Whoever hosts Lockstep can switch it off for the whole installation with `LOCKSTEP_SYNC=off`.
