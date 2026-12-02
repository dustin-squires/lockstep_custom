---
title: FAQ
description: Kurze Antworten auf die häufigsten Fragen.
sidebar:
  order: 2
---

## Kostet Lockstep etwas?

Nein. Es ist kostenlos, Open Source unter der GNU AGPL v3 und ein nicht kommerzielles Fanprojekt.

## Wo liegen meine Runs?

Auf dem Rechner, auf dem Lockstep läuft, in einer Datenbankdatei. Nichts wird irgendwohin geschickt. Auf der [öffentlichen Instanz](../../start/online/) liegen sie in deren Datenbank in der EU. **Einstellungen → Backup & Import** speichert eine Kopie als Datei.

## Müssen meine Freunde etwas installieren?

Nein. Einer betreibt Lockstep; alle anderen öffnen den Link des Runs im Browser im selben Netzwerk. Um übers Internet zu spielen, macht der Betreiber Lockstep von außen erreichbar (zum Beispiel über ein VPN wie Tailscale oder einen Reverse Proxy mit HTTPS).

## Geht es auch ohne Installation?

Ja. [lockstep-demo.vercel.app](https://lockstep-demo.vercel.app/) ist ein öffentliches Lockstep für alle: Run anlegen und den Link teilen. Es ist ein Experiment, gut zum Ausprobieren; für deine echten Runs installiere Lockstep selbst. Auto-Tracking aus dem Spiel und eigene Spiele importieren gehen nur mit einer eigenen Installation. Siehe [Online nutzen](../../start/online/).

## Geht es auf dem Handy?

Ja, im Browser. Mit HTTPS lässt es sich auch als App auf den Startbildschirm legen:

- **Android:** in Chrome über das Menü (⋮) → *App installieren*. Edge, Samsung Internet und Firefox bieten das ebenfalls an.
- **iPhone und iPad:** in Safari über *Teilen* → *Zum Home-Bildschirm*. Seit iOS 16.4 geht das auch in Chrome, Edge und Firefox über deren Teilen-Menü.

## Kann ich es ohne Installation ausprobieren?

Ja, sobald die öffentliche Demo online ist: Der Knopf „Demo ausprobieren“ auf der Startseite gibt dir für einen Tag eine eigene Kopie eines Beispielruns (Feuerrot, Radical Red oder Infinite Fusion).

## Kann Lockstep mein Spiel auslesen?

Bei Spielen der Generationen 3 und 4 ja: aus RetroArch, mGBA, BizHawk oder DeSmuME. Siehe [Aus dem Spiel übernehmen](../../tracking/overview/).

## Setzt Lockstep die Regeln durch?

Nein. Die Regel-Schalter warnen nur und entscheiden, was die App zeigt. Sie verweigert nie das Speichern wegen einer Regel: Eure Gruppe entscheidet.

## Warum sehe ich die wilden Pokémon und Trainer eines Orts nicht?

Sie erscheinen nur in einem Run ohne Randomizer. Beantworte die Frage beim Anlegen des Runs oder ändere sie im Tab Regeln. Manche Spiele führen nur die Level-Cap-Kämpfe; siehe [bekannte Grenzen](../limitations/).

## Mein Spiel fehlt

Importier es als eigenes Spielpaket: **Neuer Run → Eigenes Spiel importieren**. Siehe [Spiele und Spielpakete](../../app/game-packs/).

## Gibt es meine Sprache?

Deutsch, Englisch, Französisch, Spanisch und Italienisch. Die Oberflächentexte auf Französisch, Spanisch und Italienisch sind maschinell übersetzt; Pokémon und die Ortsnamen der offiziellen Spiele sind in jeder Sprache offiziell.

## Woher kommen die Pokémon-Bilder?

Lockstep lädt sie beim ersten Start aus der Sprite-Sammlung von PokéAPI herunter. Sie sind nie Teil des Programms selbst.

Runs in **Pokémon Infinite Fusion** zeigen stattdessen die Sprites der Community des Spiels: die handgezeichnete Fusion oder, wo noch niemand diese Fusion gezeichnet hat, das generierte Bild. Dein Browser lädt sie direkt vom Sprite-Server der Community; Lockstep speichert sie nicht.

## Ich habe einen Fehler gefunden oder eine Idee

Öffne ein Issue auf [GitHub](https://github.com/smiei/lockstep/issues), oder nutze **Einstellungen → Fehler melden / Feature wünschen**.
