---
title: Overlay de stream
description: Affiche ton run en direct dans OBS, pour un à trois joueurs.
sidebar:
  order: 8
---

Lockstep peut afficher un run en direct en stream : l’**équipe**, le **cimetière** avec un compteur de morts par joueur, les **badges** avec le prochain combat, les **compteurs** et une paire **Run / Record**. Chaque élément repose sur sa propre carte verte sur une page transparente, afin de rester lisible par-dessus n’importe quelle capture de jeu.

## Mise en place

1. Ouvre le run, puis **Paramètres → Overlay de stream**.
2. Appuie sur **Créer le lien de l’overlay**. Ce lien *affiche* uniquement le run et fonctionne sans connexion ; personne ne peut rien modifier avec. **Créer un nouveau lien** le remplace, et l’ancien cesse immédiatement de fonctionner.
3. Choisis les éléments, les joueurs, la disposition (côte à côte ou empilés), la taille et la langue. L’aperçu montre exactement ce que le lien affiche.
4. Dans OBS, ajoute une source **Navigateur** et colle le lien dans le champ URL.

**Une source par élément** fonctionne le mieux pour la plupart des mises en page : génère un lien par élément et place chacun librement, par exemple les badges au centre et le compteur de morts de chaque joueur près de sa caméra. Une seule source contenant tous les éléments fonctionne aussi.

**Run et record** sont deux nombres que tu saisis sur la même page ; laissés vides, ils restent masqués.

## Étape par étape dans OBS

1. Dans OBS, sélectionne ta scène et appuie sur **+** sous *Sources*, puis sur **Navigateur**.
2. Donne-lui un nom, par exemple « Lockstep badges », puis clique sur **OK**.
3. Colle le lien de l’overlay dans **URL**. Règle **Largeur** et **Hauteur** : toute la scène (1920 × 1080) pour une source regroupant tout, ou environ la taille de l’élément pour un élément seul.
4. Laisse « Utiliser un débit d’images personnalisé » désactivé et coche **Rafraîchir le navigateur lorsque la scène devient active** si tu changes souvent de scène.
5. Appuie sur **OK**, puis déplace et redimensionne la source dans l’aperçu.

## Exemples de dispositions

**Deux joueurs, côte à côte** (deux écrans de jeu, deux caméras) :

| Élément | Réglages du lien | Emplacement |
|---|---|---|
| Équipe | élément *Équipe*, disposition *Empilés* | une colonne entre les deux écrans de jeu ; les paires sont alignées |
| Badges et prochain combat | élément *Badges et prochain combat* | centré sous les écrans de jeu |
| Cimetière | élément *Cimetière*, joueur 1 uniquement (et un second pour le joueur 2) | chacun à côté de la caméra de son joueur |
| Run et record | élément *Run et record*, disposition *Empilés* | entre les caméras |

**Solo :** une source avec *Équipe* (côte à côte) au-dessus du jeu, une autre avec *Badges et prochain combat* et *Compteurs* en dessous.

**Trois joueurs :** l’équipe empilée en trois colonnes fonctionne le mieux à côté des écrans de jeu ; les cimetières par joueur près de chaque caméra.

## Bon à savoir

- L’overlay se met à jour tout seul dès que quelqu’un modifie le run.
- Si Lockstep tourne chez toi derrière une page de connexion, pointe OBS vers son adresse sur ton réseau local (par exemple `http://192.168.1.20:3000/overlay/...`) : OBS ne peut pas passer une page de connexion.
- L’adresse peut s’écrire à la main : `?w=team,badges&layout=column&p=1,2&scale=150&lang=en`. Tous les paramètres sont détaillés dans la [documentation de l’overlay](https://github.com/smiei/lockstep/blob/master/docs/overlay.md).
