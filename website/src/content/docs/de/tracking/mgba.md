---
title: mGBA
description: Schritt für Schritt mGBA mit dem Lua-Skript an Lockstep anbinden (Gen 3).
sidebar:
  order: 3
---

mGBA (ab Version 0.10) führt ein kleines Lua-Skript aus, das sich mit Lockstep verbindet und den Speicher des Spiels schickt, wenn Lockstep danach fragt. Es funktioniert für Rubin, Saphir, Smaragd, Feuerrot und Blattgrün.

## 1. Das Skript in Lockstep holen

1. Den Run öffnen, dann **Einstellungen → Aus dem Spiel übernehmen**.
2. Für deinen Spieler **Lua-Skript** wählen und **Skript-Verbindung einrichten** drücken.
3. Die **Adresse des Rechners mit Lockstep** prüfen: `127.0.0.1`, wenn mGBA auf demselben Rechner läuft, sonst seine IP-Adresse im Heimnetz oder bei Tailscale. Ein Name (etwa eine Cloudflare-Adresse) funktioniert nicht, die Seite weist darauf hin.
4. Auf **mGBA** klicken. Das Skript kommt fertig ausgefüllt, mit Adresse, Port und deinem Kopplungscode, als `lockstep-mgba-<CODE>.lua`.

## 2. Das Skript in mGBA laden

1. mGBA starten und dein Spiel laden.
2. Im Menü **Werkzeuge** das Skript-Fenster öffnen (englisch: *Tools → Scripting…*).
3. Im Skript-Fenster **Datei → Skript laden…** und die heruntergeladene Datei wählen.
4. Im Protokoll des Fensters steht **[Lockstep] connected to Lockstep**. Mehr ist nicht nötig, das Eingabefeld unten mit „Abspielen“ brauchst du nicht.

In Lockstep zeigt die Einstellungsseite dann das erkannte Spiel. Ab jetzt tragen sich Fänge, Entwicklungen, Spitznamen, Team und Orden von selbst ein.

:::tip
mGBA merkt sich zuletzt geladene Skripte im Skript-Fenster, beim nächsten Mal sind es zwei Klicks. Nach **Neuen Code erzeugen** in Lockstep das Skript neu herunterladen; am Code im Dateinamen erkennst du, welche Datei zu welchem Run gehört.
:::

:::note[Docker und Firewall]
Das Skript verbindet sich über TCP-Port **55356** mit Lockstep. Mit Docker muss der Port aus dem Container freigegeben sein (die mitgelieferte `docker-compose.yml` tut das). Unter Windows den Port in der Firewall des Rechners mit Lockstep erlauben, wenn sie fragt.
:::

Findet das Skript Lockstep nicht, wartet es nach jedem Versuch länger (bis zu einer Minute), damit das Spiel nicht hängt. Die Menünamen können je nach mGBA-Version und Sprache leicht abweichen.
