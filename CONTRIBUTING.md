# Contributing

Thanks for helping. The most useful contributions are **game data**: new games and ROM hacks, and corrections to existing ones.

## Games and ROM hacks

A game is a pack of small files: its places in playing order and its boss fights with their level caps. Lists of the wild Pokémon and trainers per place are optional. Everything is in **[docs/game-packs.md](docs/game-packs.md)**: the format, a text-list shortcut (`npm run pack -- from-text`), and how to check your pack with `npm run validate:packs`. Every pull request that touches `data/games/` is checked automatically.

- **Just for your own group?** A pack can also be imported in the app (**New Run → Import your own game**), no pull request needed.
- **Want a game but can't build the pack?** Open an issue with the *Add a game or ROM hack* template and name your sources.
- **Found a wrong route, order, level cap or name?** Use the *Report a data mistake* template.
- **Sources:** the included packs were checked against the games' own data where that was possible; what the lists leave out is in [known limitations](docs/known-limitations.md). Corrections from playing through a game are very welcome.

## Translations

German and English are maintained by hand. French, Spanish and Italian were machine-translated, in the app and on the website; corrections are welcome.

- **App:** `src/lib/i18n/dictionary.ts`.
- **Website and guide:** `website/src/content/docs/<language>/` for the pages, `website/src/i18n/<language>.json` for the landing page.
- **Names:** Pokémon names come from PokéAPI and the official games' place names from PokéWiki (`scripts/localize-places.mjs`), so they are the official ones. A wrong place name is best fixed at its source: on PokéWiki, or in `data/shared/place-name-overrides.json` for labels that are not one place. ROM hacks keep their English names, as in the game.

## Code

[docs/development.md](docs/development.md) covers the setup, scripts, tests and the website. Before a pull request:

```bash
npm test
npm run lint
npm run build
```

For a change under `website/`, also run `npm run build` there.

## Security

Please don't report security problems as a public issue; see [SECURITY.md](SECURITY.md).

## Licensing

- **Your contributions** are licensed under the GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later), like the project's own code and data.
- **Data from another project:** keep that project's license and name it in the pull request, so it can be credited in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- **No Pokémon artwork:** never add sprites, covers, trainer pictures or other Pokémon artwork to the repository. The app downloads them when it is set up.
