---
title: Stream overlay
description: Show the run live in OBS, for one to three players.
sidebar:
  order: 8
---

Lockstep can show a run live on stream: the **team**, the **graveyard** with a death counter per player, the **badges** with the next fight, **counters** and a **Run / Best** pair. Every widget sits on its own green card on an otherwise see-through page, so it reads over any game footage.

## Setting it up

1. Open the run, then **Settings → Stream overlay**.
2. Press **Create overlay link**. The link only *shows* the run and works without logging in; nobody can edit anything with it. **Make a new link** replaces it, and the old one stops working at once.
3. Choose the widgets, the players, the layout (side by side or stacked), the size and the language. The preview shows exactly what the link shows.
4. In OBS add a **Browser** source and paste the link as its URL.

**One source per widget** works best for most layouts: build one link per widget and place each freely, for example the badges in the middle and each player's death counter by their camera. One source with every widget works too.

**Run and Best** are two numbers you type in on the same page; left empty, they are hidden.

## Step by step in OBS

1. In OBS, select your scene and press **+** under *Sources*, then **Browser**.
2. Name it, for example "Lockstep badges", and press **OK**.
3. Paste the overlay link into **URL**. Set **Width** and **Height**: the whole scene (1920 × 1080) for one source with everything, or roughly the widget's size for a single widget.
4. Leave "Use custom frame rate" off and tick **Refresh browser when scene becomes active** if you switch scenes often.
5. Press **OK**, then drag and resize the source in the preview.

## Example layouts

**Two players, side by side** (two game screens, two cameras):

| Widget | Link settings | Where |
|---|---|---|
| Team | widget *Team*, layout *Stacked* | a column between the two game screens; the pairs line up |
| Badges and next fight | widget *Badges and next fight* | centred under the game screens |
| Graveyard | widget *Graveyard*, player 1 only (and a second one for player 2) | each next to its player's camera |
| Run and best | widget *Run and best*, layout *Stacked* | between the cameras |

**Solo:** one source with *Team* (side by side) above the game, one with *Badges and next fight* and *Counters* below it.

**Three players:** the team stacked as three columns works best beside the game screens; graveyards per player by each camera.

## Good to know

- The overlay updates by itself as soon as anybody changes the run.
- If Lockstep runs at home behind a login page, point OBS at its address on your home network (for example `http://192.168.1.20:3000/overlay/...`): OBS cannot click through a login.
- The address can be written by hand: `?w=team,badges&layout=column&p=1,2&scale=150&lang=en`. All parameters are explained in the [overlay documentation](https://github.com/smiei/lockstep/blob/master/docs/overlay.md).
