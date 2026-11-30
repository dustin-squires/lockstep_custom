---
title: Fehlersuche
description: Was die Zustandszeile der Übernahme bedeutet, und was zu tun ist.
sidebar:
  order: 6
---

Die Einstellungsseite (**Einstellungen → Aus dem Spiel übernehmen**) zeigt pro Spieler eine Zustandszeile.

| Zustand | Was zu tun ist |
|---|---|
| Keine Antwort von RetroArch | Die Netzwerk-Befehle sind aus (siehe [RetroArch](../retroarch/)), Adresse oder Port stimmen nicht, oder eine Firewall blockiert UDP 55355. |
| Das Skript im Emulator ist nicht verbunden | Das Skript im Emulator laden; seine drei Zeilen prüfen; TCP 55356 muss offen und mit Docker freigegeben sein. |
| In RetroArch läuft kein Spiel | Das Spiel im Emulator laden. |
| Dieses Spiel kennt die Übernahme nicht | Nur Spiele der Generationen 3 und 4 und die Hacks aus der [Übersicht](../overview/) werden unterstützt. |
| Ein anderes Spiel als in diesem Run | Das Spiel im Emulator passt nicht zum Run. Den richtigen Run öffnen oder das richtige Spiel laden. |
| Das Team wurde nicht gefunden | Einen Spielstand laden, in dem mindestens ein Pokémon im Team ist. |

## Etwas steht auf der falschen Route

Im Tab Encounter wie jeden anderen Eintrag ändern. Ein Hinweis mit Routenwahl erscheint, wenn ein Ort mehrere Routen hat oder die Route schon belegt ist; dort die richtige wählen.

## Ein Pokémon war besiegt und wurde wiederbelebt

Der Hinweis auf den Tod verschwindet von selbst, sobald seine KP zurück sind. Als tot markiert wird ein Pokémon nur, wenn du den Hinweis bestätigst.

## Ich habe einen älteren Spielstand geladen

Gelöscht wird nichts. Pokémon, die es im Spiel nicht mehr gibt, bleiben in Lockstep; entferne sie bei Bedarf von Hand.

## Abschalten

Für RetroArch **Übernehmen** abwählen, oder auf der Einstellungsseite **Entfernen** drücken. Wer Lockstep betreibt, kann die Übernahme für die ganze Installation mit `LOCKSTEP_SYNC=off` abschalten.
