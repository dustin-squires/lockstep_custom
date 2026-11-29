---
title: Nuzlocke basics
description: The rules of a Nuzlocke, and what Lockstep keeps track of for you.
sidebar:
  order: 1
---

A Nuzlocke is a self-imposed challenge for any Pokémon game. There is no official rulebook; groups agree on their own. Almost every Nuzlocke shares the two core rules, and most add a few of the common ones below.

## The two core rules

1. **First encounter only.** In each area you may catch only the first wild Pokémon you meet. If it flees or faints, that area is used up.
2. **Fainted means dead.** A Pokémon that faints is dead: release it or put it in a box for good.

Lockstep follows both: each route takes one entry per player, marked *Caught*, *Fled* or *Killed*, and a dead Pokémon moves to the **Memorial**.

## Common additions

| Rule | What it means | In Lockstep |
|---|---|---|
| Nicknames | Every catch gets a nickname, so you bond with it. | Optional nickname field (10 characters, as in the game); the rule switch *Nicknames* shows them everywhere. |
| Species Clause (dupes clause) | An encounter with a species you (or anybody) already caught does not count; you may look for the next one. | [Species Clause](../clauses/) warns on a duplicate and greys it out in the route list. |
| Shiny Clause | A shiny may always be caught, on top of the area's catch. | The sparkle button on an entry; a shiny never locks its family. |
| Static encounters | Gift and legendary Pokémon follow their own rule. | Static places are marked; the *Statics* switch decides whether they count and whether they are exempt from the Species Clause. |
| Level caps | Your team may not go above the level of the next boss. | The [Journey](../../app/journey/) and the side rail show the cap; see [level caps](../level-caps/). |
| No items in battle | Many groups ban healing items during fights. | A house rule: write it in the Rules tab's own rule text. |

## House rules

The **Rules** tab has a free text field (Markdown) for the rules your group agreed on. Every player sees the same text, and rule presets carry it to your next run.

:::tip
Lockstep's rule switches only ever **warn**. It never refuses a save because of a rule: your group decides.
:::
