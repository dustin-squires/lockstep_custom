---
title: BizHawk
description: Schritt für Schritt BizHawk mit dem Lua-Skript an Lockstep anbinden (Gen 3 und Gen 4).
sidebar:
  order: 4
---

BizHawk (ab Version 2.9) führt ein Lua-Skript aus, das sich mit Lockstep verbindet. Es deckt GBA-Spiele (Rubin bis Blattgrün) und DS-Spiele (Diamant bis SoulSilver und ihre Hacks) ab.

## 1. Skript und Starter in Lockstep holen

1. Den Run öffnen, dann **Einstellungen → Aus dem Spiel übernehmen**.
2. Für deinen Spieler **Lua-Skript** wählen und **Skript-Verbindung einrichten** drücken.
3. Die **Adresse des Rechners mit Lockstep** prüfen. BizHawk braucht eine **IP-Adresse**: `127.0.0.1` auf demselben Rechner, sonst die Adresse im Heimnetz oder bei Tailscale.
4. Auf **BizHawk** klicken: das Skript, fertig ausgefüllt, als `lockstep-bizhawk-<CODE>.lua`.
5. Auf **BizHawk-Starter (.bat)** klicken und die Datei in den BizHawk-Ordner legen, neben `EmuHawk.exe`.

## 2. BizHawk über den Starter öffnen

BizHawk baut die Verbindung nur beim Start auf, mit Adresse und Port auf der Kommandozeile. Deshalb BizHawk **immer per Doppelklick auf `lockstep-bizhawk-start.bat`** starten. Unter Linux oder mit einer eigenen Verknüpfung: `EmuHawk.exe --socket_ip=<Adresse> --socket_port=55356`.

## 3. Das Skript laden

1. Dein Spiel laden (**File → Open ROM**).
2. **Tools → Lua Console**.
3. **Script → Open Script…** und die heruntergeladene Datei wählen.
4. Die Konsole meldet **[Lockstep] connected to Lockstep**.

**Die Lua Console offen lassen** (minimieren geht): Schließt du sie, hält BizHawk das Skript an.

Steht dort „BizHawk was started without Lockstep's settings“, wurde BizHawk nicht über den Starter geöffnet: BizHawk schließen und über die `.bat` neu starten.

:::tip
Die Lua Console merkt sich zuletzt geöffnete Skripte. Nach **Neuen Code erzeugen** das Skript neu herunterladen; am Code im Dateinamen erkennst du, welche Datei zu welchem Run gehört.
:::

:::note[Docker und Firewall]
Das Skript verbindet sich über TCP-Port **55356** mit Lockstep. Mit Docker muss der Port aus dem Container freigegeben sein; unter Windows den Port in der Firewall des Rechners mit Lockstep erlauben.
:::
