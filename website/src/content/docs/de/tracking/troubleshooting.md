---
title: Fehlersuche
description: Was die Zustandszeile der Übernahme bedeutet, und was zu tun ist.
sidebar:
  order: 6
---

Die Einstellungsseite (**Einstellungen → Aus dem Spiel übernehmen**) zeigt pro Spieler eine Zustandszeile.

| Zustand | Was zu tun ist |
|---|---|
| Keine Antwort von RetroArch | Die Netzwerkbefehle sind aus (siehe [RetroArch](../retroarch/)), es ist der Netzwerkspiel-Port statt `55355` eingestellt, Adresse oder Port stimmen nicht, oder eine Firewall blockiert UDP 55355. |
| Das Skript im Emulator ist nicht verbunden | Das Skript im Emulator laden. Die Adresse muss eine IP im Heimnetz oder bei Tailscale sein (kein Domainname). TCP 55356 muss offen und mit Docker freigegeben sein. Bei BizHawk: über den Starter öffnen und die Lua Console offen lassen. |
| In RetroArch läuft kein Spiel | Das Spiel im Emulator laden. |
| Dieses Spiel kennt die Übernahme nicht | Nur Spiele der Generationen 3 und 4 und die Hacks aus der [Übersicht](../overview/) werden unterstützt. Bei GBA in RetroArch den Kern mGBA nehmen. |
| Ein anderes Spiel als in diesem Run | Das Spiel im Emulator passt nicht zum Run. Den richtigen Run öffnen oder das richtige Spiel laden. Ein anderer Run, der dasselbe RetroArch abfragt, meldet das auch; dort die Verbindung entfernen. |
| Das Team wurde nicht gefunden | Bis zum ersten eigenen Pokémon spielen; vorher gibt es kein Team. |

## Der Orden wird nicht abgehakt

In Generation 3 findet Lockstep die Orden über den Spielstand im Speicher, den es erst gibt, wenn du **einmal gespeichert** hast. Danach kommen sie innerhalb einer Minute. Bei HeartGold und SoulSilver werden nur die acht Johto-Orden erkannt, die Kanto-Arenen bleiben Handarbeit. Ist **Orden: Nur als Vorschlag** eingestellt, erscheint statt des Häkchens eine Meldung zum Abhaken.

## Das Skript findet Lockstep nicht

- Die Adresse im Skript ist ein Name (etwa die Adresse, unter der du Lockstep im Browser öffnest, über Cloudflare): Auf der Einstellungsseite die **IP-Adresse** des Rechners mit Lockstep eintragen und das Skript neu herunterladen.
- Eine ältere Datei mit einem anderen Code geladen: Der Code steht im Dateinamen (`lockstep-mgba-<CODE>.lua`) und muss zu dem auf der Einstellungsseite passen.
- BizHawk meldet „BizHawk was started without Lockstep's settings“: BizHawk über `lockstep-bizhawk-start.bat` öffnen.

Ein Skript ohne Verbindung wartet nach jedem Versuch länger, bis zu einer Minute, das Spiel läuft dazwischen normal.

## Etwas steht auf der falschen Route

Im Tab Encounter wie jeden anderen Eintrag ändern. Eine Meldung mit Routenwahl erscheint, wenn ein Ort mehrere Routen hat, die Route schon belegt ist oder du dasselbe Pokémon von Hand auf einer anderen Route eingetragen hast; dort die richtige wählen oder verwerfen.

## Ein Pokémon war besiegt und wurde wiederbelebt

Die Meldung zum Tod verschwindet von selbst, sobald seine KP zurück sind. Als tot markiert wird ein Pokémon nur, wenn du die Meldung bestätigst, außer **Tode: Automatisch** ist eingestellt.

## Eine Meldung soll nicht wiederkommen

**Verwerfen** merkt sich Lockstep. Dieselbe Meldung kommt erst wieder, wenn sich die Lage geändert hat, etwa ein Pokémon nach dem Wiederbeleben erneut auf 0 KP fällt.

## Ich habe einen älteren Spielstand geladen

Gelöscht wird nichts. Pokémon, die es im Spiel nicht mehr gibt, bleiben in Lockstep; entferne sie bei Bedarf von Hand.

## Abschalten

Für RetroArch **Übernehmen** abwählen, oder auf der Einstellungsseite **Entfernen** drücken. Einzelne Arten von Änderungen schaltest du unter **Was übernommen wird** ab. Wer Lockstep betreibt, kann die Übernahme für die ganze Installation mit `LOCKSTEP_SYNC=off` abschalten.
