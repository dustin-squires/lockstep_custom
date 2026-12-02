---
title: Install
description: Run Lockstep as a Windows app, in Docker, with Pinokio or with Node.js.
sidebar:
  order: 2
---

Lockstep is one small web server with a database. Run it on one computer at home, then open it in any browser on your network: your phone, a friend's laptop and the PC next to the game can all have the same run open.

On the first start Lockstep downloads the Pokémon sprites, badges and trainer pictures, which takes a few minutes and needs internet access once. The program itself contains no Pokémon artwork.

## Windows app

1. Download **`Lockstep-Setup-<version>.exe`** from the [latest release](https://github.com/smiei/lockstep/releases/latest) and run it. No admin rights needed.
2. The installer is not code-signed yet, so your browser or Windows SmartScreen may warn about it. Choose **Keep** / **More info → Run anyway**. Every release is built from the public source by GitHub Actions.
3. Lockstep starts in the system tray and opens in your browser. **Address for other devices** in the tray menu shows the address for phones on the same network.

## Docker (Unraid, Synology, Raspberry Pi, any server)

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

Run `docker compose up -d` and open `http://<your-server>:3000`. Database migrations run on every start. **On Unraid** you need no compose file: open the **Apps** tab, search for **Lockstep** and install it. The template comes from [smiei/unraid-templates](https://github.com/smiei/unraid-templates).

## Pinokio

Install [Pinokio](https://pinokio.co/), paste `https://github.com/smiei/lockstep-pinokio` into the **GitHub URL** field on the Explore page, then **Install** and **Start**. Your runs are kept outside the app folder, so updates never touch them.

## Node.js

With [Node.js](https://nodejs.org/) 20.19 or newer and Git:

```bash
git clone https://github.com/smiei/lockstep.git
cd lockstep
npm install
npm run setup
npm start
```

## Updating and backups

- **Windows:** run the new setup over the old one.
- **Docker:** pull the new image and recreate the container; your volumes stay.
- **Backups:** Settings → Backup & Import downloads the current run or all runs as a file. An import only ever adds runs.

The full guide, with HTTPS for installing the app on a phone, accounts and every environment variable, is in [self-hosting](https://github.com/smiei/lockstep/blob/master/docs/self-hosting.md) on GitHub.
