---
title: DeSmuME
description: Step by step, connect DeSmuME to Lockstep with the Lua script (Gen 4, Windows).
sidebar:
  order: 5
---

DeSmuME on Windows can run Lua scripts, but its Lua has no network support of its own. With **LuaSocket** added, the Lockstep script connects like the other emulators. It covers Diamond, Pearl, Platinum, HeartGold, SoulSilver and their hacks.

## 1. Prepare DeSmuME

DeSmuME needs two things next to `DeSmuME.exe`, both for **Lua 5.1** and in the **same architecture** as your DeSmuME (32-bit x86 or 64-bit x64):

1. `lua51.dll`, which DeSmuME needs for any Lua script.
2. LuaSocket for Lua 5.1: the folder `socket` with `core.dll`, and `socket.lua`.

Lockstep does not ship these files. If DeSmuME already runs other Lua scripts, step 1 is done.

## 2. Set up the connection in Lockstep

1. Open the run, then **Settings → Auto-tracking from the game**.
2. For your player choose **Lua script** and press **Set up a script connection**.
3. Note the three lines and click **DeSmuME** under "Download the script".

## 3. Put the three lines into the script

Open `lockstep-desmume.lua` in a text editor, replace the three lines near the top with Lockstep's and save it.

## 4. Run the script

1. Start DeSmuME and load your game.
2. **Tools → Lua Scripting → New Lua Script Window**.
3. **Browse**, pick `lockstep-desmume.lua`, then **Run**.
4. The window prints **[Lockstep] connected to Lockstep**.

If it says `module 'socket' not found`, LuaSocket is missing or in the wrong architecture (step 1).

:::note[Docker and firewalls]
The script connects to Lockstep on TCP port **55356**. With Docker, publish it from the container; on Windows, allow it in the firewall of the computer running Lockstep.
:::
