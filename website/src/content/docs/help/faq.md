---
title: FAQ
description: Short answers to the questions that come up most.
sidebar:
  order: 2
---

## Does Lockstep cost anything?

No. It is free, open source under the GNU AGPL v3 and a non-commercial fan project.

## Where are my runs stored?

On the computer that runs Lockstep, in one database file. Nothing is sent anywhere. On the [public instance](../../start/online/), they are stored in its database in the EU. **Settings → Backup & Import** saves a copy as a file.

## Do my friends need to install anything?

No. One person runs Lockstep; everybody else opens the run's link in a browser on the same network. To play over the internet, the host makes Lockstep reachable from outside (for example through a VPN such as Tailscale, or a reverse proxy with HTTPS).

## Can I use it without installing anything?

Yes. [lockstep-demo.vercel.app](https://lockstep-demo.vercel.app/) is a public Lockstep anyone can use: create a run and share its link. It is an experiment, good for trying things out; for your real runs, install Lockstep yourself. Auto-tracking from the game and importing your own games need your own install. See [Use it online](../../start/online/).

## Can I use it on my phone?

Yes, in the browser. With HTTPS you can also install it as an app on the home screen:

- **Android:** in Chrome, menu (⋮) → *Install app*. Edge, Samsung Internet and Firefox offer it too.
- **iPhone and iPad:** in Safari, *Share* → *Add to Home Screen*. Since iOS 16.4, Chrome, Edge and Firefox can do the same from their share menu.

## Can I try it without installing anything?

Yes, once the public demo is online: the "Try the demo" button on the start page gives you a copy of an example run (FireRed, Radical Red or Infinite Fusion) of your own for a day.

## Can Lockstep read my game?

For Generation 3 and 4 games, yes: from RetroArch, mGBA, BizHawk or DeSmuME. See [auto-tracking](../../tracking/overview/).

## Does Lockstep enforce the rules?

No. The rule switches only warn and decide what the app shows. It never refuses to save something because of a rule: your group decides.

## Why don't I see the wild Pokémon and trainers of a place?

They show only for a run played without a randomizer. Answer the question when you create the run, or change it on the Rules tab. Some games list only the level-cap fights; see [known limitations](../limitations/).

## My game is not in the list

Import it as your own game pack: **New run → Import your own game**. See [games and game packs](../../app/game-packs/).

## Is it in my language?

German, English, French, Spanish and Italian. French, Spanish and Italian interface texts are machine-translated; Pokémon and the official games' place names are official in every language.

## Where do the Pokémon pictures come from?

Lockstep downloads them from PokéAPI's sprite collection on its first start. They are never part of the program itself.

**Pokémon Infinite Fusion** runs show the sprites of the game's community instead: the hand-drawn fusion art, or the generated picture where nobody has drawn that fusion yet. Your browser loads them straight from the community's sprite server; Lockstep does not store them.

## I found a bug or have an idea

Open an issue on [GitHub](https://github.com/smiei/lockstep/issues), or use **Settings → Report a bug / Suggest a feature**.
