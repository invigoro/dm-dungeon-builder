# Dungeon Builder

Dungeons for tabletop games. A game master draws a dungeon's map, in squares or hexes, and writes
what's in each room. It's for the game master's eyes only: the players never need to see it.

**It's early days.** Dungeons can be drawn and kept, but not yet generated or filled with encounters
and loot. [docs/PLAN.md](docs/PLAN.md) says what's coming, and in what order.

## Using it

- **Start a dungeon** from the home page, with squares or hexes, up to 100 by 100.
- **Draw it:** Block digs out a room in one drag. Paint and Erase work cell by cell, with water, lava,
  rubble and other ground. Doors puts doors, walls, windows and the like between open cells. Rooms
  makes an area you've painted a room.
- **Write it up:** each room has a number, a name, text to read aloud, and notes.
- **Move around:** drag with Select, or hold Space with any tool. Scroll or pinch to zoom, and Fit
  shows the whole level. Every tool shows its key when you point at it.
- **Undo** takes back anything, with Ctrl+Z.

Dungeons are saved as they're drawn, in the browser they were made in, and nothing is sent anywhere.
Browsers can clear what sites keep, so export them to a file now and then. The file also moves them to
another browser.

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
