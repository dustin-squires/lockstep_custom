---
title: DeSmuME
description: Conectar DeSmuME a Lockstep con el script Lua (Gen 4, Windows, experimental).
sidebar:
  order: 5
---

:::caution[Experimental]
La vía de DeSmuME todavía no se ha probado con un juego real. RetroArch con melonDS DS y BizHawk están probados para juegos de DS y son más fáciles de configurar.
:::

DeSmuME en Windows puede ejecutar scripts Lua, pero su Lua no trae funciones de red propias. Con **LuaSocket**, el script de Lockstep se conecta igual que en los demás emuladores. Cubre Diamante, Perla, Platino, Oro HeartGold, Plata SoulSilver y sus hacks.

## 1. Prepara DeSmuME

DeSmuME necesita dos cosas junto a `DeSmuME.exe`, ambas para **Lua 5.1** y con la **misma arquitectura** que tu DeSmuME (32 bits x86 o 64 bits x64):

1. `lua51.dll`, que DeSmuME necesita para cualquier script Lua.
2. LuaSocket para Lua 5.1: la carpeta `socket` con `core.dll`, y `socket.lua`.

Lockstep no incluye estos archivos. Si ya te funcionan otros scripts Lua en DeSmuME, el primer punto está hecho.

## 2. Consigue el script desde Lockstep

1. Abre el run y entra en **Ajustes → Seguimiento automático desde el juego**.
2. Elige **Script Lua** para tu jugador y pulsa **Configurar una conexión por script**.
3. Comprueba la **dirección del ordenador con Lockstep** (una dirección IP en tu red local o en Tailscale, o `127.0.0.1` en el mismo ordenador).
4. Haz clic en **DeSmuME**: el script, ya rellenado, como `lockstep-desmume-<CODE>.lua`.

## 3. Inicia el script

1. Abre DeSmuME y carga tu juego.
2. **Tools → Lua Scripting → New Lua Script Window**.
3. **Browse**, elige el archivo descargado y pulsa **Run**.
4. La ventana muestra **[Lockstep] connected to Lockstep**.

Si dice `module 'socket' not found`, falta LuaSocket o tiene la arquitectura equivocada (paso 1).

:::note[Docker y cortafuegos]
El script se conecta a Lockstep por el puerto TCP **55356**. Con Docker, el puerto debe estar publicado desde el contenedor; en Windows, permite el puerto en el cortafuegos del ordenador que ejecuta Lockstep.
:::
