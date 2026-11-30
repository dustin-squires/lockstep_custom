---
title: DeSmuME
description: DeSmuME mit dem Lua-Skript an Lockstep anbinden (Gen 4, Windows, experimentell).
sidebar:
  order: 5
---

:::caution[Experimentell]
Der Weg über DeSmuME ist noch nicht mit einem echten Spiel geprüft. RetroArch mit melonDS DS und BizHawk sind für DS-Spiele erprobt und einfacher einzurichten.
:::

DeSmuME unter Windows kann Lua-Skripte ausführen, sein Lua hat aber keine eigene Netzwerk-Unterstützung. Mit **LuaSocket** verbindet sich das Lockstep-Skript wie bei den anderen Emulatoren. Es deckt Diamant, Perl, Platin, HeartGold, SoulSilver und ihre Hacks ab.

## 1. DeSmuME vorbereiten

DeSmuME braucht zwei Dinge neben `DeSmuME.exe`, beide für **Lua 5.1** und in **derselben Architektur** wie dein DeSmuME (32-Bit x86 oder 64-Bit x64):

1. `lua51.dll`, die DeSmuME für jedes Lua-Skript braucht.
2. LuaSocket für Lua 5.1: den Ordner `socket` mit `core.dll` sowie `socket.lua`.

Lockstep liefert diese Dateien nicht mit. Laufen in deinem DeSmuME schon andere Lua-Skripte, ist der erste Punkt erledigt.

## 2. Das Skript in Lockstep holen

1. Den Run öffnen, dann **Einstellungen → Aus dem Spiel übernehmen**.
2. Für deinen Spieler **Lua-Skript** wählen und **Skript-Verbindung einrichten** drücken.
3. Die **Adresse des Rechners mit Lockstep** prüfen (IP-Adresse im Heimnetz oder bei Tailscale, `127.0.0.1` auf demselben Rechner).
4. Auf **DeSmuME** klicken: das Skript, fertig ausgefüllt, als `lockstep-desmume-<CODE>.lua`.

## 3. Das Skript starten

1. DeSmuME starten und dein Spiel laden.
2. **Tools → Lua Scripting → New Lua Script Window**.
3. **Browse**, die heruntergeladene Datei wählen, dann **Run**.
4. Das Fenster zeigt **[Lockstep] connected to Lockstep**.

Steht dort `module 'socket' not found`, fehlt LuaSocket oder hat die falsche Architektur (Schritt 1).

:::note[Docker und Firewall]
Das Skript verbindet sich über TCP-Port **55356** mit Lockstep. Mit Docker muss der Port aus dem Container freigegeben sein; unter Windows den Port in der Firewall des Rechners mit Lockstep erlauben.
:::
