# Dungeon Builder implementation plan

A tool for game masters to build a dungeon and run it. It generates a level, or the game master
draws one, and any generated level can be redrawn by hand. Icons on the map hold what's there:
encounters, traps, challenges, puzzles, inscriptions and loot. The players never need to see it.

It grew out of the maze in [Daedalus](https://daedalus.invigoro.me/), but it isn't a puzzle. A
maze there is something players solve; a dungeon here is something the game master reads from. That
changes two things:

- **Nothing is secret.** There are no player links, fingerprints or seals.
- **Everything is editable, always.** What's stored is the dungeon itself, not a seed and a list of
  changes.

The site must be static, hosted on GitHub Pages, and everything runs in the browser.

**Current phase:** Phase 0 (setup) is done. Phase 1 is next, once Tim has settled the
[open questions](#open-questions).

## What was asked for, and where it is

| Asked for | Where | Phase |
| --- | --- | --- |
| Procedural generation, various sizes | [Generating](#generating) | 2 |
| Square grid, perhaps hexes | [The grid](#the-grid) | 1 |
| Moving round the map and editing it | [The editor](#the-editor) | 1 |
| Custom creation, and editing what's generated | [The editor](#the-editor), [Rerolling](#rerolling-without-losing-work) | 1, 2 |
| Icons with descriptions | [Pins](#pins) | 3 |
| Links to Daedalus and Stele | [Sister sites](#sister-sites) | 3 |
| Multiple levels | [Levels](#levels) | 4 |
| Random loot, and custom loot | [Loot](#loot) | 5 |
| Settings and presets for kinds of dungeon | [Presets](#presets) | 2, 6 |
| Other features worth having | [Proposed extras](#proposed-extras) | 3 to 7 |

## The dungeon

### The grid

A level is a grid of cells, square or hexagonal. The engine never assumes four sides: it asks a
**topology** for a cell's neighbours, its edges, its corners (for drawing) and the cell under a
point (for clicking). There are two topologies, and the same tests run on both. This comes first
because it's the one thing that would be costly to add later.

- Hexes are pointy-topped, in rows, so cells are stored row by row as squares are.
- A level is one or the other. Changing it means starting the level again.
- Sizes are named (small, medium, large, huge) or the game master's own, up to 100 by 100.
- A cell is 5 ft by default. It's a label for measuring and printing, and can be changed.

### Cells, edges and rooms

- **Each cell has a ground:** solid, or floor, or a kind of it: water, deep water, lava, chasm,
  rubble, undergrowth, planking. Solid is whatever the preset says it is: rock in a cave, trees in a
  forest, open water at the docks.
- **Walls draw themselves** wherever floor meets solid.
- **Each edge between two floor cells can hold something:** a wall, a door, a locked, secret or
  barred door, a portcullis, a window, an archway. So a castle can have thin walls between rooms,
  and a cave can have none.
- **A room is a set of cells with a number,** a name, text to read aloud, and notes. The
  generator makes rooms as it goes. By hand, clicking an area makes it a room, filling out to its
  walls and doors.

### Levels

A dungeon is an ordered list of levels, each with its own size, preset and grid. A castle can stand
over cellars, which open into a cave.

- **Ways between levels** are pairs: stairs, a ladder, a shaft, a trapdoor, a portal. Each end is a
  pin, and following it opens the other level there.
- A level can show the one above or below faintly, to line stairs up.
- Taking away a level says which ways lead nowhere, and offers to take them away too.

## Generating

Each level is generated in steps, each from the level's seed, so that a step can be rerolled alone:

1. **Layout:** which cells are floor.
2. **Joining:** every area reached from the way in, by adding passages where one isn't.
3. **Edges and ground:** doors, water, lava, rubble.
4. **Rooms:** numbered from the way in, each given a purpose from the preset (guardroom, shrine).
5. **Stocking:** encounters, traps, challenges and loot, as thickly as asked.

There are five layouts, and every preset is one of them with settings:

| Layout | How it's made | Suits |
| --- | --- | --- |
| Rooms and passages | rooms placed apart, joined by the shortest set of passages, then a few loops | dungeon, crypt, temple, sewer |
| Packed rooms | a building split again and again, with thin walls and doors | castle, manor, tower, ship |
| Caverns | noise smoothed into caves, then joined | cave, volcano, underworld |
| Maze | Daedalus's winding and branching mazes | labyrinth, catacombs, mine |
| Open ground | clearings and paths among obstacles | forest, docks, ruins |

**The promise:** every room can be reached from the way in. If the only way is a secret door, the
room list says so.

### Presets

A preset is data, not code: a layout and its settings, what solid is, colours, grounds, what rooms
are for, what to stock them with, and which Stele material its inscriptions use. Adding one takes
one file.

- **Phase 2, one for each layout:** dungeon, castle, cave, labyrinth, forest.
- **Phase 6:** underground volcano, docks, crypt, temple, sewers, mine, wizard's tower, ship,
  ruins, underworld.
- **The game master's own:** any preset's settings can be changed and kept under a new name.

Settings show plain choices first (size, how crowded, how many loops, how dangerous), with the
layout's own numbers behind **More settings**.

### Rerolling without losing work

- 🎲 rerolls the whole level, one step (loot alone, say), one room, or a dragged area.
- A room or a pin can be **locked**, and rerolling works round it.
- Anything changed by hand is locked at once. Rerolling says what it will keep.
- Every reroll can be undone.

## The editor

- **The map** fills the page. Drag to pan (or hold Space), wheel or pinch to zoom, and **Fit** shows
  the whole level.
- **Tools:** select, paint ground, erase, rectangle, room, edge (walls and doors), pin, and stairs.
  Each has a key.
- **A side panel** shows whatever is selected: a cell, a room, a pin or the level. On a phone it's a
  sheet at the bottom.
- **The room list** is the dungeon as a published adventure keys it: 1. Guardroom, 2. Collapsed
  shrine. Choosing one goes there.
- **Undo and redo** cover everything, generating included.

The map is SVG, as Daedalus's boards are, so icons stay sharp and pins are real buttons. A level of
100 by 100 is 10,000 cells, too many to draw one by one, so each ground is one path, all the walls
are one path, and clicks are worked out from the pointer's place. If that's still slow, only the
ground moves to a canvas.

## Pins

A pin is an icon in a cell with something to say. There's one to a cell.

- **Kinds:** encounter, trap, challenge, puzzle, inscription, loot, character, feature, way between
  levels, and note. Each has its own colour and starting icon. Any icon can be swapped for one of
  the 6,000 in Daedalus's picker.
- **Every pin has** a title, text to read aloud, and notes for the game master.
- **Some kinds have more:**
  - **Encounter:** creatures and how many, what they're doing, and how hard it is.
  - **Trap:** how it's noticed, how it's disarmed, what sets it off, and what it does.
  - **Challenge:** what stands in the way, and ways past it with their DCs.
  - **Loot:** a list of items, and what guards or hides it.
  - **Puzzle and inscription:** see below.
- **Clicking a pin** opens it in the side panel. Pins can be dragged, copied, searched and filtered
  by kind.

## Sister sites

The sites share nothing in the browser, as each has a domain of its own, so links carry everything.
Both formats below were tested against each site's own code on 2026-12-29.

### Daedalus

- **Make it in Daedalus:** a puzzle pin picks a kind (turning discs, word guess, maze, trapped
  floor, pedestals, cipher, braziers) and opens the maker with the pin's title and introduction
  already in. All seven kinds accept a link holding only those. A trapped floor (3 to 20 squares a side)
  or a maze (4 to 30) can also open at the room's own size.
- **Bring it back:** the game master pastes the puzzle's links into the pin. The maker link opens it
  to change, and the player link is there to copy at the table. The pin reads the title and kind
  from the link.
- The maker link holds the answer. That's fine here, and it's left out of anything made for
  players.

### Stele

- An inscription pin holds the words, a material and a lettering. **Open in Stele** opens it already
  carved. All 13 of Stele's materials accept this.
- The preset picks the first material: marble in a temple, wood at the docks, bark in a forest.

### Jabberwock and Sator

These are linked from the inscription pin, for text in a made-up language or an anagram. They're
plain links to start with.

If Daedalus or Stele changes its link format, this site's links break without a sound. So each
format lives in one file here, with a test, and the plan for each of those sites should say that
this one depends on it.

## Loot

- **Random loot** suits the party's level and the preset: coins, gems and art, everyday things
  (a drowned sailor's boots at the docks), and magic items by rarity.
- **Any item can be locked,** changed or rerolled alone.
- **Custom loot:** write an item straight into a pin, or keep it in **Your items** to use again.
- **Custom tables:** rows with weights, dice (`2d6 gp`), and other tables inside them. A table can
  be used alone, or mixed into the random loot.
- **A tally** shows the gold and magic items on each level, and in the whole dungeon.

### Where it comes from

The **System Reference Document 5.2.1** is free to use under CC BY 4.0, with a set attribution. Its
PDF was checked on 2026-12-29:

- **It has** magic items with their rarities, values by rarity, monsters with their CR and XP,
  example traps, and an XP budget for each character by level.
- **It doesn't have** random treasure tables. Those are in the Dungeon Master's Guide, which isn't
  free to use. So the tables here are written from scratch, and must not be copied from it.
- **Credit:** once anything from it is used, the site and SOURCES.md must both say, word for word:

  > This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of
  > the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the
  > Creative Commons Attribution 4.0 International License, available at
  > https://creativecommons.org/licenses/by/4.0/legalcode.

  It asks for no other attribution to Wizards of the Coast. The site may say "compatible with fifth
  edition" or "5E compatible".

## Saving

- **In the browser,** as it's built, in IndexedDB. Daedalus keeps puzzles in localStorage, which
  holds about 5 MB for a whole site. That's plenty for puzzles, but a few dozen dungeons full of
  notes could fill it.
- **The page always says** whether the dungeon is saved. Daedalus lets a failed save pass quietly,
  but losing weeks of notes would be much worse than losing a puzzle.
- **To a file:** one dungeon or all of them, exported and imported. This is the real backup, as
  browsers can clear what sites store.
- **The address** holds only the dungeon's id (`#d=…`), not the dungeon, which would be too long.
- **Share a link** packs a small dungeon into a link, for another game master. It says when one is
  too long, and offers the file instead.
- Anything read from a link or a file is untrusted: every field is checked, and lengths are capped.

## Proposed extras

None of these were asked for. The first five are in the phases below because they add the most for
the work. The rest wait in the backlog for Tim to choose.

**In the phases:**

1. **At the table** (Phase 7): a mode for running the game, where nothing can be moved by accident.
   Tick off pins as cleared, sprung or looted, mark rooms as explored, and keep a party marker. It
   resets for another group.
2. **Print it** (Phase 7): the map and its room key, laid out as a published adventure.
3. **A map for the players** (Phase 7): a picture with no pins, numbers or secret doors, at a set
   number of pixels to a square, so it lines up in Roll20 or Foundry.
4. **How hard is it?** (Phase 5): give the party's size and level, and each encounter says low,
   moderate or high, from the SRD's XP budget. Creatures come from the SRD or are typed in.
5. **Dungeon check** (Phase 3): warns of rooms that can't be reached, stairs that lead nowhere, a
   puzzle with no link, and a key locked behind its own door.

**In the backlog:**

- **Locks and keys:** the generator places a key, then the door it opens, always in an order that
  can be solved.
- **Wandering monsters:** a table for each level, and a counter for torches and time.
- **Room stamps:** keep a room with everything in it, and place it in another dungeon.
- **Room text:** a few sentences to read aloud, written from the preset's tables.
- **A name for the dungeon,** its history, and rumours that point to rooms.
- **Factions:** who holds which rooms, shown as a tint.
- **Universal VTT export:** walls, doors and lights, for Foundry and others.
- **Measuring:** distance, light and the shortest way between two rooms.
- **To Daedalus as a maze:** send part of a level for the players to explore by lantern. This needs
  a small change to Daedalus, whose mazes are a seed and changes.
- **Offline use,** for tables with poor signal.

## Stack and hosting

- **Vite + React + TypeScript**, set up as Daedalus is, with **Vitest** and **Testing Library**.
- **Node 24**, pinned in `.nvmrc`. Anything from 22.12 up works.
- **No other libraries** in the site itself. `fake-indexeddb` joins the tests in Phase 1.
- [`deploy.yml`](../.github/workflows/deploy.yml) tests, builds and deploys every push to `main`.
  [`test.yml`](../.github/workflows/test.yml) runs the same checks on other branches.
- **Before it can go live,** in this order:
  1. Make the repository public, unless the account has a paid plan.
  2. Set Settings → Pages → Source to GitHub Actions.
  3. Push to `main`.
  4. Set the custom domain, with a CNAME record pointing at `invigoro.github.io`.
- **Fully static.** Nothing is sent anywhere.

## Project layout

What exists now is marked •. The rest is planned.

```
.claude/skills/dungeon-dev/   • how to work on this repository, for Claude
.github/workflows/            • deploy.yml (main → Pages), test.yml (other branches)
docs/PLAN.md · SOURCES.md     • this file; where the pictures come from
scripts/                      • build-icons.ts (before dev and build), icon-authors.ts (by hand)
src/
  main.tsx · style.css        • opens the page
  kit/                        shared, with nothing about dungeons in it
    packing.ts · rng.ts       • links packed and unpacked; seeded random numbers
    icons.ts · storage.ts     • pictures; small things kept in the browser
    site.ts                   • the site's name
    library.ts                saved dungeons, in IndexedDB
  engine/                     plain TypeScript: no React, no DOM
    topology/                 square and hex
    dungeon.ts · read.ts      the dungeon, and reading one from untrusted data
    edit.ts · history.ts      every change to a dungeon; undo and redo
    paths.ts · check.ts       what can be reached; the dungeon check
    generate/                 a file for each step, and each layout
    stock/ · loot/            filling rooms; loot tables and dice
  presets/                    a file for each preset, and the list of them
  srd/                        creatures and magic items, loaded only when needed
  sisters/                    links to Daedalus and Stele
  ui/
    Home.tsx · Site.tsx       • the home page and its frame
    IconPicker.tsx · IconCredit.tsx   • choosing a picture; naming its maker
    map/ · panels/            the map and its tools; the side panel
```

## Milestones

Each phase ends with something usable, and is tested on a phone's width as well as a desktop.

**Phase 0: Setup.** *(done. The kit, the icon scripts and the picture picker are copies of
Daedalus's, with their tests. The site has a placeholder home page. Not yet pushed or live: see
[Stack and hosting](#stack-and-hosting).)*

**Phase 1: Draw a dungeon.**
- Both topologies, the dungeon's data, and every edit with undo and redo.
- The map: pan, zoom, paint, walls, doors, and rooms with names and notes.
- Saving, the list of dungeons on the home page, and files.
- *Done when* a level with ten rooms can be drawn by hand, in squares and in hexes, closed, and
  found again the next day; and a 100 by 100 level pans smoothly.

**Phase 2: Generate one.**
- The five layouts, joining, doors and ground, and numbered rooms.
- The first five presets, sizes and settings.
- Rerolling the level, a step, a room or an area, with locks.
- *Done when* a thousand seeds for each preset, square and hex, all give levels with every room
  reachable, and a generated castle can have one wing redrawn and the rest rerolled round it.

**Phase 3: Fill it.**
- Pins of every kind, the room list, search and filters.
- Daedalus and Stele, out and back.
- The dungeon check.
- *Done when* a real session's level can be keyed in full, with a Daedalus puzzle and a Stele
  inscription opened from it.

**Phase 4: Go down.**
- Several levels, ways between them, and the faint level above or below.
- *Done when* a castle, its cellars and the cave below can be walked by their stairs.

**Phase 5: Stock it.**
- Random and custom loot, tables, and the tally.
- Creatures, how hard an encounter is, traps and challenges.
- *Done when* one click gives a generated level that could be run that night, and the game
  master's own loot table feeds it.

**Phase 6: More places.**
- The other ten presets, and presets of the game master's own.

**Phase 7: At the table.**
- Running mode, printing, and the players' map.
- *Done when* it has run a real session.

**Why this order:** drawing comes before generating because the map, its data and undo are needed by
both. Levels are in the data from Phase 1, so Phase 4 is mostly pages. If pins matter to you sooner
than generating, Phases 2 and 3 can swap.

## Risks

- **Generated dungeons that feel samey.** Layout alone won't fix this. What makes a room
  memorable is its purpose and contents, so presets need well-written tables, and that's
  most of the work in Phases 5 and 6.
- **Hexes doubling the work.** Rectangular rooms look ragged on hexes, so hex rooms are grown from
  their middles instead. Packed rooms suit hexes worst, and may be left out for them.
- **Big levels on a phone.** Phase 1 measures a 100 by 100 level before anything's built on it.
- **Losing work.** See [Saving](#saving).
- **Too many controls.** Generating should take one click from the home page, with everything else
  there to be found later.

## Decisions

Made while planning. Any can be changed before Phase 1.

- **The dungeon is stored, not its seed.** Daedalus keeps a seed and changes, which suits a maze.
  Here, almost everything ends up changed, and an improved generator would otherwise alter old
  dungeons.
- **Square and hex from the start,** in the engine.
- **No player links.** A picture for the players is enough.
- **Fifth edition's numbers, kept apart.** The map, pins and loot work for any game. Only the
  creatures, magic items and difficulty come from the SRD.

## Open questions

1. **The name.** The siblings have names from old stories; this one is only called Dungeon Builder
   until Tim picks. *Suggested:* **Knossos**, the palace where Daedalus built the Labyrinth. Others:
   **Avernus**, the way down to the underworld, though D&D uses it too; **Oubliette**, a forgotten
   dungeon cell; **Hypogeum**, an underground chamber.
2. **Which rules?** *Suggested:* the 2024 rules, SRD 5.2.1. The 2014 rules' SRD 5.1 is free to use
   too, but creatures and encounter maths differ.
3. **Generating or pins first,** after drawing? *Suggested:* generating, as planned.
4. **Which extras?** Five are planned in. Any could be dropped, or swapped for one in the backlog.
