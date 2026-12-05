---
title: RetroArch
description: Connecter RetroArch à Lockstep, étape par étape (Gén 3 et Gén 4).
sidebar:
  order: 2
---

RetroArch n’a besoin d’aucun script : Lockstep lit la mémoire du jeu via ses **commandes réseau**.

## 1. Installer le cœur

Dans RetroArch : **Menu principal → Mise à jour en ligne → Téléchargement de cœurs**, puis

- **Nintendo - Game Boy Advance (mGBA)** pour Rubis, Saphir, Émeraude, Rouge Feu et Vert Feuille,
- **Nintendo - DS (melonDS DS)** pour Diamant, Perle, Platine, Or HeartGold, Argent SoulSilver, Noire, Blanche, Noire 2, Blanche 2 et leurs hacks. Lance-le en mode DS (option du cœur *Console Mode* : DS), pas en mode DSi, même pour un fichier de jeu marqué « NDSi Enhanced ».

## 2. Activer les commandes réseau

1. **Réglages → Interface utilisateur → Afficher les réglages avancés** : activé. Sans cela, les commandes réseau n’apparaissent pas dans le menu.
2. **Réglages → Réseau** : descends tout en bas ; sous les réglages du jeu en réseau se trouvent **Commandes réseau** : activé, et **Port des commandes réseau** : `55355`.
3. Redémarre RetroArch une fois pour que le réglage prenne effet.

:::caution[Pas le port du jeu en réseau]
Plus haut dans le même menu se trouve un **Port TCP/UDP du jeu en réseau** (`55435`). Celui-là sert à jouer ensemble en réseau, ce n’est pas celui qu’il faut utiliser ici.
:::

## 3. Charger le jeu

**Charger un cœur** avec le cœur de l’étape 1, puis **Charger du contenu** avec ton jeu.

## 4. Connecter Lockstep

1. Dans Lockstep, ouvre le run, puis **Paramètres → Suivi automatique depuis le jeu**.
2. Choisis **RetroArch** pour ton joueur.
3. Saisis l’adresse de l’appareil qui fait tourner RetroArch : `127.0.0.1` si c’est le même ordinateur que Lockstep, sinon son adresse sur ton réseau local (par exemple `192.168.1.30`) ou sur Tailscale. Port `55355`. Lockstep dans Docker sur le même ordinateur : `host.docker.internal` au lieu de `127.0.0.1`, qui serait le conteneur lui-même.
4. Appuie sur **Tester la connexion**. La réponse indique ton jeu, par exemple « Rouge Feu/Vert Feuille (EN) ». Cela fonctionne déjà sur l’écran-titre.
5. **Enregistrer**. La ligne en dessous indique quand le jeu a été lu pour la dernière fois.

À partir de là, il suffit de lancer RetroArch avec le jeu ; Lockstep l’interroge toutes les quelques secondes. En SoulLink, chaque joueur fait de même pour son propre appareil.

:::note[Docker]
Lockstep dans Docker contacte RetroArch en UDP. Un appareil sur ton réseau local fonctionne ainsi ; si RetroArch tourne sur l’hôte Docker lui-même, saisis l’adresse de cet hôte sur ton réseau local.
:::

Les noms de menus peuvent varier légèrement selon la version et la langue de RetroArch.
