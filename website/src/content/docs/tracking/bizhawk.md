---
title: BizHawk
description: Step by step, connect BizHawk to Lockstep with the Lua script (Gen 3 and Gen 4).
sidebar:
  order: 4
---

BizHawk (version 2.9 or newer) runs a Lua script that connects to Lockstep. It covers both GBA games (Ruby to LeafGreen, on BizHawk's mGBA core) and DS games (Diamond to SoulSilver and their hacks, on its melonDS core).

## 1. Set up the connection in Lockstep

1. Open the run, then **Settings → Auto-tracking from the game**.
2. For your player choose **Lua script** and press **Set up a script connection**.
3. Note the three lines the page shows and click **BizHawk** under "Download the script".

## 2. Put the three lines into the script

Open `lockstep-bizhawk.lua` in a text editor and replace the three lines near the top with Lockstep's. Save it.

`LOCKSTEP_HOST` must be an **IP address**, not a name: `127.0.0.1` if BizHawk runs on the same computer as Lockstep, otherwise the address on your home network, for example `192.168.1.20`.

## 3. Load the script in BizHawk

1. Start BizHawk (EmuHawk) and load your game.
2. **Tools → Lua Console**.
3. **Script → Open Script…** and pick `lockstep-bizhawk.lua`.
4. The console says **[Lockstep] connected to Lockstep**.

Lockstep's settings page then shows the recognised game.

:::tip
The Lua Console remembers recently opened scripts, so after the first time it is quick to start again.
:::

:::note[Docker and firewalls]
The script connects to Lockstep on TCP port **55356**. With Docker, publish it from the container; on Windows, allow it in the firewall of the computer running Lockstep.
:::
