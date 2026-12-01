---
title: Limites connues
description: Ce que les listes de routes et les équipes adverses ne couvrent pas, et d’où viennent leurs données.
sidebar:
  order: 1
---

Les Pokémon sauvages des lieux et les équipes adverses ne s’affichent que pour un run joué **sans randomizer** ; avec un randomizer, ils seraient faux. La plupart des limites ci-dessous viennent des sources de données, pas de bugs. Tu as repéré une erreur qui n’est pas listée ici ? N’hésite pas à [ouvrir une issue](https://github.com/smiei/lockstep/issues).

## D’où viennent les données

| Jeux | Pokémon sauvages | Dresseurs |
| --- | --- | --- |
| Générations 1–5 | [PokéAPI](https://pokeapi.co/) | les données propres aux jeux |
| Générations 6–7 | PokéAPI | combats de level cap issus des jeux, les autres Dresseurs issus de [PokéWiki](https://www.pokewiki.de/) |
| Épée, Bouclier, Diamant Étincelant/Perle Scintillante, Écarlate/Violet | [pokemondb.net](https://pokemondb.net/location) | combats de level cap issus de PokéWiki |
| ROM hacks | les données propres aux hacks | les données propres aux hacks |
| Infinite Fusion | les données propres au jeu | les données propres au jeu |

Les données lues depuis un ROM hack correspondent exactement à la version dont elles ont été extraites ; une version plus récente du hack peut différer.

## Uniquement les combats de level cap

Ces jeux listent les Arènes, les rivaux, les méchants et la Ligue, mais pas les Dresseurs ordinaires des routes. L’application l’indique sous la liste des Dresseurs :

- Épée, Bouclier, Diamant Étincelant/Perle Scintillante, Écarlate/Violet
- Rising Ruby, Sinking Sapphire
- Infinite Fusion

## Combats sans équipe

| Jeu | Combat |
| --- | --- |
| Infinite Fusion | Chuck, Jasmine |
| Blaze Black 2 / Volt White 2 Redux (1.0) | Zhu (Brycen), Aloé (Lenora), Guayo (Benga), Porta |
| Glazed, Blazed Glazed | les combats de Rankor, Cameron |
| Inclement Emerald | la plupart des combats (les équipes dans les données ne correspondent pas aux caps documentés) |
| Tous les jeux | Pokémon Dominants d’Alola et de Paldea (boss sauvages, pas de Dresseur) |

## Détails absents des listes

- **Les natures** dans les jeux de 3e et 5e générations, qui les calculent d’une manière que l’application ne reproduit pas.
- **Les talents** en 3e génération, et en 5e génération lorsque l’équipe n’en fixe aucun.
- **La météo** dans les Terres Sauvages d’Épée/Bouclier.
- **Les probabilités** dans les jeux Switch sont les indices de rareté de la source ; Écarlate/Violet regroupe ses Pokémon par biome.
- **Les arbres à Coup d’Boule** et cadeaux dans Sacred Gold, Storm Silver et Renegade Platinum.

## Suivi automatique depuis le jeu

- **Testé sur de vrais jeux :** Rouge Feu, Émeraude, Or HeartGold et Platine avec RetroArch, mGBA et BizHawk. Rubis, Saphir, Vert Feuille, Diamant, Perle, Argent SoulSilver et les hacks utilisent la même technique mais n’ont pas encore été joués de bout en bout ; DeSmuME est [expérimental](../../tracking/desmume/).
- **Les badges de Kanto dans Or HeartGold/Argent SoulSilver**, ainsi qu’en 4e génération les rivaux, les méchants et la Ligue, ne sont pas cochés par le suivi automatique ; ils restent manuels.
- **Les jeux randomisés** génèrent plus de notes demandant la route, car l’espèce ne permet plus de savoir quelle entrée d’un lieu est concernée.
- **Les œufs issus de la pension** portent le lieu où ils ont éclos comme lieu de rencontre ; Lockstep peut donc les proposer à cet endroit.
