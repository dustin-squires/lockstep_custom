---
title: BizHawk
description: Connecter BizHawk à Lockstep avec le script Lua, étape par étape (Gén 3 et Gén 4).
sidebar:
  order: 4
---

BizHawk (2.9 ou plus récent) exécute un script Lua qui se connecte à Lockstep. Il couvre les jeux GBA (de Rubis à Vert Feuille) et les jeux DS (de Diamant à Argent SoulSilver et leurs hacks).

## 1. Récupérer le script et le lanceur dans Lockstep

1. Ouvre le run, puis **Paramètres → Suivi automatique depuis le jeu**.
2. Choisis **Script Lua** pour ton joueur et appuie sur **Configurer une connexion par script**.
3. Vérifie l’**adresse de l’ordinateur avec Lockstep**. BizHawk a besoin d’une **adresse IP** : `127.0.0.1` sur le même ordinateur, sinon son adresse sur ton réseau local ou sur Tailscale.
4. Clique sur **BizHawk** : le script, déjà rempli, sous le nom `lockstep-bizhawk-<CODE>.lua`.
5. Clique sur **Lanceur BizHawk (.bat)** et place le fichier dans le dossier de BizHawk, à côté de `EmuHawk.exe`.

## 2. Ouvrir BizHawk avec le lanceur

BizHawk ne configure la connexion qu’au démarrage, grâce à l’adresse et au port passés en ligne de commande. Démarre donc toujours BizHawk **en double-cliquant sur `lockstep-bizhawk-start.bat`**. Sous Linux ou avec ton propre raccourci : `EmuHawk.exe --socket_ip=<address> --socket_port=55356`.

## 3. Charger le script

1. Charge ton jeu (**File → Open ROM**).
2. **Tools → Lua Console**.
3. **Script → Open Script…** et choisis le fichier téléchargé.
4. La console affiche **[Lockstep] connected to Lockstep**.

**Garde la Lua Console ouverte** (la réduire fonctionne) : la fermer arrête le script.

Si elle indique que BizHawk a été démarré sans les réglages de Lockstep, c’est que BizHawk n’a pas été ouvert avec le lanceur : ferme BizHawk et relance-le avec le `.bat`.

:::tip
La Lua Console mémorise les scripts ouverts récemment. Après **Créer un nouveau code**, télécharge à nouveau le script ; le code dans le nom du fichier t’indique quel fichier correspond à quel run.
:::

:::note[Docker et pare-feu]
Le script se connecte à Lockstep sur le port TCP **55356**. Avec Docker, ce port doit être publié depuis le conteneur ; sous Windows, autorise-le dans le pare-feu de l’ordinateur qui fait tourner Lockstep.
:::
