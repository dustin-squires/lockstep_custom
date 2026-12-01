---
title: DeSmuME
description: Connecter DeSmuME à Lockstep avec le script Lua (Gén 4, Windows, expérimental).
sidebar:
  order: 5
---

:::caution[Expérimental]
La méthode DeSmuME n’a pas encore été testée sur un vrai jeu. RetroArch avec melonDS DS et BizHawk ont fait leurs preuves pour les jeux DS et sont plus simples à configurer.
:::

DeSmuME sous Windows sait exécuter des scripts Lua, mais son Lua n’intègre pas le réseau. Avec **LuaSocket**, le script Lockstep se connecte comme sur les autres émulateurs. Il couvre Diamant, Perle, Platine, Or HeartGold, Argent SoulSilver et leurs hacks.

## 1. Préparer DeSmuME

DeSmuME a besoin de deux éléments à côté de `DeSmuME.exe`, tous deux pour **Lua 5.1** et dans la **même architecture** que ton DeSmuME (32 bits x86 ou 64 bits x64) :

1. `lua51.dll`, dont DeSmuME a besoin pour tout script Lua.
2. LuaSocket pour Lua 5.1 : le dossier `socket` avec `core.dll`, et `socket.lua`.

Lockstep ne fournit pas ces fichiers. Si d’autres scripts Lua tournent déjà dans ton DeSmuME, le premier point est déjà réglé.

## 2. Récupérer le script dans Lockstep

1. Ouvre le run, puis **Paramètres → Suivi automatique depuis le jeu**.
2. Choisis **Script Lua** pour ton joueur et appuie sur **Configurer une connexion par script**.
3. Vérifie l’**adresse de l’ordinateur avec Lockstep** (une adresse IP sur ton réseau local ou sur Tailscale, `127.0.0.1` sur le même ordinateur).
4. Clique sur **DeSmuME** : le script, déjà rempli, sous le nom `lockstep-desmume-<CODE>.lua`.

## 3. Lancer le script

1. Démarre DeSmuME et charge ton jeu.
2. **Tools → Lua Scripting → New Lua Script Window**.
3. **Browse**, choisis le fichier téléchargé, puis **Run**.
4. La fenêtre affiche **[Lockstep] connected to Lockstep**.

Si elle affiche `module 'socket' not found`, LuaSocket manque ou n’a pas la bonne architecture (étape 1).

:::note[Docker et pare-feu]
Le script se connecte à Lockstep sur le port TCP **55356**. Avec Docker, ce port doit être publié depuis le conteneur ; sous Windows, autorise-le dans le pare-feu de l’ordinateur qui fait tourner Lockstep.
:::
