# Dungeon Builder

Dungeons for tabletop games. A game master generates a dungeon or draws one, then fills its rooms
with encounters, traps, puzzles and loot. It's for the game master's eyes only: the players never
need to see it.

**It's just getting started.** The site is set up, but there's nothing to build with yet.
[docs/PLAN.md](docs/PLAN.md) says what's coming, and in what order.

It pairs with [Daedalus](https://daedalus.invigoro.me/), which makes puzzles to send to players,
[Stele](https://stele.invigoro.me/), which carves or inks text onto a weathered object,
[Sator](https://sator.invigoro.me/), which makes anagrams for puzzles, and
[Jabberwock](https://jabberwock.invigoro.me/), which writes text in made-up languages.

## Development

Requires Node.js 22.12 or newer. The repo pins 24 in [`.nvmrc`](.nvmrc).

```sh
npm install
npm run dev       # dev server with hot reload
npm test          # unit and page tests
npm run build     # type-check, then build to dist/
npm run preview   # serve the production build locally
```

The pictures are written to `public/icons/` before every dev server and build, from the
`@iconify-json/game-icons` and `@iconify-json/fa7-solid` packages. [SOURCES.md](SOURCES.md) says
where they come from, how each is credited, and how to update them.

Every push to `main` runs the tests and builds the site, and once the repository is public, deploys
it to GitHub Pages ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). Pushes to other
branches run the tests and the build without deploying
([`.github/workflows/test.yml`](.github/workflows/test.yml)).
