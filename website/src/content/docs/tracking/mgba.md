---
title: mGBA
description: Step by step, connect mGBA to Lockstep with the Lua script (Gen 3).
sidebar:
  order: 3
---

mGBA (version 0.10 or newer) runs a small Lua script that connects to Lockstep and sends the game's memory when Lockstep asks for it. It works for Ruby, Sapphire, Emerald, FireRed and LeafGreen.

## 1. Set up the connection in Lockstep

1. Open the run, then **Settings → Auto-tracking from the game**.
2. For your player choose **Lua script** and press **Set up a script connection**.
3. The page shows a pairing code and three lines, for example:

   ```lua
   local LOCKSTEP_HOST = "192.168.1.20"
   local LOCKSTEP_PORT = 55356
   local PAIR_CODE = "K7M2QX9A"
   ```

4. Click **mGBA** under "Download the script".

## 2. Put the three lines into the script

Open `lockstep-mgba.lua` in any text editor and replace the three lines near the top with the ones Lockstep showed. Save the file somewhere you will find it again.

`LOCKSTEP_HOST` is the computer running Lockstep: `127.0.0.1` if mGBA runs on the same computer, otherwise its address on your home network.

## 3. Load the script in mGBA

1. Start mGBA and load your game.
2. **Tools → Scripting…** opens the scripting window.
3. **File → Load script…** and pick `lockstep-mgba.lua`.
4. The window's log says **[Lockstep] connected to Lockstep**.

Back in Lockstep the settings page shows the recognised game. From now on catches, evolutions, nicknames, the team and badges are entered by themselves.

:::tip
mGBA remembers recent scripts under **File → Load recent script**, so after the first time it is two clicks.
:::

:::note[Docker and firewalls]
The script connects to Lockstep on TCP port **55356**. With Docker, publish it from the container (the included `docker-compose.yml` does). On Windows, allow it in the firewall of the computer running Lockstep when asked.
:::
