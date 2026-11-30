---
title: RetroArch
description: Step by step, connect RetroArch to Lockstep (Gen 3 and Gen 4).
sidebar:
  order: 2
---

RetroArch needs no script: Lockstep asks it for the game's memory over its **network commands**.

## 1. Install the core

In RetroArch: **Main Menu → Online Updater → Core Downloader**, then

- **Nintendo - Game Boy Advance (mGBA)** for Ruby, Sapphire, Emerald, FireRed and LeafGreen,
- **Nintendo - DS (melonDS DS)** for Diamond, Pearl, Platinum, HeartGold, SoulSilver and their hacks.

## 2. Switch on network commands

1. **Settings → User Interface → Show Advanced Settings**: on.
2. **Settings → Network → Network Commands**: on. Leave **Network Command Port** at `55355`.
3. Restart RetroArch once so the setting takes effect.

## 3. Load your game

**Load Core** with the core from step 1, then **Load Content** with your game. Load a save that has at least one Pokémon in the team.

## 4. Connect Lockstep

1. In Lockstep open the run, then **Settings → Auto-tracking from the game**.
2. For your player choose **RetroArch**.
3. Enter the address of the device running RetroArch: `127.0.0.1` if it is the same computer as Lockstep, otherwise its address on your home network (for example `192.168.1.30`). Port `55355`.
4. Press **Test connection**. It should name your game, for example "FireRed/LeafGreen (EN)".
5. Press **Save**. The line below shows when the game was last read.

In a SoulLink every player does this for their own device.

:::note[Docker]
Lockstep in Docker reaches RetroArch over UDP. A device on your home network works as it is; for RetroArch on the Docker host itself, use the host's network address.
:::
