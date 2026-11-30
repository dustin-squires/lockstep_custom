---
title: Bekannte Grenzen
description: Was die Routenlisten und Gegnerteams nicht abdecken, und woher ihre Daten kommen.
sidebar:
  order: 1
---

Die wilden Pokémon der Orte und die Teams der Gegner erscheinen nur in einem Run **ohne Randomizer**; mit einem wären sie falsch. Die meisten Grenzen unten kommen von den Datenquellen, nicht von Fehlern. Etwas falsch, das hier nicht steht? Bitte [ein Issue öffnen](https://github.com/smiei/lockstep/issues).

## Woher die Daten kommen

| Spiele | Wilde Pokémon | Trainer |
| --- | --- | --- |
| Generationen 1–5 | [PokéAPI](https://pokeapi.co/) | die eigenen Daten der Spiele |
| Generationen 6–7 | PokéAPI | Level-Cap-Kämpfe aus den eigenen Daten der Spiele, die übrigen Trainer aus dem [PokéWiki](https://www.pokewiki.de/) |
| Schwert, Schild, Strahlender Diamant/Leuchtende Perle, Karmesin/Purpur | [pokemondb.net](https://pokemondb.net/location) | Level-Cap-Kämpfe aus dem PokéWiki |
| ROM-Hacks | die eigenen Daten der Hacks | die eigenen Daten der Hacks |
| Infinite Fusion | die eigenen Daten des Spiels | die eigenen Daten des Spiels |

Daten aus einem ROM-Hack entsprechen genau der Version, aus der sie gelesen wurden; eine neuere Version des Hacks kann abweichen.

## Nur die Level-Cap-Kämpfe

Diese Spiele führen Arenen, Rivalen, Schurken und die Liga, aber nicht die normalen Trainer auf den Routen. Die App sagt das unter der Trainerliste:

- Schwert, Schild, Strahlender Diamant/Leuchtende Perle, Karmesin/Purpur
- Rising Ruby, Sinking Sapphire
- Infinite Fusion

## Kämpfe ohne Team

| Spiel | Kampf |
| --- | --- |
| Infinite Fusion | Chuck, Jasmine (Infinite Fusion nennt sie englisch) |
| Blaze Black 2 / Volt White 2 Redux (1.0) | Brycen, Lenora, Benga, Porta |
| Glazed, Blazed Glazed | die Rankor-Kämpfe, Cameron |
| Inclement Emerald | die meisten Kämpfe (die Teams in den Daten passen nicht zu den dokumentierten Caps) |
| Jedes Spiel | Herrscher-Pokémon und Titanen (wilde Bosse, kein Trainer) |

## Was die Listen weglassen

- **Wesen** in Spielen der Generationen 3 und 5, die sie auf eine Weise ableiten, die die App nicht nachbildet.
- **Fähigkeiten** in Generation 3, und in Generation 5, wo das Team keine festlegt.
- **Wetter** in der Naturzone von Schwert/Schild.
- **Chancen** in den Switch-Spielen sind die Seltenheitsangaben der Quelle; Karmesin/Purpur ordnet seine Pokémon nach Biom.
- **Kopfnuss-Bäume** und Geschenke in Sacred Gold, Storm Silver und Renegade Platinum.

## Aus dem Spiel übernehmen

- **Im echten Spiel geprüft** sind Feuerrot, Smaragd, HeartGold und Platin über RetroArch, mGBA und BizHawk. Rubin, Saphir, Blattgrün, Diamant, Perl, SoulSilver und die Hacks nutzen dieselbe Technik, sind aber noch nicht durchgespielt; DeSmuME ist [experimentell](../../tracking/desmume/).
- **Orden in Generation 3** kommen erst, nachdem du einmal gespeichert hast.
- **Kanto-Orden in HeartGold/SoulSilver**, Rivalen und die Liga hakt die Übernahme nicht ab; das bleibt Handarbeit.
- **Randomisierte Spiele** bringen mehr Meldungen zur Routenwahl, weil die Art nicht verrät, welcher Eintrag eines Ortes gemeint ist.
- **Selbst gezüchtete Eier** tragen als Fundort den Ort, an dem sie geschlüpft sind; Lockstep kann sie dort vorschlagen.
