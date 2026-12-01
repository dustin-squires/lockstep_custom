---
title: DeSmuME
description: Collegare DeSmuME a Lockstep con lo script Lua (Gen 4, Windows, sperimentale).
sidebar:
  order: 5
---

:::caution[Sperimentale]
Il percorso con DeSmuME non è ancora stato verificato con un gioco reale. RetroArch con melonDS DS e BizHawk sono collaudati per i giochi DS e più semplici da configurare.
:::

DeSmuME su Windows può eseguire script Lua, ma il suo Lua non dispone di funzioni di rete proprie. Con **LuaSocket** lo script di Lockstep si collega come con gli altri emulatori. Copre Diamante, Perla, Platino, Oro HeartGold, Argento SoulSilver e i loro hack.

## 1. Prepara DeSmuME

DeSmuME ha bisogno di due cose accanto a `DeSmuME.exe`, entrambe per **Lua 5.1** e della **stessa architettura** del tuo DeSmuME (32-bit x86 o 64-bit x64):

1. `lua51.dll`, necessaria a DeSmuME per qualsiasi script Lua.
2. LuaSocket per Lua 5.1: la cartella `socket` con `core.dll`, e `socket.lua`.

Lockstep non distribuisce questi file. Se altri script Lua funzionano già nel tuo DeSmuME, il primo punto è già a posto.

## 2. Ottieni lo script da Lockstep

1. Apri la run, poi **Impostazioni → Tracciamento automatico dal gioco**.
2. Scegli **Script Lua** per il tuo giocatore e premi **Configura una connessione via script**.
3. Controlla l'**indirizzo del computer con Lockstep** (un indirizzo IP nella rete locale o su Tailscale, `127.0.0.1` sullo stesso computer).
4. Clicca su **DeSmuME**: lo script già compilato, come `lockstep-desmume-<CODE>.lua`.

## 3. Avvia lo script

1. Avvia DeSmuME e carica il tuo gioco.
2. **Tools → Lua Scripting → New Lua Script Window**.
3. **Browse**, scegli il file scaricato, poi **Run**.
4. La finestra mostra **[Lockstep] connected to Lockstep**.

Se dice `module 'socket' not found`, manca LuaSocket o ha l'architettura sbagliata (passo 1).

:::note[Docker e firewall]
Lo script si collega a Lockstep sulla porta TCP **55356**. Con Docker la porta deve essere pubblicata dal container; su Windows, consenti la porta nel firewall del computer che esegue Lockstep.
:::
