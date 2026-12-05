---
title: Aus dem Spiel übernehmen
description: Lockstep liest das Spiel im Emulator und füllt den Run selbst aus.
sidebar:
  order: 1
---

Bei einem selbst gehosteten Lockstep kann die App das Spiel lesen, das du in **RetroArch**, **mGBA**, **BizHawk** oder **DeSmuME** spielst, und selbst eintragen, was passiert: Fänge, Entwicklungen, Spitznamen, das Team, die Orden und auf Wunsch Tode. Was sie selbst einträgt und was sie nur vorschlägt, stellst du pro Run ein.

Fürs Team liest sie außerdem die **Kampfwerte** jedes Pokémon (Attacken, Item, Wesen, Fähigkeit, IVs und EVs, Gen 3–5), die der Damage-Calc-Export im Team-Tab nutzt.

## Spiele

- **Generation 3:** Rubin, Saphir, Smaragd, Feuerrot, Blattgrün.
- **Generation 4:** Diamant, Perl, Platin, HeartGold, SoulSilver, Renegade Platinum, Sacred Gold, Storm Silver.
- **Generation 5** (geprüft mit Weiß in RetroArch; Schwarz 2, Weiß 2 und die Hacks noch nicht): Schwarz, Weiß, Schwarz 2, Weiß 2, Blaze Black, Volt White, Blaze Black 2 / Volt White 2 Redux.

Jede westliche Sprachfassung funktioniert, Lockstep sucht das Team über seine Prüfsummen statt über feste Adressen.

:::note[Im echten Spiel geprüft]
Feuerrot (englisch), Smaragd, HeartGold (auch randomisiert) und Platin (deutsch), über RetroArch, mGBA und BizHawk. Die übrigen Spiele teilen sich die Technik mit diesen, wurden aber noch nicht selbst durchgespielt. Bei den Orden von Rubin, Saphir und Smaragd, bei Diamant/Perl und bei den Hacks gilt das besonders. Läuft etwas nicht, bitte [ein Issue öffnen](https://github.com/smiei/lockstep/issues).
:::

## Einrichten

Wähle die Seite für deinen Emulator, jede dauert etwa fünf Minuten:

- [RetroArch](../retroarch/): Gen 3 bis 5, ohne Skript.
- [mGBA](../mgba/): Gen 3, mit dem Lua-Skript.
- [BizHawk](../bizhawk/): Gen 3 bis 5, mit dem Lua-Skript.
- [DeSmuME](../desmume/): Gen 4 und 5 unter Windows, mit dem Lua-Skript und LuaSocket (experimentell).

Wenn etwas nicht klappt: [Fehlersuche](../troubleshooting/).

## Mit Freunden über das Internet

Lockstep und die Emulatoren müssen sich direkt erreichen: RetroArch über UDP-Port **55355**, die Lua-Skripte über TCP-Port **55356**. Erlaubt sind nur Adressen dieses Rechners, des Heimnetzes und von **Tailscale**.

Spielt ihr nicht im selben Heimnetz, ist [Tailscale](https://tailscale.com/) der einfache Weg: Jeder Mitspieler tritt deinem Tailnet bei, dann trägst du seine Tailscale-Adresse (`100.x.x.x`) ein, oder sein Skript bekommt die Tailscale-Adresse deines Lockstep-Rechners. Ein Zugang über Cloudflare oder eine andere Domain reicht nicht, er reicht nur die Webseite durch, nicht diese Ports.

## Was übernommen wird

Auf **Einstellungen → Aus dem Spiel übernehmen** wählst du für den ganzen Run, was mit jeder Art von Änderung passiert:

| | Automatisch | Nur als Vorschlag | Gar nicht |
|---|---|---|---|
| **Fänge, Entwicklungen und Spitznamen** (Standard: automatisch) | wird eingetragen | ein neuer Fang erscheint als Meldung mit vorgewählter Route; Entwicklungen und Spitznamen eingetragener Pokémon folgen trotzdem dem Spiel | nichts |
| **Orden** (Standard: automatisch) | der Kampf wird auf der Reise abgehakt | eine Meldung zum Abhaken | nichts |
| **Tode** (Standard: nur als Vorschlag) | der Link stirbt sofort | eine Meldung mit Feld für die Todesursache | nichts |

Tode automatisch einzutragen ist möglich, aber ein Pokémon mit 0 KP gilt dann sofort als tot, auch wenn du es danach wiederbelebst oder einen älteren Spielstand lädst.

## Was passiert

- Ein **Fang**, dessen Ort genau zu einer freien Route passt, wird eingetragen. Hat ein Ort mehrere Routen oder ist die Route belegt, fragt eine Meldung über den Run-Seiten, welche Route es war. In einem randomisierten Spiel passiert das öfter, weil die Art nicht mehr verrät, welcher Eintrag eines Ortes gemeint ist.
- Dein **erstes Pokémon** kommt auf die Starter-Route; umherstreifende Legendäre, Geschenke, Fossilien und Geschenk-Eier auf ihren eigenen Static-Ort.
- **Entwicklungen** folgen dem Spiel, **Spitznamen** auch, außer du hast in Lockstep selbst einen eingetragen.
- Ein **Orden** hakt seinen Kampf auf der Reise ab, ohne dass du vorher speichern musst. In Generation 3 werden auch gewonnene Kämpfe gegen **Rivalen, Schurken und die Liga** abgehakt (sie folgen der Einstellung *Orden*).
- Ein **laufender Kampf** erscheint in [Kampf & Fang](../../app/battle/): Art, Level, KP und Status des Gegners, mit einem Klick übernehmbar.
- Ein Pokémon mit **0 KP** bringt eine Meldung: *Als tot markieren* (mit optionaler Todesursache) oder *Verwerfen*.
- Was du **im PC ablegst**, verlässt das Team in Lockstep; was du herausholst, kommt dazu. Bei einem **SoulLink** folgt das gemeinsame Team den Spielen, sobald alle angeschlossenen Spieler dieselben Links im Team haben.
- Eine **verworfene Meldung** bleibt verworfen. Ein Tod wird erst wieder gemeldet, wenn das Pokémon zwischendurch wieder KP hatte.
- Gelöscht wird nie etwas, auch nicht beim Laden eines älteren Spielstands.

**Mitten im Run einschalten:** Was du vorher von Hand eingetragen hast, ordnet Lockstep den Pokémon im Spiel zu, statt sie doppelt anzulegen; deine eigenen Spitznamen bleiben. Steht ein Pokémon bei dir auf einer anderen Route, als das Spiel sagt, kommt eine Meldung statt eines zweiten Eintrags.

Handarbeit bleiben: geflohene und besiegte Encounter, in Generation 4 Rivalen, Schurken und die Liga, und in HeartGold/SoulSilver die acht Kanto-Arenen.

Mehr Details und die Umgebungsvariable zum Abschalten stehen in der [Dokumentation zur Übernahme](https://github.com/smiei/lockstep/blob/master/docs/auto-tracking.md) (Englisch).
