---
title: RetroArch
description: Schritt für Schritt RetroArch mit Lockstep verbinden (Gen 3 und Gen 4).
sidebar:
  order: 2
---

RetroArch braucht kein Skript: Lockstep fragt den Speicher des Spiels über die **Netzwerk-Befehle** ab.

## 1. Den Kern installieren

In RetroArch: **Hauptmenü → Online-Aktualisierung → Kern-Downloader**, dann

- **Nintendo - Game Boy Advance (mGBA)** für Rubin, Saphir, Smaragd, Feuerrot und Blattgrün,
- **Nintendo - DS (melonDS DS)** für Diamant, Perl, Platin, HeartGold, SoulSilver und ihre Hacks.

## 2. Netzwerk-Befehle einschalten

1. **Einstellungen → Benutzeroberfläche → Erweiterte Einstellungen anzeigen**: an.
2. **Einstellungen → Netzwerk → Netzwerk-Befehle**: an. **Port für Netzwerk-Befehle** auf `55355` lassen.
3. RetroArch einmal neu starten, damit die Einstellung greift.

## 3. Das Spiel laden

**Kern laden** mit dem Kern aus Schritt 1, dann **Inhalt laden** mit deinem Spiel. Einen Spielstand laden, in dem mindestens ein Pokémon im Team ist.

## 4. Lockstep verbinden

1. In Lockstep den Run öffnen, dann **Einstellungen → Aus dem Spiel übernehmen**.
2. Für deinen Spieler **RetroArch** wählen.
3. Die Adresse des Geräts mit RetroArch eintragen: `127.0.0.1`, wenn es derselbe Rechner wie Lockstep ist, sonst seine Adresse im Heimnetz (zum Beispiel `192.168.1.30`). Port `55355`.
4. **Verbindung testen** drücken. Die Antwort nennt dein Spiel, zum Beispiel „Feuerrot/Blattgrün (DE)“.
5. **Speichern**. Die Zeile darunter zeigt, wann das Spiel zuletzt gelesen wurde.

Bei einem SoulLink macht das jeder Spieler für sein eigenes Gerät.

:::note[Docker]
Lockstep in Docker erreicht RetroArch über UDP. Ein Gerät im Heimnetz funktioniert so; läuft RetroArch auf dem Docker-Rechner selbst, dessen Adresse im Heimnetz eintragen.
:::

Die Menünamen können je nach RetroArch-Version und Sprache leicht abweichen.
