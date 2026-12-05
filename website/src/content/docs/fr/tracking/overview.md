---
title: Suivi automatique depuis le jeu
description: Lockstep lit le jeu dans ton émulateur et remplit le run tout seul.
sidebar:
  order: 1
---

Sur un Lockstep auto-hébergé, l’application peut lire le jeu auquel tu joues dans **RetroArch**, **mGBA**, **BizHawk** ou **DeSmuME** et inscrire d’elle-même ce qui se passe : captures, évolutions, surnoms, équipe, badges et, si tu le veux, les morts. Tu choisis par run ce qu’elle inscrit automatiquement et ce qu’elle ne fait que suggérer.

Pour l'équipe, elle lit aussi les **valeurs de combat** de chaque Pokémon (capacités, objet tenu, nature, talent, IV et EV, Gen 3–5), qu'utilise l'export vers le calculateur de dégâts de l'onglet Équipe.

## Jeux

- **Génération 3 :** Rubis, Saphir, Émeraude, Rouge Feu, Vert Feuille.
- **Génération 4 :** Diamant, Perle, Platine, Or HeartGold, Argent SoulSilver, Renegade Platinum, Sacred Gold, Storm Silver.
- **Génération 5** (vérifiée avec Blanche dans RetroArch ; Noire 2, Blanche 2 et les hacks pas encore) : Noire, Blanche, Noire 2, Blanche 2, Blaze Black, Volt White, Blaze Black 2 / Volt White 2 Redux.

Toutes les versions occidentales fonctionnent : Lockstep repère l’équipe grâce à ses sommes de contrôle plutôt qu’à des adresses fixes.

:::note[Testé sur de vrais jeux]
Rouge Feu (anglais), Émeraude, Or HeartGold (aussi randomisé) et Platine (allemand), avec RetroArch, mGBA et BizHawk. Les autres jeux partagent la même technique mais n’ont pas encore été joués de bout en bout ; cela vaut surtout pour les badges de Rubis, Saphir et Émeraude, pour Diamant/Perle et pour les hacks. Si quelque chose ne fonctionne pas, n’hésite pas à [ouvrir une issue](https://github.com/smiei/lockstep/issues).
:::

## Configuration

Choisis la page de ton émulateur ; chacune prend environ cinq minutes :

- [RetroArch](../retroarch/) : Gén 3 à 5, sans script.
- [mGBA](../mgba/) : Gén 3, avec le script Lua.
- [BizHawk](../bizhawk/) : Gén 3 à 5, avec le script Lua.
- [DeSmuME](../desmume/) : Gén 4 et 5 sous Windows, avec le script Lua et LuaSocket (expérimental).

Si quelque chose bloque : [Dépannage](../troubleshooting/).

## Avec des amis via Internet

Lockstep et les émulateurs doivent se joindre directement : RetroArch sur le port UDP **55355**, les scripts Lua sur le port TCP **55356**. Seules les adresses de cet ordinateur, du réseau local et de **Tailscale** sont autorisées.

Si vous ne jouez pas sur le même réseau local, [Tailscale](https://tailscale.com/) est la solution la plus simple : chaque joueur rejoint ton tailnet, puis tu saisis son adresse Tailscale (`100.x.x.x`), ou son script utilise l’adresse Tailscale de l’ordinateur qui fait tourner Lockstep. Un accès via Cloudflare ou un autre nom de domaine ne suffit pas : il relaie la page web, pas ces ports.

## Ce qui est repris

Dans **Paramètres → Suivi automatique depuis le jeu**, tu choisis pour tout le run comment traiter chaque type de changement :

| | Automatiquement | Seulement en suggestion | Pas du tout |
|---|---|---|---|
| **Captures, évolutions et surnoms** (par défaut : automatiquement) | inscrit | une nouvelle capture apparaît en note avec sa route présélectionnée ; les évolutions et surnoms des Pokémon déjà inscrits suivent toujours le jeu | rien |
| **Badges** (par défaut : automatiquement) | le combat est coché dans l’Aventure | une note pour le cocher | rien |
| **Morts** (par défaut : seulement en suggestion) | le lien meurt tout de suite | une note avec un champ pour la cause de la mort | rien |

Inscrire les morts automatiquement est possible, mais un Pokémon à 0 PV compte alors tout de suite comme mort, même si tu le ranimes ensuite ou charges une sauvegarde plus ancienne.

## Ce qui se passe

- Une **capture** dont le lieu correspond exactement à une route libre est inscrite. Si un lieu comporte plusieurs routes ou si la route est déjà prise, une note en haut des pages du run demande de quelle route il s’agit. Dans un jeu randomisé, cela arrive plus souvent, car l’espèce ne permet plus d’identifier quelle entrée du lieu est concernée.
- Ton **premier Pokémon** va sur la route du starter ; les légendaires errants, cadeaux, fossiles et œufs offerts vont sur leur propre lieu statique.
- Les **évolutions** suivent le jeu, tout comme les **surnoms**, sauf si tu en as déjà saisi un toi-même dans Lockstep.
- Un **badge** coche son combat dans l’Aventure, sans avoir besoin de sauvegarder d’abord. En 3e génération, les combats gagnés contre **les rivaux, les méchants et la Ligue** sont aussi cochés (ils suivent le réglage *Badges*).
- Un **combat en cours** s’affiche dans [Combat & Capture](../../app/battle/) : espèce, niveau, PV et statut de l’adversaire, prêts à être utilisés en un clic.
- Un Pokémon à **0 PV** déclenche une note : *Marquer comme mort* (avec une cause optionnelle) ou *Ignorer*.
- Ce que tu **déposes dans le PC** quitte l’équipe dans Lockstep ; ce que tu retires la rejoint. En **SoulLink**, l’équipe commune suit les jeux dès que tous les joueurs connectés ont les mêmes liens dans leur équipe.
- Une **note ignorée** reste ignorée. Une mort n’est signalée à nouveau qu’après que le Pokémon a retrouvé des PV entre-temps.
- Rien n’est jamais supprimé, même lorsque tu charges une sauvegarde plus ancienne.

**Activer en cours de run :** ce que tu as saisi à la main avant est associé aux Pokémon du jeu au lieu d’être ajouté en double, et tes propres surnoms sont conservés. Si un Pokémon figure sur une autre route que celle indiquée par le jeu, une note apparaît au lieu d’une seconde entrée.

Toujours à faire à la main : les rencontres enfuies et vaincues, en 4e génération les rivaux, méchants et la Ligue, et dans Or HeartGold/Argent SoulSilver les huit Arènes de Kanto.

Plus de détails et la variable d’environnement pour le désactiver se trouvent dans la [documentation du suivi automatique](https://github.com/smiei/lockstep/blob/master/docs/auto-tracking.md).
