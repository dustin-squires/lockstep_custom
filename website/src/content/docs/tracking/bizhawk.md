---
title: BizHawk
description: Connecting BizHawk to Lockstep with the Lua script, step by step (Gen 3 and Gen 4).
sidebar:
  order: 4
---

BizHawk (2.9 or newer) runs a Lua script that connects to Lockstep. It covers GBA games (Ruby to LeafGreen) and DS games (Diamond to SoulSilver and their hacks).

## 1. Get the script and the starter from Lockstep

1. Open the run, then **Settings → Auto-tracking from the game**.
2. Choose **Lua script** for your player and press **Set up a script connection**.
3. Check the **address of the computer running Lockstep**. BizHawk needs an **IP address**: `127.0.0.1` on the same computer, otherwise the address in your home network or on Tailscale.
4. Click **BizHawk**: the script, filled in, as `lockstep-bizhawk-<CODE>.lua`.
5. Click **BizHawk starter (.bat)** and put the file in the BizHawk folder, next to `EmuHawk.exe`.

## 2. Open BizHawk with the starter

BizHawk sets up the connection only when it starts, with the address and port on the command line. So always start BizHawk **by double-clicking `lockstep-bizhawk-start.bat`**. On Linux or with your own shortcut: `EmuHawk.exe --socket_ip=<address> --socket_port=55356`.

## 3. Load the script

1. Load your game (**File → Open ROM**).
2. **Tools → Lua Console**.
3. **Script → Open Script…** and pick the downloaded file.
4. The console reports **[Lockstep] connected to Lockstep**.

**Keep the Lua Console open** (minimizing is fine): closing it stops the script.

If it says "BizHawk was started without Lockstep's settings", BizHawk was not opened with the starter: close BizHawk and start it again with the `.bat`.

:::tip
The Lua Console remembers recently opened scripts. After **Make a new code**, download the script again; the code in the file name tells you which file belongs to which run.
:::

:::note[Docker and firewall]
The script connects to Lockstep over TCP port **55356**. With Docker the port must be published from the container; on Windows, allow the port in the firewall of the computer running Lockstep.
:::
