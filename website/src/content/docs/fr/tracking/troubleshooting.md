---
title: Dépannage
description: Ce que signifie la ligne de statut du suivi automatique, et quoi faire.
sidebar:
  order: 6
---

La page de paramètres (**Paramètres → Suivi automatique depuis le jeu**) affiche une ligne de statut par joueur.

| Statut | Quoi faire |
|---|---|
| Pas de réponse de RetroArch | Les commandes réseau sont désactivées (voir [RetroArch](../retroarch/)), le port du jeu en réseau a été saisi au lieu de `55355`, l’adresse ou le port est erroné, ou un pare-feu bloque l’UDP 55355. |
| Le script de l’émulateur n’est pas connecté | Charge le script dans l’émulateur. L’adresse doit être une IP sur ton réseau local ou sur Tailscale (pas un nom de domaine). Le port TCP 55356 doit être ouvert et publié avec Docker. Avec BizHawk : ouvre-le avec le lanceur et garde la Lua Console ouverte. |
| Aucun jeu ne tourne dans RetroArch | Charge le jeu dans l’émulateur. |
| Le suivi automatique ne connaît pas ce jeu | Seuls les jeux de 3e et 4e générations et les hacks de la [présentation](../overview/) sont pris en charge. Pour la GBA dans RetroArch, utilise le cœur mGBA. |
| RetroArch fait tourner un autre jeu que ce run | Le jeu dans l’émulateur ne correspond pas au run. Ouvre le bon run ou charge le bon jeu. Un autre run qui interroge le même RetroArch affiche aussi ce message ; retire la connexion là-bas. |
| L’équipe est introuvable en mémoire | Joue jusqu’à obtenir ton premier Pokémon ; avant cela, il n’y a pas d’équipe. |

## Le badge n’est pas coché

Les badges arrivent en moins d’une minute, sans besoin de sauvegarder. Dans Or HeartGold et Argent SoulSilver, seuls les huit badges de Johto sont reconnus ; les Arènes de Kanto restent manuelles. Avec **Badges : seulement en suggestion**, une note pour le cocher apparaît à la place.

## Le script ne trouve pas Lockstep

- L’adresse dans le script est un nom de domaine (comme l’adresse que tu ouvres dans le navigateur via Cloudflare) : saisis l’**adresse IP** de l’ordinateur qui fait tourner Lockstep sur la page de paramètres et télécharge à nouveau le script.
- Un ancien fichier avec un autre code a été chargé : le code figure dans le nom du fichier (`lockstep-mgba-<CODE>.lua`) et doit correspondre à celui de la page de paramètres.
- BizHawk indique qu’il a été démarré sans les réglages de Lockstep : ouvre BizHawk avec `lockstep-bizhawk-start.bat`.

Un script sans connexion attend un peu plus longtemps après chaque tentative, jusqu’à une minute ; le jeu tourne normalement entre-temps.

## Quelque chose est sur la mauvaise route

Modifie-le dans l’onglet Rencontres comme n’importe quelle autre entrée. Une note avec un choix de route apparaît lorsqu’un lieu contient plusieurs routes, que la route est déjà prise, ou que tu as déjà saisi le même Pokémon à la main sur une autre route ; choisis la bonne route ou ignore la note.

## Un Pokémon est tombé K.O. puis a été ranimé

La note de mort disparaît d’elle-même dès que ses PV reviennent. Un Pokémon n’est marqué comme mort que lorsque tu confirmes la note, sauf si **Morts : automatiquement** est activé.

## Une note ne doit pas revenir

Lockstep mémorise **Ignorer**. La même note ne réapparaît que si la situation a changé, par exemple un Pokémon qui retombe à 0 PV après avoir été ranimé.

## J’ai chargé une sauvegarde plus ancienne

Rien n’est supprimé. Les Pokémon qui n’existent plus dans le jeu restent dans Lockstep ; retire-les à la main si besoin.

## Le désactiver

Pour RetroArch, décoche **Suivre**, ou appuie sur **Retirer** sur la page de paramètres. Chaque type de changement peut être coupé dans **Ce qui est repris**. La personne qui héberge Lockstep peut désactiver le suivi automatique pour toute l’installation avec `LOCKSTEP_SYNC=off`.
