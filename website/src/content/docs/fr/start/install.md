---
title: Installer
description: Fais tourner Lockstep comme application Windows, dans Docker, avec Pinokio ou avec Node.js.
sidebar:
  order: 2
---

Lockstep est un petit serveur web avec une base de données. Fais-le tourner sur un ordinateur chez toi, puis ouvre-le dans n’importe quel navigateur de ton réseau : ton téléphone, l’ordinateur portable d’un ami et le PC à côté du jeu peuvent tous garder le même run ouvert.

Au premier démarrage, Lockstep télécharge les sprites des Pokémon, les badges et les portraits des Dresseurs, ce qui prend quelques minutes et nécessite un accès à Internet une fois. Le programme lui-même ne contient aucune illustration Pokémon.

## Application Windows

1. Télécharge **`Lockstep-Setup-<version>.exe`** depuis la [dernière version](https://github.com/smiei/lockstep/releases/latest) et lance-le. Aucun droit administrateur requis.
2. L’installateur n’est pas encore signé numériquement, donc ton navigateur ou Windows SmartScreen peut afficher un avertissement. Choisis **Conserver** / **Informations complémentaires → Exécuter quand même**. Chaque version est compilée depuis le code source public par GitHub Actions.
3. Lockstep démarre dans la zone de notification et s’ouvre dans ton navigateur. **Adresse pour d’autres appareils** dans le menu de l’icône indique l’adresse à ouvrir sur les téléphones du même réseau.

## Docker (Unraid, Synology, Raspberry Pi, tout serveur)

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

Lance `docker compose up -d` puis ouvre `http://<your-server>:3000`. Les migrations de base de données s’exécutent à chaque démarrage. **Sur Unraid**, pas besoin de fichier compose : ouvre l’onglet **Apps**, cherche **Lockstep** et installe-le. Le modèle vient de [smiei/unraid-templates](https://github.com/smiei/unraid-templates).

## Pinokio

Installe [Pinokio](https://pinokio.co/), colle `https://github.com/smiei/lockstep-pinokio` dans le champ **GitHub URL** de la page Explore, puis clique sur **Install** et **Start**. Tes runs sont conservés en dehors du dossier de l’application, donc les mises à jour n’y touchent jamais.

## Node.js

Avec [Node.js](https://nodejs.org/) 20.19 ou plus récent et Git :

```bash
git clone https://github.com/smiei/lockstep.git
cd lockstep
npm install
npm run setup
npm start
```

## Mises à jour et sauvegardes

- **Windows :** lance le nouvel installateur par-dessus l’ancien.
- **Docker :** récupère la nouvelle image et recrée le conteneur ; tes volumes sont conservés.
- **Sauvegardes :** Paramètres → Sauvegarde & Import télécharge le run actuel ou tous les runs dans un fichier. Une importation ne fait jamais qu’ajouter des runs.

Le guide complet, avec HTTPS pour installer l’application sur téléphone, les comptes et toutes les variables d’environnement, se trouve dans [self-hosting](https://github.com/smiei/lockstep/blob/master/docs/self-hosting.md) sur GitHub.
