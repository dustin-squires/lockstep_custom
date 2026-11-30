---
title: Stream-Overlay
description: Den Run live in OBS zeigen, für einen bis drei Spieler.
sidebar:
  order: 8
---

Lockstep kann einen Run live im Stream zeigen: das **Team**, den **Friedhof** mit einem Todeszähler pro Spieler, die **Orden** mit dem nächsten Kampf, **Zähler** und ein Paar **Run / Best**. Jeder Baustein sitzt auf einer eigenen grünen Karte auf einer sonst durchsichtigen Seite, so ist er über jedem Spielbild lesbar.

## Einrichten

1. Öffne den Run, dann **Einstellungen → Stream-Overlay**.
2. Drück **Overlay-Link erstellen**. Der Link zeigt den Run nur *an* und funktioniert ohne Anmeldung; bearbeiten kann damit niemand. **Neuen Link erzeugen** ersetzt ihn, und der alte funktioniert sofort nicht mehr.
3. Wähle Bausteine, Spieler, Anordnung (nebeneinander oder untereinander), Größe und Sprache. Die Vorschau zeigt genau, was der Link zeigt.
4. Leg in OBS eine Quelle **Browser** an und trag den Link als URL ein.

**Eine Quelle pro Baustein** passt für die meisten Layouts am besten: Bau für jeden Baustein einen eigenen Link und platzier jeden frei, zum Beispiel die Orden in der Mitte und den Todeszähler jedes Spielers neben seiner Kamera. Eine Quelle mit allen Bausteinen geht auch.

**Run und Best** sind zwei Zahlen, die du auf derselben Seite einträgst; leer bleiben sie unsichtbar.

## Schritt für Schritt in OBS

1. In OBS die Szene wählen und unter *Quellen* auf **+** drücken, dann **Browser**.
2. Einen Namen vergeben, zum Beispiel „Lockstep Orden“, und **OK** drücken.
3. Den Overlay-Link bei **URL** einfügen. **Breite** und **Höhe** setzen: die ganze Szene (1920 × 1080) für eine Quelle mit allem, oder ungefähr die Größe des Bausteins für einen einzelnen.
4. „Benutzerdefinierte Bildrate“ aus lassen und **Browser aktualisieren, wenn Szene aktiv wird** anhaken, wenn du oft die Szene wechselst.
5. **OK** drücken und die Quelle in der Vorschau verschieben und skalieren.

## Beispiel-Layouts

**Zwei Spieler nebeneinander** (zwei Spielbildschirme, zwei Kameras):

| Baustein | Link-Einstellungen | Wo |
|---|---|---|
| Team | Baustein *Team*, Anordnung *Untereinander* | als Spalte zwischen den beiden Spielbildschirmen; die Paare stehen nebeneinander |
| Orden und nächster Kampf | Baustein *Orden und nächster Kampf* | mittig unter den Spielbildschirmen |
| Friedhof | Baustein *Friedhof*, nur Spieler 1 (und eine zweite Quelle für Spieler 2) | jeweils neben der Kamera des Spielers |
| Run und Best | Baustein *Run und Best*, Anordnung *Untereinander* | zwischen den Kameras |

**Solo:** eine Quelle mit *Team* (nebeneinander) über dem Spiel, eine mit *Orden und nächster Kampf* und *Zähler* darunter.

**Drei Spieler:** das Team untereinander als drei Spalten neben den Spielbildschirmen; den Friedhof je Spieler an seiner Kamera.

## Gut zu wissen

- Das Overlay aktualisiert sich selbst, sobald jemand den Run ändert.
- Läuft Lockstep bei dir zu Hause hinter einer Anmeldeseite, nimm in OBS die Adresse im Heimnetz (zum Beispiel `http://192.168.1.20:3000/overlay/...`): OBS kann sich nicht durch eine Anmeldung klicken.
- Die Adresse lässt sich auch von Hand schreiben: `?w=team,badges&layout=column&p=1,2&scale=150&lang=de`. Alle Parameter erklärt die [Overlay-Dokumentation](https://github.com/smiei/lockstep/blob/master/docs/overlay.md) (Englisch).
