# Minos implementation plan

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

**Current phase:** Phases 0 to 7 are done: a dungeon of several levels can be generated, as any of
fifteen kinds of place or one of the game master's own, or drawn by hand. It can be joined by stairs,
filled with encounters, traps and loot for a party under either of D&D's editions or for another game,
looked over for mistakes, and kept. The site went live as Minos, at https://minos.invigoro.me/, on
2026-12-30. Phase 8 is next, and hasn't been started.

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
| The 2014 rules, then 2024's, or neither | [Rules](#rules) | 5, 6 |
| The game master's own creatures, encounters and loot | [Your own lists](#your-own-lists) | 6 |
| Settings and presets for kinds of dungeon | [Presets](#presets) | 2, 7 |
| Other features worth having | [Proposed extras](#proposed-extras) | 3 to 8 |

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

A dungeon is a list of up to 30 levels, from the top down, each with its own name, size, preset and
grid. A castle can stand over cellars, which open into a cave.

- **Ways between levels** are pairs: stairs, a ladder, a shaft, a trapdoor, a portal. Each end is a
  pin, and following it opens the other level there. The two ends share an id, and neither says where
  the other is, so moving, rerolling or removing a level never leaves one pointing at the wrong place.
- **Adding a level** generates it, or leaves it to be drawn, above or below the one that's open, with a
  way already joining them. It comes out in the same place on both if there's somewhere to stand on
  each, and as near as can be if not. The new level is entered there, so its rooms are numbered from
  it, and it has none of the rooms that only suit a way in from outside.
- **Stairs put down by hand** can lead to a new pin on any level, to stairs already waiting there, to a
  new level, or somewhere that's only in words.
- **Rerolling never loses a way that's joined.** If its room isn't locked, it moves to the nearest
  place to stand that can be got to.
- **What can be reached** is worked out through the whole dungeon, from wherever it's entered from
  outside. So a room cut off on its own level can still be reached by going down one flight and up
  another, and so can a key that's behind its own door.
- A level can show the one above or below faintly, to line stairs up.
- Taking away one end of a way takes the other too. Taking away a level says which ways lead nowhere,
  and offers to take them away too.

## Generating

Each level is generated in steps, all from one seed:

1. **Layout:** which cells are floor.
2. **Joining:** every area reached from the way in, by adding passages where one isn't.
3. **Edges and ground:** doors, water, lava, rubble. This never cuts anywhere off.
4. **Rooms:** numbered from the way in, each given a purpose from the preset (guardroom, shrine).
5. **Stocking:** encounters, traps, challenges, loot, and things and people to find, as thickly as
   asked. See [Filling a level](#filling-a-level).

Everything after joining can be rerolled alone. A new layout or new passages mean new doors and
rooms too, so those are rerolled together.

There are five layouts, and every preset is one of them with settings:

| Layout | How it's made | Suits |
| --- | --- | --- |
| Rooms and passages | rooms placed apart, joined by the shortest set of passages, then a few loops, and dead ends if they're wanted | dungeon, crypt, sewers, mine |
| Packed rooms | a building split again and again, with thin walls and doors; in hexes, rooms grown side by side | castle, temple, abandoned city, docks, ship, wizard's tower |
| Caverns | noise smoothed into caves, then joined | cave, volcano, underworld |
| Maze | Daedalus's winding and branching mazes | labyrinth |
| Open ground | clearings and paths among obstacles | forest |

Packed rooms can follow a plan (`generate/plans.ts`), which says what the building's shape is before it's
split: great halls down the middle with both sides alike (the temple), a hull (the ship), rings round a
middle room (the tower), or a town, a quay and piers with ships at them (the docks).

**The promise:** every room can be reached from the way in. If the only way is a secret door, the
room list says so. It also says when a change by hand has cut a room off.

**The way in** is one cell on each level: at the edge of the map, somewhere inside, or where the stairs
from another level come out. It has a tool of its own, to move it or put one in a level drawn by hand.

### Presets

A preset is data, not code: a layout and its settings, what solid is, its doors and grounds, what
rooms are for, and which Stele material its inscriptions use. What it's filled with is a second file,
in `presets/contents/`, which loads apart from the page. Adding a preset takes those two files, a line
in each one's list, and saying which creatures suit it.

- **Phase 2, one for each layout:** dungeon, castle, cave, labyrinth, forest.
- **Phase 7:** temple, crypt, abandoned city, sewers, mine, docks, ship, wizard's tower, volcano,
  underworld. Tim asked for the abandoned city, which takes the place of the ruins planned at first, as
  the two would have been much the same map.
- **The game master's own:** any preset's settings can be changed and kept under a new name, along with
  what it's filled like and with how much. It can then be chosen wherever a preset can. A level remembers
  the preset and the settings, not the name, so a dungeon opens the same in a browser without that place,
  and changing or removing the place never changes a dungeon.

Settings show plain choices first (how crowded, how many loops, how many doors), with the layout's own
numbers behind **More settings**. What it's filled with has settings of its own.

### Filling a level

- **One click fills it,** and it's on from the start when a dungeon is generated. It suits the party's
  size and level, which belong to the dungeon.
- **About two rooms in five have an encounter.** Some have a trap, a challenge, loot, a sight, a person
  or an inscription, and some have nothing. Passages can have traps.
- **It leads up to something.** The first room is easy, and the one furthest in has a hard encounter and
  the best of the loot. A room behind a secret door is likely to have loot too.
- **What's in a room suits it:** a cold hearth is in a kitchen, and something swims where there's water.
  The same creatures turn up in several rooms, as if they lived there, and few other things come up
  twice in a dungeon.
- **How much of each** can be set: encounters, danger, traps, treasure, and the rest. A cave can also be
  filled like a castle.
- **What's made up can be replaced,** and what the game master writes can't. A pin that's been made up
  is theirs once it's changed or moved. One can be locked as it is, rerolled alone, or made up in a
  blank pin.
- A room with a pin of the game master's own gets nothing more, unless they put it there. Stairs and
  notes don't count.
- Rerolling part of the map fills only what's new.
- Puzzles aren't made up, as Daedalus makes those.

### Rerolling without losing work

- 🎲 rerolls the whole level, one step (its doors and ground, its names, or what's in its rooms), one
  room, or a dragged area.
- A room can be **locked**, and so can any area. Rerolling works round them, and joins them to what it
  makes. Locks show as faint stripes on the map.
- **A pin** locks its cell, and the room it's in, unless it was only [made up](#filling-a-level). If
  they're unlocked again, a reroll that replaces them takes the pin too, and says so, unless it's a way
  to [another level](#levels).
- Anything changed by hand is locked at once, rock that's been filled back in included. Rerolling
  says what it will keep. It cuts a passage through locked rock only if a room can't be reached any
  other way.
- Rerolling a part starts from the level as it is, not from its first seed, so it never brings back
  what's been changed.
- Every reroll can be undone.

## The editor

- **The map** fills the page. Drag with the select tool to pan, or hold Space or the middle button
  with any tool. Wheel or pinch to zoom, and **Fit** shows the whole level.
- **Tools:** select, block, paint, erase, doors (and walls), rooms, pins, the way in, and reroll (which
  also locks and unlocks). Each has a key.
- **A block** is a rectangle from corner to corner in squares, and a hexagon grown from its middle in
  hexes. It can have walls round it and become a room, both at once.
- **A side panel** shows whatever is selected: a room, a pin, or the level when nothing is. On a phone it's a
  sheet at the bottom.
- **The room list** is the dungeon as a published adventure keys it: 1. Guardroom, 2. Collapsed
  shrine, each with its pins. Choosing one goes there. It can be searched, by any words or a room's
  number, or cut down to some kinds of pin. The other pins turn faint on the map. It says what's found
  on other levels too.
- **The check** is above it, and looks the whole dungeon over again after every change.
- **Levels** are gone between from the map's corner, or with Page Up and Page Down.
- **Undo and redo** cover everything, generating included. They go to the level that changed.

The map is SVG, as Daedalus's boards are, so icons stay sharp and pins are real buttons. A level of
100 by 100 is 10,000 cells, too many to draw one by one, so each ground is one path, all the walls
are one path, and clicks are worked out from the pointer's place. Phase 1 measured this, and it's
fast enough that the ground needn't move to a canvas.

## Pins

A pin is an icon in a cell with something to say. There's one to a cell. It can be anywhere, even in
solid rock, so that filling in the floor under one never loses what was written.

- **Kinds:** encounter, trap, challenge, puzzle, inscription, loot, character, feature, way between
  levels (called Stairs on the page), and note. Each has its own colour and starting icon. Any icon
  can be swapped for one of the 6,000 in Daedalus's picker. A pin changed to another kind keeps what
  it said, in case it's changed back.
- **Every pin has** a title, text to read aloud, and notes for the game master. One with no title goes
  by what's in it: "3 wolves".
- **Any pin can open doors,** with a key, a lever or an answer. The check then makes sure it can be got
  to before the doors it opens.
- **Some kinds have more:**
  - **Encounter:** creatures and how many, what they're doing, and how hard it is, which is worked out
    unless the game master says.
  - **Trap:** how it's noticed, how it's disarmed, what sets it off, and what it does.
  - **Challenge:** what stands in the way, and ways past it with their DCs. A DC is any few words, so
    it suits any game.
  - **Loot:** a list of items, and what guards or hides it.
  - **Way between levels:** what it is, and [where it leads](#levels). An arrow on it says up or down.
  - **Puzzle and inscription:** see below.
- **Clicking a pin** opens it in the side panel. Pins can be dragged, copied, searched and filtered
  by kind. A finger moves the map instead, unless the pin's already open.

## Sister sites

The sites share nothing in the browser, as each has a domain of its own, so links carry everything.
Both formats below were tested on the live sites on 2026-12-29, there and back.

### Daedalus

- **Make it in Daedalus:** a puzzle pin picks a kind (turning discs, word guess, maze, trapped
  floor, pedestals, cipher, braziers) and opens the maker with the pin's title and introduction
  already in. All seven kinds accept a link holding only those. A trapped floor (3 to 20 squares a
  side) or a maze (4 to 30) can also open at the room's own size.
- **Bring it back:** the game master pastes the puzzle's links into the pin, which tells one from the
  other. The maker link opens it to change, and the player link is there to copy at the table. The pin
  reads the title and kind from the link. Links copied for Discord, and shortened ones, work too.
- The maker link holds the answer. That's fine here, and it's left out of anything made for
  players.

### Stele

- An inscription pin holds the words, a material and a lettering. **Open in Stele** opens it already
  carved. All 13 of Stele's materials accept this.
- **Bring it back:** pasting its link from Stele keeps it as it was left there, damage and all. The pin
  takes its words from the link, and says if the two come to differ.
- The preset picks the first material: marble in a labyrinth, bark in a forest, wood at the docks.

### Jabberwock and Sator

These are linked from the inscription pin, for text in a made-up language or an anagram. They're
plain links to start with.

If Daedalus or Stele changes its link format, this site's links break without a sound. So each
format lives in one file here, with a test, and the plan for each of those sites says that this one
depends on it.

## Loot

- **Random loot** suits the party's level and the preset: coins, gems and art, everyday things
  (a drowned sailor's boots at the docks), and magic items by rarity.
- **Any item can be locked,** changed or rerolled alone.
- **Custom loot:** write an item straight into a pin, or keep it in **Your items** to use again.
- **Custom tables:** rows with weights, dice (`2d6 gp`), and other tables inside them (`1d4 [Gems]`). A
  table can be used alone, or mixed into the random loot. They're one of the two sorts of the game
  master's [own lists](#your-own-lists).
- **They belong to no one dungeon.** They're kept beside the dungeons, in a database of their own. A
  pin has its own copy of what was rolled. Undo doesn't reach them, as it's one dungeon's.
- **A tally** shows the gold and magic items on each level, and in the whole dungeon.

## Rules

Each dungeon says which rules it's for: **D&D 2014**, **D&D 2024**, or **another game**. Phase 5
built the first, and Phase 6 the rest. New dungeons start with whichever was used last.

The rules decide only four things: the creatures and magic items on offer, how an encounter's
difficulty is worked out, which numbers a pin asks for (CR, XP, DC), and what money is called. The
map, its generated shape, rooms, pins and levels are the same for any game.

- **A set of rules is data,** as a preset is, with a few sums. The engine never assumes D&D:
  `engine/rules.ts` says what it asks of a set, and each is loaded only when it's needed.
- **Traps and challenges are written once,** for any rules. A word in braces, such as `{Athletics}` or
  `{damage}`, is filled in by whichever they are.
- **A dungeon names its rules from Phase 1,** before anything uses them, so that dungeons made early
  still open.
- **A pin keeps its own copy** of what's put in it: the creature's name and numbers, not a link to a
  list. So changing the rules, or a list, never changes a dungeon that's already filled.

### Changing a dungeon's rules

- What's already there stays, and anything new comes from the new rules.
- The page then lists each creature and item that the new rules call something else, to swap one at a
  time or all at once, and those they don't have, to replace or leave. Undo puts it all back.
- Whatever has the same name in both isn't listed, as there's nothing about it to change: the two
  editions agree about how dangerous every creature they share is. They disagree about how rare one
  item is, so that's listed.
- A swap changes only names (and that item's worth), so changing back and swapping again gives exactly
  what was there.
- A replacement is as dangerous as what it's for, and of the same sort: people for people. If
  creatures come only from the game master's lists, one encounter from those takes the place of all
  that go.
- Something with no new name that's on one of the game master's own lists is there on purpose, so it
  isn't listed.

### Another game

- No D&D creatures, magic items, CR or XP appear anywhere. Encounters and loot come only from the
  game master's own lists.
- A trap's or challenge's difficulty is a line of text rather than a DC: "strength, fair".
- Money has whatever name the game master gives it.
- With no lists yet, rolling places a pin of the right kind with nothing in it, to fill in. An
  encounter still says how hard it's meant to be.
- The traps, sights, people and hiding places in the presets are used for any game, so D&D's creatures
  and rules are kept out of their words.

### Your own lists

The game master can give a list of creatures, whole encounters ("three wolves and their
huntsman") or loot, and rolling picks from it. Lists work with any rules: beside D&D's own creatures
and items, or instead of them.

- **Quick to make:** paste one to a line, and it works. Nothing else is needed.
- **More, if it's wanted:** how dangerous it is (low, moderate or high), how many appear, its value,
  how often it comes up, which presets it suits, and a note such as a page number. These can be
  typed, or come from a spreadsheet: its cells pasted, or saved as CSV. With headings, its columns can
  be in any order.
- **With D&D's rules,** a creature can have a CR, so its encounters are measured like any other.
- **For every dungeon, or one:** each list says whether it's used in every dungeon, and any dungeon
  can say otherwise. A D&D dungeon can also take creatures, or loot, from nowhere else.
- **Kept in the browser** by name. The file of all the dungeons has them all, and one dungeon's file
  carries the lists it uses, so it still rolls in another browser. There, they're used in that dungeon
  and no other.

The [custom tables](#loot) from Phase 5 are the lists of loot, so both sorts work alike.

### What D&D's free rules hold

Each edition has a **System Reference Document** (SRD), free to use under CC BY 4.0. Both PDFs were
checked on 2026-12-29:

| | 2014: SRD 5.1 | 2024: SRD 5.2.1 |
| --- | --- | --- |
| Creatures, with CR and XP | about 320 | about 330 |
| Magic items, with a rarity | about 240 | about 250 |
| Example traps | yes | yes |
| What items are worth, by rarity | **no** | yes |
| How hard an encounter is | **no** | yes, an XP budget by level |
| Random treasure tables | **no** | **no** |
| Which creatures live where | **no** | **no** |

What's missing shapes the work:

- **Difficulty in 2014** can't use that edition's own method, which is in books that aren't free to
  use. Both editions give the same XP at every CR that appears in both, so 2014's encounters are
  measured against 2024's budget, and the page says so. It adds up XP plainly, so a big group of
  weak creatures may be harder than it says.
- **What a magic item is worth in 2014** is 2024's value for its rarity, which the page says too.
- **Treasure tables** are written from scratch: how much there is to find, and how rare. They must not
  be copied from the Dungeon Master's Guide.
- **Which creatures suit which preset** is written by hand, once for each edition, as their creatures
  differ.

**Credit:** the site and SOURCES.md both carry each document's statement, word for word. Both are
needed for 2014 alone, as its difficulty and values are from the second.

> This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of
> the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The
> SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at
> https://creativecommons.org/licenses/by/4.0/legalcode.

> This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of
> the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the
> Creative Commons Attribution 4.0 International License, available at
> https://creativecommons.org/licenses/by/4.0/legalcode.

Both ask for no other attribution to Wizards of the Coast. The site may say "compatible with fifth
edition" or "5E compatible".

## Saving

- **In the browser,** as it's built, in IndexedDB. Daedalus keeps puzzles in localStorage, which
  holds about 5 MB for a whole site. That's plenty for puzzles, but a few dozen dungeons full of
  notes could fill it.
- **The page always says** whether the dungeon is saved. Daedalus lets a failed save pass quietly,
  but losing weeks of notes would be much worse than losing a puzzle.
- **To a file:** one dungeon or all of them, exported and imported. This is the real backup, as
  browsers can clear what sites store. Either has the game master's [lists](#your-own-lists) too, and the
  file of all of them has their own kinds of place.
- **The address** holds only the dungeon's id (`#d=…`), not the dungeon, which would be too long.
- **Share a link** (Phase 8) packs a small dungeon into a link, for another game master. It says when one is
  too long, and offers the file instead.
- Anything read from a link or a file is untrusted: every field is checked, and lengths are capped.

## Proposed extras

None of these were asked for. The first five are in the phases below because they add the most for
the work. The rest wait in the backlog for Tim to choose.

**In the phases:**

1. **At the table** (Phase 8): a mode for running the game, where nothing can be moved by accident.
   Tick off pins as cleared, sprung or looted, mark rooms as explored, and keep a party marker. It
   resets for another group.
2. **Print it** (Phase 8): the map and its room key, laid out as a published adventure.
3. **A map for the players** (Phase 8): a picture with no pins, numbers or secret doors, at a set
   number of pixels to a square, so it lines up in Roll20 or Foundry.
4. **How hard is it?** (Phase 5, done): give the party's size and level, and each encounter says low,
   moderate or high. [Rules](#rules) says how it's worked out.
5. **Dungeon check** (Phase 3, done): warns of rooms and pins that can't be reached, stairs that lead
   nowhere, a puzzle with no link, pins left blank or in solid rock, and a key locked behind its own
   door, or behind a door whose own key can't be got to.

**In the backlog:**

- **Keys to doors on other levels:** a pin opens only doors on its own level so far.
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
- **No other libraries** in the site itself. The tests use `fake-indexeddb` too.
- [`deploy.yml`](../.github/workflows/deploy.yml) tests, builds and deploys every
  push to `main`. [`test.yml`](../.github/workflows/test.yml) runs the same checks on other branches.
- **Served at https://minos.invigoro.me/,** set as the custom domain in Settings → Pages, with a CNAME
  record pointing at `invigoro.github.io`.
- **Fully static.** Nothing is sent anywhere.

## Project layout

What exists now is marked •. The rest is planned.

```
.claude/skills/dungeon-dev/   • how to work on this repository, for Claude
.github/workflows/            • deploy.yml (main → Pages), test.yml (other branches)
docs/PLAN.md · SOURCES.md     • this file; where the creatures, magic items and pictures come from
scripts/                      • build-icons.ts (before dev and build), icon-authors.ts (by hand)
src/
  main.tsx · style.css        • opens the page
  kit/                        shared, with nothing about dungeons in it
    packing.ts · rng.ts       • links packed and unpacked; seeded random numbers
    icons.ts · iconNames.ts   • pictures, and what they're called
    storage.ts                • small things kept in the browser
    site.ts · route.ts        • the site's name; what an address opens
    library.ts · files.ts     • saved dungeons and lists, in IndexedDB; files to download
    csv.ts · plural.ts        • tables pasted or in a file; what several of something are called
  engine/                     plain TypeScript: no React, no DOM
    topology/                 • square and hex
    dungeon.ts · read.ts      • the dungeon, and reading one from untrusted data
    levels.ts · ways.ts       • adding, moving and removing levels; what joins them
    edit.ts · history.ts      • every change to a dungeon; undo and redo
    stroke.ts                 • what each tool does as it's dragged
    rooms.ts · outline.ts     • where each room is; the line round some cells
    paths.ts · explore.ts     • what can be reached, on a level and through the whole dungeon
    pins.ts                   • what a pin is, and what each kind has
    find.ts · check.ts        • searching rooms and pins; the dungeon check
    generate/                 • a file for each step, and each layout; the plans that packed rooms can
                                follow; what must hold of a level
    rules.ts                  • what's asked of a set of rules
    stock/                    • filling a level: what goes where, encounters, and the settings; the
                                game master's own lists of creatures; changing a dungeon's rules
    loot/                     • finding loot, the game master's tables, dice, money and the tally
    ownPlaces.ts              • kinds of place that are the game master's own
  presets/                    • a file for each preset, and the list of them
    contents/                 • what each is filled with, loaded apart from the page
  rules/                      • the sets of rules, loaded only when needed
    dnd.ts · ways.ts          • what both editions share; what particular creatures might be doing
    dnd-2014/ · dnd-2024/     • each edition's creatures, magic items, and which are found together
    renamed.ts                • what goes by another name in the other edition
    other.ts                  • another game: its money, and words in place of numbers
  sisters/                    • links to Daedalus and Stele, made and read
  test/                       • what the tests share
  ui/
    App.tsx                   • the page the address holds
    Home.tsx · Site.tsx       • the home page and its frame
    NewDungeon.tsx · YourDungeons.tsx · OpenDungeon.tsx   • starting, listing and opening dungeons
    OwnLists.tsx · lists.ts   • the game master's own lists, of either sort; keeping them, for every page
    CreatureLists.tsx · rosters.ts · LootTables.tsx · tables.ts   • what's particular to each sort
    ownPlaces.ts · OwnPlaceFields.tsx · PlaceOptions.tsx   • the game master's own places; choosing any place
    carrying.ts               • files, with the lists that a dungeon uses
    useSupplies.ts            • the rules, and what the presets are filled with, once they've loaded
    SizePicker.tsx · PartyFields.tsx · RulesFields.tsx   • how big a level is; who and what it's for
    Rows.tsx · Slider.tsx     • a list written a line at a time; a setting
    IconPicker.tsx · IconCredit.tsx   • choosing a picture; naming its maker
    editor/                   • the map, levels, pins, tools, generating, filling, changing the rules,
                                side panel and saving
```

## Milestones

Each phase ends with something usable, and is tested on a phone's width as well as a desktop.

**Phase 0: Setup.** *(done. The kit, the icon scripts and the picture picker are copies of
Daedalus's, with their tests. The site has a placeholder home page. It isn't live, by choice: see
[Stack and hosting](#stack-and-hosting).)*

**Phase 1: Draw a dungeon.** *(done; see below for what changed)*
- Both topologies, the dungeon's data (its rules named in it), and every edit with undo and redo.
- The map: pan, zoom, paint, walls, doors, and rooms with names and notes.
- Saving, the list of dungeons on the home page, and files.
- *Done when* a level with ten rooms can be drawn by hand, in squares and in hexes, closed, and
  found again the next day; and a 100 by 100 level pans smoothly.
- *Checked in Chrome:* ten rooms drawn in each grid were still there after the browser was closed and
  opened again. A 100 by 100 level with 100 rooms and every ground panned, zoomed and painted at 60
  frames a second on Tim's computer. A phone's width and touch were tested by emulation, not on a real
  phone.
- *Changed from the plan:* a level is resized from its right and bottom edges only, and a dungeon open
  in two tabs stops saving in the one that's behind, which can keep its own as a copy.

**Phase 2: Generate one.** *(done; see below for what changed)*
- The five layouts, joining, doors and ground, and numbered rooms.
- The first five presets, sizes and settings.
- Rerolling the level, a step, a room or an area, with locks.
- *Done when* a thousand seeds for each preset, square and hex, all give levels with every room
  reachable, and a generated castle can have one wing redrawn and the rest rerolled round it.
- *Checked:* the thousand seeds of each run with the tests, at sizes up to medium, in about ten
  seconds. In Chrome, a castle's west wing was knocked down and two halls drawn there. Rerolling kept
  both and joined them to a new castle. Levels of 100 by 100 generate in under half a second, and
  still pan, zoom and paint at 60 frames a second. A phone was tested by emulation again.
- *Changed from the plan:* locks are on cells rather than only rooms, so passages and rock can be
  kept too. The steps that reroll alone are the doors and ground, and the names. Castles in hexes
  weren't left out after all, as rooms grown side by side suit them.

**Phase 3: Fill it.** *(done; see below for what changed)*
- Pins of every kind, the room list, search and filters.
- Daedalus and Stele, out and back.
- The dungeon check.
- *Done when* a real session's level can be keyed in full, with a Daedalus puzzle and a Stele
  inscription opened from it.
- *Checked in Chrome:* a generated dungeon had something written in every room and a pin in each. Its
  puzzle was made on Daedalus's live site and its inscription changed on Stele's, and both came back.
  The check then found nothing wrong. A 100 by 100 castle in hexes with 300 pins still pans, zooms and
  carries a pin at 60 frames a second. Touch was tested by emulation. The dungeon was made up for the
  test, so a level from one of Tim's own sessions is still to come.
- *Changed from the plan:* any pin can open doors, as the check couldn't tell which key was for which
  door otherwise. Inscriptions come back from Stele as puzzles do from Daedalus. Pins don't have locks
  of their own yet.

**Phase 4: Go down.** *(done; see below for what changed)*
- Several levels, ways between them, and the faint level above or below.
- *Done when* a castle, its cellars and the cave below can be walked by their stairs.
- *Checked in Chrome:* a castle, cellars and a cave were generated one under another, and walked to the
  top and back by their stairs. Thirty levels of 100 by 100, with 100 pins on each, open in a fifth of a
  second, and pan, paint, type and change level at 60 frames a second. Touch was tested by emulation.
- *Changed from the plan:* a level that's added is joined as it's made. Both ends of a way go together,
  and a reroll moves stairs rather than lose them. The search and the check cover every level.

**Phase 5: Stock it.** *(done; see below for what changed)*
- D&D 2014's rules, as the first set of rules, kept apart from the engine as [Rules](#rules) says.
- Random and custom loot, tables, and the tally.
- Creatures, how hard an encounter is, traps and challenges.
- The credit for both SRDs, on the site and in SOURCES.md.
- *Done when* one click gives a generated level that could be run that night, and the game
  master's own loot table feeds it.
- *Checked:* each preset is filled from 60 seeds in squares and 60 in hexes, for parties of every size
  and level, with nothing left out, nothing the check complains of, and no encounter harder than high.
  Encounters come out as hard as they're asked to be at every level, for one, four and eight characters.
  Several filled levels of each preset were read through. In Chrome, one click from the home page gave a
  filled level, with things in it from a loot table written there. A 100 by 100 castle with 147 pins is
  filled again in under a tenth of a second. A phone was tested by emulation.
- *Not checked:* nobody has run one at a table yet, which is the real test of "that night".
- *Changed from the plan:* a magic item's worth is from SRD 5.2.1 rather than made up. What a preset is
  filled with is a file of its own. Pins have locks of their own only while they're as they were made up.
  One dungeon's file didn't carry the loot tables until Phase 6.

**Phase 6: Choose the rules.** *(done; see below for what changed)*
- D&D 2024's creatures, magic items and item values, and which of them suit each preset so far.
- Another game: no D&D anywhere, its own word for money, and plain text for difficulty.
- The game master's own lists of creatures, encounters and loot: pasted, typed or from CSV, used
  beside D&D's or instead of them.
- Changing a dungeon's rules, with swaps by name.
- *Done when* one dungeon can be stocked under 2014, changed to 2024 and back with nothing lost; and
  a dungeon for a game that isn't D&D can be stocked from two pasted lists, with no D&D words left
  on the page.
- *Checked:* dungeons of every preset, at four levels of party, go from each edition to the other and
  back, and are exactly what they were. Encounters come out as hard as they're asked to be under both
  editions, and every preset's filled from 2024's creatures as it was from 2014's. In Chrome, on a
  computer and at a phone's width, a dungeon for another game was filled from two pasted lists, and its
  page had no D&D words on it but the names of the editions in the choice of rules. Its file was taken
  to a fresh browser and filled again there from the lists in it. A dungeon of ten 100 by 100 levels
  takes a hundredth of a second to look over for what's from the old rules.
- *Not checked:* the lists that other games' players really have. A pasted list is read by guessing
  what each part is, so some will need putting right by hand.
- *Changed from the plan:* what has the same name in both editions isn't listed when the rules change,
  as there's nothing to swap. Leaving things as they are is for all of them at once. Prices, traps and
  tests stay as they were written when a dungeon goes to another game, and rerolling replaces them. The
  credit for D&D's documents is at the foot of the home page whatever the rules, as the site holds
  material from both.

**Phase 7: More places.** *(done; see below for what changed)*
- The other ten presets, each stocked for both editions, and presets of the game master's own.
- *Checked:* every preset is generated from a thousand seeds in squares and in hexes, with every room
  reachable. Each is filled from 90 of both, 60 under 2014's rules and 30 under 2024's, with nothing the
  check complains of. Each finds enough creatures for any party, in both editions. Filled levels of all ten were read through, under 2024's rules and for another
  game, which had no D&D words in them. In Chrome, on a computer and at a phone's width, a place was made in
  the editor, and found and used from the home page.
- *Not checked:* a real phone, as before.
- *Changed from the plan:* the abandoned city took the place of the ruins, as Tim asked for one. A temple, a
  ship, a tower and the docks needed plans for their shapes, so they weren't data alone. Two settings were
  added for every preset they suit: dead ends, and walls that have fallen down. A place of the game master's
  own keeps how it's filled as well as how it's made. One dungeon's file doesn't carry it, as the dungeon
  doesn't need it.

**Phase 8: At the table.**
- Running mode, printing, the players' map, and sharing a small dungeon by link.
- *Done when* it has run a real session.

**Why this order:** drawing comes before generating because the map, its data and undo are needed by
both. Levels were in the data from Phase 1, so Phase 4 changed nothing that was already saved. Rules
come straight after stocking, before the ten other presets, so that each preset is stocked for both
editions once rather than gone back over.

## Risks

- **Generated dungeons that feel samey.** Layout alone won't fix this. What makes a room
  memorable is its purpose and contents, so presets need well-written tables, and that's
  most of the work in Phases 5 to 7. Two editions make it larger.
- **Hexes doubling the work.** Rectangular rooms look ragged on hexes, so hex rooms are grown from
  their middles instead. Every new preset has to be looked at on both grids.
- **Big levels on a phone.** A 100 by 100 level is smooth on a computer, but hasn't been tried on a real
  phone.
- **Losing work.** See [Saving](#saving).
- **Too many controls.** Generating takes one click from the home page, and should keep to that, with
  everything else there to be found later.

## Decisions

Made while planning, or by Tim where it says so.

- **The dungeon is stored, not its seed.** Daedalus keeps a seed and changes, which suits a maze.
  Here, almost everything ends up changed, and an improved generator would otherwise alter old
  dungeons.
- **Square and hex from the start,** in the engine.
- **No player links.** A picture for the players is enough.
- **D&D 2014 first** (Tim, 2026-12-29), then a choice of 2014, 2024 or another game with lists of the
  game master's own, as a phase of its own.
- **Rules kept apart from everything else,** so that a game that isn't D&D is a full choice rather
  than D&D with parts missing.
- **Minos** (Tim, 2026-12-30), after the king who had Daedalus build the Labyrinth. It was private, and
  called Dungeon Builder, until the end of Phase 5.

## Open questions

- **Which extras?** Five are planned in, and one of them, the dungeon check, is done. Any of the rest
  could be dropped, or swapped for one in the backlog.
