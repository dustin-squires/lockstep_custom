---
title: mGBA
description: Connecting mGBA to Lockstep with the Lua script, step by step (Gen 3).
sidebar:
  order: 3
---

mGBA (0.10 or newer) runs a small Lua script that connects to Lockstep and sends the game's memory when Lockstep asks for it. It works for Ruby, Sapphire, Emerald, FireRed and LeafGreen.

## 1. Get the script from Lockstep

1. Open the run, then **Settings → Auto-tracking from the game**.
2. Choose **Lua script** for your player and press **Set up a script connection**.
3. Check the **address of the computer running Lockstep**: `127.0.0.1` if mGBA runs on the same computer, otherwise its IP address in your home network or on Tailscale. A name (such as a Cloudflare address) does not work; the page points it out.
4. Click **mGBA**. The script comes filled in, with the address, port and your pairing code, as `lockstep-mgba-<CODE>.lua`.

## 2. Load the script in mGBA

1. Start mGBA and load your game.
2. **Tools → Scripting…** opens the scripting window.
3. In the scripting window, **File → Load script…** and pick the downloaded file.
4. The window's log says **[Lockstep] connected to Lockstep**. Nothing else is needed; the input line at the bottom is not.

The settings page in Lockstep then shows the game it found. From now on catches, evolutions, nicknames, the team and badges fill themselves in.

:::tip
mGBA remembers recently loaded scripts in the scripting window, so next time it takes two clicks. After **Make a new code** in Lockstep, download the script again; the code in the file name tells you which file belongs to which run.
:::

:::note[Docker and firewall]
The script connects to Lockstep over TCP port **55356**. With Docker the port must be published from the container (the bundled `docker-compose.yml` does that). On Windows, allow the port in the firewall of the computer running Lockstep when it asks.
:::

If the script cannot find Lockstep, it waits longer after each try (up to a minute) so the game does not stall. Menu names can differ slightly between mGBA versions and languages.
