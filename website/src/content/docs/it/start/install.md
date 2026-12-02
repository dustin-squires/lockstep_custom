---
title: Installazione
description: Esegui Lockstep come app Windows, in Docker, con Pinokio o con Node.js.
sidebar:
  order: 2
---

Lockstep è un piccolo server web con un database. Avvialo su un computer di casa e aprilo da qualsiasi browser sulla tua rete: il tuo telefono, il portatile di un amico e il PC accanto al gioco possono tenere aperta la stessa run.

Al primo avvio Lockstep scarica gli sprite dei Pokémon, le medaglie e le immagini degli allenatori: richiede qualche minuto e una connessione internet una sola volta. Il programma in sé non contiene alcuna grafica Pokémon.

## App Windows

1. Scarica **`Lockstep-Setup-<version>.exe`** dall'[ultima release](https://github.com/smiei/lockstep/releases/latest) ed eseguilo. Non servono permessi di amministratore.
2. Il programma di installazione non è ancora firmato digitalmente, quindi il browser o Windows SmartScreen potrebbero mostrare un avviso. Scegli **Conserva** / **Ulteriori informazioni → Esegui comunque**. Ogni release è compilata dal codice pubblico tramite GitHub Actions.
3. Lockstep si avvia nell'area di notifica e si apre nel browser. **Indirizzo per altri dispositivi** nel menu dell'icona mostra l'indirizzo per i telefoni sulla stessa rete.

## Docker (Unraid, Synology, Raspberry Pi, qualsiasi server)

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

Esegui `docker compose up -d` e apri `http://<your-server>:3000`. Le migrazioni del database partono a ogni avvio. **Su Unraid** non serve un file compose: apri la scheda **Apps**, cerca **Lockstep** e installalo. Il template viene da [smiei/unraid-templates](https://github.com/smiei/unraid-templates).

## Pinokio

Installa [Pinokio](https://pinokio.co/), incolla `https://github.com/smiei/lockstep-pinokio` nel campo **GitHub URL** della pagina Explore, poi premi **Install** e **Start**. Le tue run restano fuori dalla cartella dell'app, così gli aggiornamenti non le toccano mai.

## Node.js

Con [Node.js](https://nodejs.org/) 20.19 o successivo e Git:

```bash
git clone https://github.com/smiei/lockstep.git
cd lockstep
npm install
npm run setup
npm start
```

## Aggiornamenti e backup

- **Windows:** esegui il nuovo programma di installazione sopra il precedente.
- **Docker:** scarica la nuova immagine e ricrea il container; i tuoi volumi restano intatti.
- **Backup:** Impostazioni → Backup e importazione scarica la run attuale o tutte le run in un file. Un'importazione aggiunge sempre nuove run senza sovrascrivere.

La guida completa, con HTTPS per installare l'app sul telefono, gli account e tutte le variabili d'ambiente, è in [self-hosting](https://github.com/smiei/lockstep/blob/master/docs/self-hosting.md) su GitHub.
