---
title: RetroArch
description: Connecting RetroArch to Lockstep, step by step (Gen 3 and Gen 4).
sidebar:
  order: 2
---

RetroArch needs no script: Lockstep reads the game's memory through its **network commands**.

## 1. Install the core

In RetroArch: **Main Menu → Online Updater → Core Downloader**, then

- **Nintendo - Game Boy Advance (mGBA)** for Ruby, Sapphire, Emerald, FireRed and LeafGreen,
- **Nintendo - DS (melonDS DS)** for Diamond, Pearl, Platinum, HeartGold, SoulSilver, Black, White, Black 2, White 2 and their hacks. Run it in DS mode (core option *Console Mode*: DS), not DSi, also for a game file marked "NDSi Enhanced".

## 2. Turn on network commands

1. **Settings → User Interface → Show Advanced Settings**: on. Without it the network commands are not in the menu.
2. **Settings → Network**: scroll far down; below the netplay settings are **Network Commands**: on, and the **Network Command Port**: `55355`.
3. Restart RetroArch once so the setting takes effect.

:::caution[Not the netplay port]
Further up in the same menu is a **Netplay TCP/UDP Port** (`55435`). That one is for playing together over the network and not the one meant here.
:::

## 3. Load the game

**Load Core** with the core from step 1, then **Load Content** with your game.

## 4. Connect Lockstep

1. In Lockstep open the run, then **Settings → Auto-tracking from the game**.
2. Choose **RetroArch** for your player.
3. Enter the address of the device running RetroArch: `127.0.0.1` if it is the same computer as Lockstep, otherwise its address in your home network (for example `192.168.1.30`) or on Tailscale. Port `55355`. Lockstep in Docker on the same computer: `host.docker.internal` instead of `127.0.0.1`, which would be the container itself.
4. Press **Test connection**. The answer names your game, for example "FireRed/LeafGreen (EN)". It already works on the title screen.
5. **Save**. The line below shows when the game was last read.

From now on it is enough to start RetroArch with the game; Lockstep asks every few seconds. In a SoulLink each player does this for their own device.

:::note[Docker]
Lockstep in Docker reaches RetroArch over UDP. A device in your home network works that way; if RetroArch runs on the Docker host itself, enter that host's address in your home network.
:::

Menu names can differ slightly between RetroArch versions and languages.
