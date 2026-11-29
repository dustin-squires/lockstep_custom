# Stream overlay

Lockstep can show a run live on stream: the team, the graveyard, the badges with the next fight, a few counters and a "Run / Best" pair. Every widget sits on its own green card on an otherwise see-through page, so it reads over any game footage. It works for one, two or three players (and four).

## Setting it up

1. Open the run, then **Settings → Stream overlay** (the page is `/stream?run=<run key>`).
2. Press **Create overlay link**. The link has its own key: it only *shows* the run, works without logging in (also with accounts on), and nobody can edit anything with it. **Make a new link** replaces it; the old one stops working at once, which is how to take back a link that leaked.
3. Pick the widgets, the players, the layout (side by side or stacked), the size and the language. The preview shows exactly what the link shows.
4. In OBS add a **Browser** source and paste the link as its URL.

Every widget can be its own browser source: build one link per widget (only that widget ticked) and place each one freely in the scene, the way stream layouts usually put the badges in the middle and each player's death counter next to their camera. One source with every widget works too.

**Run and best** are two numbers typed in on the same page (left empty, they are hidden). Lockstep does not link runs to each other, so the attempt counter is yours to keep.

## What it shows

| Widget | Content |
|---|---|
| Team | The team slots in order, one column (or row) per player, so SoulLink partners line up. Nicknames when the run uses them. |
| Graveyard | A tombstone with the deaths per player (who caused them, as in the Overview), or the total in a Classic run, then the newest deaths. |
| Badges and next fight | Every badge of the run, earned ones in colour, and the next open fight with its level cap. |
| Counters | Pokémon caught, deaths, routes done of all. |
| Run and best | The two numbers from the settings page. |

It updates by itself: on a self-hosted install as soon as anybody changes the run, on a public instance within 15 seconds.

## The address

The settings page builds it, but it can be written by hand:

```
/overlay/<overlay key>?w=team,badges&layout=column&p=1,2&scale=150&lang=en
```

| Parameter | Meaning | Default |
|---|---|---|
| `w` | Widgets: `team`, `graveyard`, `badges`, `counters`, `attempt` | all |
| `layout` | `row` (side by side) or `column` (stacked) | `row` |
| `p` | Only these players, numbered from 1 | every player |
| `scale` | Size in percent, 50-300 | 100 |
| `lang` | `de`, `en`, `fr`, `es`, `it` (OBS has no language cookie) | the server's default |
| `img` | `1` = load the sprites (public instance only, see below) | off |

## Self-hosted: use the home address

If Lockstep runs at home behind a login page (Cloudflare Access, a reverse proxy with authentication), OBS cannot get through it. Point OBS at the address on your home network instead, for example `http://192.168.1.20:3000/overlay/...`. The overlay itself never needs Lockstep's own login.

## Public instance: images

A public instance loads Pokémon sprites from GitHub only after consent. OBS cannot answer a banner, so the settings page has a **Load sprites** checkbox that adds `img=1` to the link; without it the overlay shows placeholders.
