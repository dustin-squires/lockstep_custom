---
title: RetroArch
description: Schritt für Schritt RetroArch mit Lockstep verbinden (Gen 3 und Gen 4).
sidebar:
  order: 2
---

RetroArch braucht kein Skript: Lockstep fragt den Speicher des Spiels über die **Netzwerkbefehle** ab.

## 1. Den Kern installieren

In RetroArch: **Hauptmenü → Online-Aktualisierung → Kern-Downloader**, dann

- **Nintendo - Game Boy Advance (mGBA)** für Rubin, Saphir, Smaragd, Feuerrot und Blattgrün,
- **Nintendo - DS (melonDS DS)** für Diamant, Perl, Platin, HeartGold, SoulSilver, Schwarz, Weiß, Schwarz 2, Weiß 2 und ihre Hacks. Lass ihn im DS-Modus laufen (Kernoption *Console Mode*: DS), nicht im DSi-Modus, auch bei einer Spieldatei mit „NDSi Enhanced“.

## 2. Netzwerkbefehle einschalten

1. **Einstellungen → Benutzeroberfläche → Erweiterte Einstellungen anzeigen**: an. Ohne das fehlen die Netzwerkbefehle im Menü.
2. **Einstellungen → Netzwerk**: weit nach unten scrollen, unter den Einstellungen fürs Netzwerkspiel stehen **Netzwerkbefehle**: an, und der **Port für Netzwerkbefehle**: `55355`.
3. RetroArch einmal neu starten, damit die Einstellung greift.

:::caution[Nicht der Netzwerkspiel-Port]
Oben im selben Menü steht ein **Netzwerkspiel-TCP/UDP-Port** (`55435`). Der ist fürs gemeinsame Spielen übers Netz und hier nicht gemeint.
:::

## 3. Das Spiel laden

**Kern laden** mit dem Kern aus Schritt 1, dann **Inhalt laden** mit deinem Spiel.

## 4. Lockstep verbinden

1. In Lockstep den Run öffnen, dann **Einstellungen → Aus dem Spiel übernehmen**.
2. Für deinen Spieler **RetroArch** wählen.
3. Die Adresse des Geräts mit RetroArch eintragen: `127.0.0.1`, wenn es derselbe Rechner wie Lockstep ist, sonst seine Adresse im Heimnetz (zum Beispiel `192.168.1.30`) oder bei Tailscale. Port `55355`. Lockstep in Docker auf demselben Rechner: `host.docker.internal` statt `127.0.0.1`, das wäre der Container selbst.
4. **Verbindung testen** drücken. Die Antwort nennt dein Spiel, zum Beispiel „Feuerrot/Blattgrün (DE)“. Das geht schon im Titelbildschirm.
5. **Speichern**. Die Zeile darunter zeigt, wann das Spiel zuletzt gelesen wurde.

Ab jetzt reicht es, RetroArch mit dem Spiel zu starten; Lockstep fragt alle paar Sekunden nach. Bei einem SoulLink macht das jeder Spieler für sein eigenes Gerät.

:::note[Docker]
Lockstep in Docker erreicht RetroArch über UDP. Ein Gerät im Heimnetz funktioniert so; läuft RetroArch auf dem Docker-Rechner selbst, dessen Adresse im Heimnetz eintragen.
:::

Die Menünamen können je nach RetroArch-Version und Sprache leicht abweichen.
