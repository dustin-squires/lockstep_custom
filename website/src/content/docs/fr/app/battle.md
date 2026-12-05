---
title: Combat & Capture
description: Chances de capture avec la formule de ta génération, et un éclaireur pour le prochain adversaire.
sidebar:
  order: 3
---

Saisis un Pokémon sur une carte, puis bascule entre **Sauvage** et **Dresseur**. Le bouton **+** ajoute une autre carte.

## Sauvage : la chance de capture

Indique la **Poké Ball**, les **PV**, le **niveau** et le **statut** du Pokémon sauvage : la carte affiche la chance par lancer et le nombre moyen de lancers.

- **La formule de ta génération :** Gén 1, Gén 2, Gén 3/4, Gén 5 à 9 ou le propre code d’Infinite Fusion. À partir de la 5e génération, la chance d’une Ball vaut environ (taux ÷ 255)^0,75, plus clémente qu’avant.
- **Les Balls de ton jeu :** Or HeartGold/Argent SoulSilver ramènent les Balls de Noigrumes, Soleil/Lune ajoutent l’Ultra Ball, Diamant Étincelant/Perle Scintillante gardent la liste de Diamant/Perle.
- **Les hacks avec leur propre code de capture :** Radical Red et Unbound (CFRU), Run & Bun et Inclement Emerald (pokeemerald-expansion) utilisent les Balls et le code de leur moteur, captures critiques comprises.
- **Gén 8 et 9 :** le bonus contre les Pokémon de bas niveau et un champ de badges rempli d’après les Champions d’Arène que tu as battus. La limite de niveau par badge d’Épée/Bouclier et le malus d’obéissance d’Écarlate/Violet sont pris en compte.
- **Les Balls conditionnelles** (Bis Ball, Sombre Ball, Scuba Ball, Speed Ball, Love Ball, Lune Ball, …) ont une case « Condition remplie ».
- **Pokémon capturé ?** enregistre la capture sur une route ouverte, une fois par joueur en SoulLink.

## Dresseur : l’éclaireur de combat

- Les types de l’adversaire et les types de ses attaques offensives selon son niveau.
- La matrice complète des types de ta génération (particularités de la 1re génération comprises) ; touche un type pour mettre en évidence sa ligne ou sa colonne.
- Un tableau **Forces contre mon équipe** : comment chacun de tes Pokémon encaisse les attaques de cet adversaire.
- Un avertissement pour les Pokémon qui apprennent Destruction ou Explosion.

En [vol à l’aveugle](../../rules/blindflug/), les comparaisons sont masquées.

## Le combat dans ton jeu

Avec le [suivi automatique](../../tracking/overview/) activé, une ligne au-dessus des cartes indique qui affronte quoi en ce moment : espèce, niveau, PV et statut de l’adversaire. **Utiliser** le place sur une carte : un Pokémon sauvage dans le calculateur de capture, un Pokémon de Dresseur dans l’éclaireur.

- La carte **suit alors le jeu**. Dans l’encadré du combat, choisis jusqu’où : **Ce Pokémon**, **Ce combat** (chaque Pokémon envoyé par l’adversaire, par défaut) ou **Toujours**. **Arrêter** y met fin à tout moment.
- **Mes propres changements arrêtent le suivi** (activé par défaut) : dès que tu modifies la carte toi-même, le jeu ne l’écrase plus.
- En **SoulLink**, chaque appareil prend en charge le combat d’un joueur : dès qu’un appareil le suit, la ligne disparaît sur les autres.

Générations 3 à 5 (la 5 sans le statut). L’overlay de stream n’affiche jamais l’adversaire.
