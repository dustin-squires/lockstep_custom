---
title: Installation
description: Lockstep als Windows-App, in Docker, mit Pinokio oder mit Node.js betreiben.
sidebar:
  order: 2
---

Lockstep ist ein kleiner Webserver mit einer Datenbank. Lass ihn auf einem Rechner zu Hause laufen und öffne ihn in jedem Browser im Netzwerk: Dein Handy, der Laptop eines Freundes und der PC neben der Konsole können denselben Run offen haben.

Beim ersten Start lädt Lockstep die Pokémon-Sprites, Orden und Trainerbilder herunter. Das dauert ein paar Minuten und braucht einmal Internet. Das Programm selbst enthält keine Pokémon-Grafiken.

## Windows-App

1. Lade **`Lockstep-Setup-<Version>.exe`** aus dem [neuesten Release](https://github.com/smiei/lockstep/releases/latest) herunter und starte es. Admin-Rechte braucht es nicht.
2. Der Installer ist noch nicht signiert, deshalb warnen Browser oder Windows SmartScreen eventuell. Wähle **Behalten** bzw. **Weitere Informationen → Trotzdem ausführen**. Jeder Release wird von GitHub Actions aus dem öffentlichen Quellcode gebaut.
3. Lockstep startet im Infobereich der Taskleiste und öffnet sich im Browser. **Adresse für andere Geräte** im Menü zeigt die Adresse für Handys im selben Netzwerk.

## Docker (Unraid, Synology, Raspberry Pi, jeder Server)

```yaml
# compose.yaml
services:
  lockstep:
    image: ghcr.io/smiei/lockstep:latest
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=file:/app/db/nuzlocke.db
    volumes:
      - db:/app/db
      - sprites:/app/public/pokemon-sprites
      - balls:/app/public/ball-sprites
      - badges:/app/public/badges
      - trainers:/app/public/trainers
      - covers:/app/public/covers
    restart: unless-stopped

volumes:
  db:
  sprites:
  balls:
  badges:
  trainers:
  covers:
```

Starte mit `docker compose up -d` und öffne `http://<dein-server>:3000`. Datenbank-Migrationen laufen bei jedem Start. **Auf Unraid** brauchst du keine compose-Datei: Öffne den Tab **Apps**, such nach **Lockstep** und installiere es. Die Vorlage kommt aus [smiei/unraid-templates](https://github.com/smiei/unraid-templates).

## Pinokio

Installiere [Pinokio](https://pinokio.co/), füge auf der Seite Explore `https://github.com/smiei/lockstep-pinokio` in das Feld **GitHub URL** ein, dann **Install** und **Start**. Deine Runs liegen außerhalb des App-Ordners, Updates fassen sie nie an.

## Node.js

Mit [Node.js](https://nodejs.org/) 20.19 oder neuer und Git:

```bash
git clone https://github.com/smiei/lockstep.git
cd lockstep
npm install
npm run setup
npm start
```

## Updates und Sicherungen

- **Windows:** das neue Setup über das alte installieren.
- **Docker:** das neue Image ziehen und den Container neu erstellen; die Volumes bleiben.
- **Sicherungen:** Einstellungen → Backup & Import lädt den aktuellen Run oder alle Runs als Datei herunter. Ein Import fügt immer nur Runs hinzu.

Die ausführliche Anleitung mit HTTPS für die App auf dem Handy, Konten und allen Umgebungsvariablen steht in [self-hosting](https://github.com/smiei/lockstep/blob/master/docs/self-hosting.md) auf GitHub (Englisch).
