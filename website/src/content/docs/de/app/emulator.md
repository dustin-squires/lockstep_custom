---
title: Aus dem Spiel übernehmen
description: Lockstep liest das Spiel in RetroArch und füllt den Run selbst aus.
sidebar:
  order: 9
---

Bei einem selbst gehosteten Lockstep kann die App das Spiel lesen, das du in **RetroArch** spielst, und selbst eintragen, was passiert: Fänge, Entwicklungen, Spitznamen, das Team und die Orden. Tode schlägt sie nur vor, damit ein Beleber oder ein neu geladener Spielstand nie aus Versehen ein Pokémon tötet.

## Spiele

- **Generation 3:** Rubin, Saphir, Smaragd, Feuerrot, Blattgrün, mit dem RetroArch-Kern **mGBA**.
- **Generation 4:** Diamant, Perl, Platin, HeartGold, SoulSilver, Renegade Platinum, Sacred Gold, Storm Silver, mit dem Kern **melonDS DS**.

Jede westliche Sprachfassung funktioniert.

## Einrichten

1. In RetroArch die **Netzwerk-Befehle** einschalten (Einstellungen → Netzwerk, Port 55355).
2. Das Spiel mit dem passenden Kern laden.
3. In Lockstep den Run öffnen, dann **Einstellungen → Aus dem Spiel übernehmen**. Für jeden Spieler die Adresse seines Geräts eintragen (zum Beispiel `192.168.1.30`), **Verbindung testen**, dann **Speichern**.

Erlaubt sind nur Adressen dieses Rechners, des Heimnetzes und von Tailscale.

## Was passiert

- Ein **Fang**, dessen Ort genau zu einer freien Route passt, wird sofort eingetragen. Hat ein Ort mehrere Routen oder ist die Route belegt, fragt ein Hinweis über den Run-Seiten, welche Route es war.
- Dein **erstes Pokémon** kommt auf die Starter-Route; umherstreifende Legendäre und Geschenke auf ihren eigenen Static-Ort.
- **Entwicklungen** folgen dem Spiel, **Spitznamen** auch, außer du hast in Lockstep selbst einen eingetragen.
- Ein **Orden** hakt seinen Kampf auf der Reise ab.
- Ein Pokémon mit **0 KP** bringt einen Hinweis: *Als tot markieren* oder *Verwerfen*.
- Bei einem **SoulLink** folgt das gemeinsame Team den Spielen, sobald alle angeschlossenen Spieler dieselben Links im Team haben.
- Gelöscht wird nie etwas, auch nicht beim Laden eines älteren Spielstands.

Geflohene und besiegte Encounter, Rivalen und die Liga bleiben Handarbeit.

Mehr Details, Fehlersuche und die Umgebungsvariable zum Abschalten stehen in der [Dokumentation zur Übernahme](https://github.com/smiei/lockstep/blob/master/docs/auto-tracking.md) (Englisch).
