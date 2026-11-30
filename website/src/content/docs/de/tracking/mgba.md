---
title: mGBA
description: Schritt für Schritt mGBA mit dem Lua-Skript an Lockstep anbinden (Gen 3).
sidebar:
  order: 3
---

mGBA (ab Version 0.10) führt ein kleines Lua-Skript aus, das sich mit Lockstep verbindet und den Speicher des Spiels schickt, wenn Lockstep danach fragt. Es funktioniert für Rubin, Saphir, Smaragd, Feuerrot und Blattgrün.

## 1. Die Verbindung in Lockstep einrichten

1. Den Run öffnen, dann **Einstellungen → Aus dem Spiel übernehmen**.
2. Für deinen Spieler **Lua-Skript** wählen und **Skript-Verbindung einrichten** drücken.
3. Die Seite zeigt einen Kopplungscode und drei Zeilen, zum Beispiel:

   ```lua
   local LOCKSTEP_HOST = "192.168.1.20"
   local LOCKSTEP_PORT = 55356
   local PAIR_CODE = "K7M2QX9A"
   ```

4. Unter „Skript herunterladen“ auf **mGBA** klicken.

## 2. Die drei Zeilen ins Skript eintragen

`lockstep-mgba.lua` in einem Texteditor öffnen und die drei Zeilen oben durch die aus Lockstep ersetzen. Die Datei an einem Ort speichern, an dem du sie wiederfindest.

`LOCKSTEP_HOST` ist der Rechner mit Lockstep: `127.0.0.1`, wenn mGBA auf demselben Rechner läuft, sonst seine Adresse im Heimnetz.

## 3. Das Skript in mGBA laden

1. mGBA starten und dein Spiel laden.
2. **Werkzeuge → Skripte…** öffnet das Skript-Fenster.
3. **Datei → Skript laden…** und `lockstep-mgba.lua` wählen.
4. Im Protokoll des Fensters steht **[Lockstep] connected to Lockstep**.

In Lockstep zeigt die Einstellungsseite dann das erkannte Spiel. Ab jetzt tragen sich Fänge, Entwicklungen, Spitznamen, Team und Orden von selbst ein.

:::tip
mGBA merkt sich zuletzt geladene Skripte unter **Datei → Zuletzt geladenes Skript**, beim nächsten Mal sind es zwei Klicks.
:::

:::note[Docker und Firewall]
Das Skript verbindet sich über TCP-Port **55356** mit Lockstep. Mit Docker muss der Port aus dem Container freigegeben sein (die mitgelieferte `docker-compose.yml` tut das). Unter Windows den Port in der Firewall des Rechners mit Lockstep erlauben, wenn sie fragt.
:::

Die Menünamen können je nach mGBA-Version und Sprache leicht abweichen.
