# Minos

Dungeons for tabletop games. A game master generates a dungeon or draws one, in squares or hexes,
fills it with encounters, traps and loot to suit the party, and changes whatever they like. It's for
the game master's eyes only: the players never need to see it. It's named after Minos, the king who
had Daedalus build the Labyrinth.

**Live site:** https://minos.invigoro.me/

It has the creatures and magic items of D&D's free rules, for 2014 and for 2024. For any other game, it
fills a dungeon from lists of your own. [docs/PLAN.md](docs/PLAN.md) says what's coming, and in what
order.

## Using it

- **Start a dungeon** from the home page, with squares or hexes, up to 100 by 100, and every room
  numbered and named. There are fifteen kinds of place: a dungeon, castle, cave, labyrinth, forest,
  temple, crypt, abandoned city, sewers, mine, docks, ship, wizard's tower, volcano and underworld. Or
  start with an empty level, and draw it yourself.
- **Make kinds of place of your own:** change a place's settings, and what it's filled with, then keep that
  under a name of yours. It's there to choose for any level, and for new dungeons.
- **Fill it** for a party of any size and level, in one click: encounters, traps, things in the way,
  people, sights and loot, to suit each room. The room furthest in has a hard fight and the best loot.
  Settings say how much there is of each, and how dangerous it is.
- **Choose the rules:** D&D 2014, D&D 2024, or another game, which has no D&D in it and calls its money
  whatever you say. A dungeon can change to others later. It lists what goes by another name there, to
  swap one at a time or all at once, and what isn't there at all, to replace or leave.
- **Reroll it** until it suits: the whole level, one room, an area you drag across, or only its doors
  and ground or its names. Settings change how crowded it is, how many loops and doors it has, and
  more. Every room can always be reached from the way in. What's in the rooms can be rerolled too, for
  the level, a room, one pin, or one thing among its loot.
- **Keep what you like:** anything you change is locked, and rerolling works round it. You can lock or
  unlock any room, area or pin yourself.
- **Go down, or up:** add a level above or below, generated or drawn, and stairs join it to the one
  you're on. Go between them by their stairs, from the map's corner, or with Page Up and Page Down. A
  level can show the next one faintly, to line them up, and rerolling never loses its stairs.
- **Draw it:** Block digs out a room in one drag. Paint and Erase work cell by cell, with water, lava,
  rubble and other ground. Doors puts doors, walls, windows and the like between open cells. Rooms
  makes an area you've painted a room.
- **Write it up:** each room has a number, a name, text to read aloud, and notes.
- **Add your own:** Pins puts an encounter, trap, challenge, puzzle, inscription, loot, character, feature,
  stairs or note on the map, each with its own things to fill in. Drag them, copy them, and give them
  any of 6,000 pictures. A pin can also open doors, with a key, a lever or an answer. Stairs can be a
  ladder, a shaft, a trapdoor or a portal instead, and lead to any level.
- **See how hard it is:** give an encounter creatures, and it says how hard that is for the party. Those
  from D&D's free rules link to the page they're on.
- **Use your own lists** of creatures, whole encounters and loot, beside D&D's or instead of them. Type
  one, paste it in, or bring it from a spreadsheet as a CSV file. Only a name is needed. A line can also
  say how many there are, how dangerous or valuable, how often it comes up, where it suits, and a page
  number. Each list can be used in every dungeon or only in some.
- **Roll on loot tables,** with dice in them, and other tables. Roll on one by itself, or have it mixed
  into the rest. You can also keep any single thing you like, to turn up again. A tally adds up the
  money and magic items.
- **Make its puzzles and inscriptions** in Daedalus and Stele. They open with what you've written
  already in, and you paste their links back into the pin.
- **Find anything** by searching the rooms and pins, or showing only some kinds.
- **Check it:** the side panel lists what looks like a mistake on any level, such as a room that can't be
  reached, a key behind its own door, or a puzzle with no link.
- **Move around:** drag with Select, or hold Space with any tool. Scroll or pinch to zoom, and Fit
  shows the whole level. Every tool shows its key when you point at it.
- **Undo** takes back anything, with Ctrl+Z.

Dungeons are saved as they're drawn, in the browser they were made in, and nothing is sent anywhere.
Browsers can clear what sites keep, so export them to a file now and then. The file also moves them to
another browser, along with your lists and your own kinds of place. One dungeon's file takes the lists it
uses with it.

How hard an encounter is, and what magic items are worth, are measured by the free 2024 rules, as the
2014 ones don't say. The traps, treasure and everything else were written for this site.
[SOURCES.md](SOURCES.md) says what's from where, with the credit both sets of rules ask for.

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

Every push to `main` runs the tests, builds the site and deploys it to GitHub Pages ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). Pushes to other
branches run the tests and the build without deploying
([`.github/workflows/test.yml`](.github/workflows/test.yml)).
