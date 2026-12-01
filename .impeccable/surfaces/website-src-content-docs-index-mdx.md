---
version: 1
slug: "website-src-content-docs-index-mdx"
primary_target: "website/src/content/docs/index.mdx"
related_targets: ["website/src/content/docs/de/index.mdx","website/src/components/Hero.astro","website/src/styles/lockstep.css"]
---

Scope: the website's landing page (EN `index.mdx`, DE `de/index.mdx`), mode Persuade. Guide pages stay Starlight (Read), only re-skinned by the shared CSS.
Audience: Nuzlocke/SoulLink players finding Lockstep from Reddit, GitHub or a stream; job: understand in seconds that it is a SoulLink tracker live on every device, then install (Docker first, Windows second).
Proof: the app itself at work (drawn live demo now; real screenshots with sprites as external GitHub attachment URLs in `website/src/lib/shots.ts` once the user uploads them). No invented claims, numbers or testimonials.
Constraints: no Pokémon artwork in the repo; reduced motion honoured; five-language later (10.4), EN + DE now.

## Direction contract
THESIS: The page proves "in lockstep" instead of saying it: two devices on one green field, a catch entered on the phone lands on the laptop. It refuses the centred headline over a row of icon cards.
OWN-WORLD: Lockstep's Naturkunde-Sammlung: bottle-green shell field (#0f3d30) owning the first viewport, sage ground and white trays below, hairline rules, 4/6px corners, the double-ruled specimen label in Red Hat Mono as the travelling object, Familjen Grotesk display at tight tracking, caught green and label red as the only state colours.
STORY: visitor sees the claim and the two devices sync; reads three device spreads (track, SoulLink together, from the game + overlay) with short check lists; skims the rest (battle, journey, clauses, games); installs.
FIRST VIEWPORT: full-bleed green field; left column ~36%: three-line headline, one paragraph, Docker (primary, pale on green) + Windows button, mono data line. Right ~64%: laptop (Encounter tab, two player columns) overlapped by a phone; a specimen label travels phone → laptop, the route row turns caught green on both, then Mt. Moon turns red on both. Primary action in the left column, above the fold.
FORM: "Live im Gleichschritt", 5 of my 7 grounded structures (dealt lead, user locked it), seed:d47db8b70111f543
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
