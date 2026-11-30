---
title: BizHawk
description: Schritt für Schritt BizHawk mit dem Lua-Skript an Lockstep anbinden (Gen 3 und Gen 4).
sidebar:
  order: 4
---

BizHawk (ab Version 2.9) führt ein Lua-Skript aus, das sich mit Lockstep verbindet. Es deckt GBA-Spiele (Rubin bis Blattgrün, mit BizHawks mGBA-Kern) und DS-Spiele (Diamant bis SoulSilver und ihre Hacks, mit dem melonDS-Kern) ab.

## 1. Die Verbindung in Lockstep einrichten

1. Den Run öffnen, dann **Einstellungen → Aus dem Spiel übernehmen**.
2. Für deinen Spieler **Lua-Skript** wählen und **Skript-Verbindung einrichten** drücken.
3. Die drei angezeigten Zeilen notieren und unter „Skript herunterladen“ auf **BizHawk** klicken.

## 2. Die drei Zeilen ins Skript eintragen

`lockstep-bizhawk.lua` in einem Texteditor öffnen, die drei Zeilen oben durch die aus Lockstep ersetzen und speichern.

`LOCKSTEP_HOST` muss eine **IP-Adresse** sein, kein Name: `127.0.0.1`, wenn BizHawk auf demselben Rechner wie Lockstep läuft, sonst die Adresse im Heimnetz, zum Beispiel `192.168.1.20`.

## 3. Das Skript in BizHawk laden

1. BizHawk (EmuHawk) starten und dein Spiel laden.
2. **Tools → Lua Console**.
3. **Script → Open Script…** und `lockstep-bizhawk.lua` wählen.
4. Die Konsole meldet **[Lockstep] connected to Lockstep**.

Die Einstellungsseite in Lockstep zeigt dann das erkannte Spiel.

:::tip
Die Lua Console merkt sich zuletzt geöffnete Skripte, beim nächsten Mal geht der Start schnell.
:::

:::note[Docker und Firewall]
Das Skript verbindet sich über TCP-Port **55356** mit Lockstep. Mit Docker muss der Port aus dem Container freigegeben sein; unter Windows den Port in der Firewall des Rechners mit Lockstep erlauben.
:::
