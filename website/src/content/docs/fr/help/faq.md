---
title: FAQ
description: Des réponses courtes aux questions les plus fréquentes.
sidebar:
  order: 2
---

## Est-ce que Lockstep coûte quelque chose ?

Non. Il est gratuit, open source sous licence GNU AGPL v3, et c’est un projet de fans non commercial.

## Où sont stockés mes runs ?

Sur l’ordinateur qui fait tourner Lockstep, dans un seul fichier de base de données. Rien n’est envoyé ailleurs. Sur l’[instance publique](../../start/online/), ils sont stockés dans sa base de données, dans l’UE. **Paramètres → Sauvegarde & Import** enregistre une copie sous forme de fichier.

## Mes amis doivent-ils installer quelque chose ?

Non. Une seule personne fait tourner Lockstep ; tous les autres ouvrent le lien du run dans un navigateur sur le même réseau. Pour jouer via Internet, l’hôte rend Lockstep accessible de l’extérieur (par exemple via un VPN comme Tailscale, ou un reverse proxy avec HTTPS).

## Puis-je l’utiliser sans rien installer ?

Oui. [lockstep-demo.vercel.app](https://lockstep-demo.vercel.app/) est un Lockstep public ouvert à tous : crée un run et partage son lien. C’est une expérience, idéale pour essayer ; pour tes vrais runs, installe Lockstep toi-même. Le suivi automatique depuis le jeu et l’import de tes propres jeux demandent ta propre installation. Voir [Utiliser en ligne](../../start/online/).

## Puis-je l’utiliser sur mon téléphone ?

Oui, dans le navigateur. Avec HTTPS, tu peux aussi l’installer comme application sur l’écran d’accueil :

- **Android :** dans Chrome, menu (⋮) → *Installer l’application*. Edge, Samsung Internet et Firefox le proposent aussi.
- **iPhone et iPad :** dans Safari, *Partager* → *Sur l’écran d’accueil*. Depuis iOS 16.4, Chrome, Edge et Firefox le permettent aussi depuis leur menu de partage.

## Puis-je l’essayer sans rien installer ?

Oui, dès que la démo publique est en ligne : le bouton « Essayer la démo » sur la page d’accueil te donne ta propre copie d’un run d’exemple (Rouge Feu, Radical Red ou Infinite Fusion) pendant une journée.

## Lockstep peut-il lire mon jeu ?

Pour les jeux des générations 3 et 4, oui : depuis RetroArch, mGBA, BizHawk ou DeSmuME. Voir [suivi automatique](../../tracking/overview/).

## Lockstep impose-t-il les règles ?

Non. Les interrupteurs de règles ne font qu’avertir et choisir ce que l’application affiche. Elle ne refuse jamais d’enregistrer quelque chose à cause d’une règle : c’est ton groupe qui décide.

## Pourquoi je ne vois pas les Pokémon sauvages et les Dresseurs d’un lieu ?

Ils n’apparaissent que pour un run joué sans randomizer. Réponds à la question lors de la création du run, ou change le réglage dans l’onglet Règles. Certains jeux ne listent que les combats de level cap ; voir [limites connues](../limitations/).

## Mon jeu n’est pas dans la liste

Importe-le sous forme de pack de jeu personnalisé : **Nouveau run → Importer votre propre jeu**. Voir [jeux et packs de jeu](../../app/game-packs/).

## Est-ce disponible dans ma langue ?

Allemand, anglais, français, espagnol et italien. Les textes d’interface en français, espagnol et italien sont traduits automatiquement ; les noms des Pokémon et ceux des lieux des jeux officiels sont officiels dans chaque langue.

## D’où viennent les images des Pokémon ?

Lockstep les télécharge depuis l’archive de sprites de PokéAPI lors de son premier démarrage. Elles ne font jamais partie du programme lui-même.

Les runs de **Pokémon Infinite Fusion** affichent à la place les sprites de la communauté du jeu : la fusion dessinée à la main ou, si personne ne l’a encore dessinée, l’image générée. Ton navigateur les charge directement depuis le serveur de sprites de la communauté ; Lockstep ne les stocke pas.

## J’ai trouvé un bug ou j’ai une idée

Ouvre une issue sur [GitHub](https://github.com/smiei/lockstep/issues), ou passe par **Paramètres → Signaler un bug / Proposer une fonction**.
