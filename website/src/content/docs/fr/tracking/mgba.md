---
title: mGBA
description: Connecter mGBA à Lockstep avec le script Lua, étape par étape (Gén 3).
sidebar:
  order: 3
---

mGBA (0.10 ou plus récent) exécute un petit script Lua qui se connecte à Lockstep et lui envoie la mémoire du jeu à la demande. Il fonctionne pour Rubis, Saphir, Émeraude, Rouge Feu et Vert Feuille.

## 1. Récupérer le script dans Lockstep

1. Ouvre le run, puis **Paramètres → Suivi automatique depuis le jeu**.
2. Choisis **Script Lua** pour ton joueur et appuie sur **Configurer une connexion par script**.
3. Vérifie l’**adresse de l’ordinateur avec Lockstep** : `127.0.0.1` si mGBA tourne sur le même ordinateur, sinon son adresse IP sur ton réseau local ou sur Tailscale. Un nom de domaine (comme une adresse Cloudflare) ne fonctionne pas ; la page te le signale.
4. Clique sur **mGBA**. Le script est déjà rempli avec l’adresse, le port et ton code d’appairage, sous le nom `lockstep-mgba-<CODE>.lua`.

## 2. Charger le script dans mGBA

1. Démarre mGBA et charge ton jeu.
2. **Tools → Scripting…** ouvre la fenêtre de script.
3. Dans la fenêtre de script, **File → Load script…** et choisis le fichier téléchargé.
4. Le journal de la fenêtre affiche **[Lockstep] connected to Lockstep**. Rien d’autre n’est nécessaire ; inutile de toucher à la ligne de saisie en bas.

La page de paramètres de Lockstep affiche alors le jeu détecté. Dès cet instant, captures, évolutions, surnoms, équipe et badges se remplissent tout seuls.

:::tip
mGBA mémorise les scripts chargés récemment dans la fenêtre de script : la fois suivante, deux clics suffisent. Après **Créer un nouveau code** dans Lockstep, télécharge à nouveau le script ; le code dans le nom du fichier t’indique quel fichier appartient à quel run.
:::

:::note[Docker et pare-feu]
Le script se connecte à Lockstep sur le port TCP **55356**. Avec Docker, le port doit être publié depuis le conteneur (le fichier `docker-compose.yml` fourni le fait déjà). Sous Windows, autorise le port dans le pare-feu de l’ordinateur qui fait tourner Lockstep lorsqu’il te le demande.
:::

Si le script ne trouve pas Lockstep, il attend un peu plus longtemps après chaque tentative (jusqu’à une minute) pour ne pas ralentir le jeu. Les noms de menus peuvent varier légèrement selon la version et la langue de mGBA.
