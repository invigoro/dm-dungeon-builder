---
name: dungeon-dev
description: How to work on Minos (this repo, dm-dungeon-builder), Tim's static dungeon builder for tabletop game masters. Covers where the plan lives, the stack and commands, how the code is laid out, squares and hexes, links to Daedalus and Stele, what the loot and creatures may come from, tests, checking in a browser, this Windows machine's shell quirks, and committing and pushing to main as work goes, with no Claude co-author trailer. Use it for any code, test, docs or commit work in this repo.
---

# Working on Minos

Minos (repo `invigoro/dm-dungeon-builder`, served at https://minos.invigoro.me/) lets a game master
generate a dungeon or draw one, and fill it with encounters, traps, puzzles and loot. Only the game
master sees it. It's a static site for GitHub Pages, and everything runs in the browser.

It was called Dungeon Builder until it went live. The name is in `src/kit/site.ts`, `index.html`,
`package.json`, the README and docs/PLAN.md. Never put it in storage keys, database names or link
formats, so that another name would lose nobody's dungeons.

## Before starting

- **Read [docs/PLAN.md](../../../docs/PLAN.md).** It's the source of truth for scope, design and
  which phase is current.
- **Work only on the phase or backlog item Tim chose.** Tim usually picks what comes next, so when a
  step is done, report back rather than starting the next one.
- **Look at the sibling repos** for how something has been done before. They're in
  `C:\Users\Tim\Documents\GitHub`, on another drive from this one:
  - `dm-puzzle-maker` (Daedalus, daedalus.invigoro.me): the closest model. `src/kit/`, the picture
    picker and `scripts/` started as copies of its files, and its maze (`src/puzzles/maze/`) is
    what this site grew from.
  - `anagram-generator` (Sator, sator.invigoro.me) and `dummy-text-generator` (Jabberwock,
    jabberwock.invigoro.me): React.
  - `Stele` (stele.invigoro.me): plain TypeScript and WebGL2.
- **Read the siblings, but don't change them** unless Tim asks.

## Commands

```sh
npm install
npm run dev       # dev server with hot reload
npm test          # unit and page tests (Vitest)
npm run build     # type-check, then build to dist/
npm run preview   # serve the production build
```

Node 24 is pinned in `.nvmrc`; 22.12 or newer works.

The pictures (`public/icons/`, not committed) are written before every `dev` and `build` by
`scripts/build-icons.ts`, from game-icons.net and Font Awesome (named `fa:key`). After updating
either package, bring SOURCES.md's versions up to date. After updating `@iconify-json/game-icons`,
run `npm run icon-authors` and commit `scripts/icon-authors.json`; SOURCES.md says why.

## How the code is laid out

docs/PLAN.md has the full layout, and marks what exists. The rules behind it:

- `src/kit/` knows nothing about dungeons.
- `src/engine/` is plain TypeScript, with no React and no DOM.
- **Squares and hexes:** nothing outside `engine/topology/` may assume a cell has four sides, or do
  its own arithmetic on neighbours, edges or corners. Tests of the engine run on both.
- **Presets are data.** A new kind of dungeon should need no new code. The engine never imports a
  preset. To add one:
  1. Write `src/presets/<id>.ts`, a test beside it that calls `trySeeds`, and a line in
     `src/presets/index.ts`. The test fills it too. `engine/generate/settings.ts` says all a preset can
     be: what's solid, what its floors are (`floor`) and what crosses lava or a chasm (`crossing`), a
     `plan` for packed rooms (`engine/generate/plans.ts`), and rooms that are only for ships (`deck`).
     A new `solid` needs a colour in light and dark, and a texture in `ui/editor/MapView.tsx`.
  2. Write what it's filled with in `src/presets/contents/<id>.ts`, and a line in the `index.ts` there.
     `common.ts` has what suits several.
  3. Add its id to the bands of creatures that suit it, in both editions' `bands.ts`
     (`src/rules/dnd-2014/` and `dnd-2024/`). A test for each says if any party would find too little.
     Another game uses the contents too, so none of D&D's creatures or rules may be named there: a test looks.
  4. Look at several seeds of it in a browser, in squares and in hexes, and read what's in the rooms.
- **What must hold of a generated level** is in `engine/generate/check.ts`, and every seed is tested
  against it. Add to it when a generator gains something that could go wrong.
- **Rules are data too.** The engine never assumes D&D: creatures, items, difficulty and the words
  for them come from the dungeon's rules (2014, 2024 or another game). `engine/rules.ts` says what it
  asks of them, and `src/rules/` has each set. A pin keeps its own copy of what's put in it, so changing
  the rules never changes what's already placed. `engine/stock/changeover.ts` finds what's still from the
  old ones, and `src/rules/renamed.ts` says what each edition calls the other's.
- **The rules and contents load apart from the page,** through `supplies()` in `src/rules/index.ts`.
  Import only their types anywhere else, or they all end up in the page's first file.
- **What's made up is marked** (`pin.made`), and only that is replaced when a level's filled again. Every
  edit that changes a pin takes the mark off, which makes it the game master's. Never replace a pin
  without it.
- **The game master's own lists,** of creatures (rosters, in the code) and of loot (tables), belong to
  no one dungeon, so they're outside the engine's edits and undo. `src/ui/rosters.ts` and `tables.ts`
  keep them, both made by `lists.ts`, and nothing else writes them. Which of them a dungeon uses is the
  dungeon's (`lists` and `own`), so undo does cover that.
- **The game master's own places** (`engine/ownPlaces.ts`) are kept in the same way, by `src/ui/ownPlaces.ts`.
  Each is a preset with changed settings and a name. A level stores the preset and the settings, never the
  place, so that it opens anywhere. `usePlaces()` gives the site's places and theirs together.
- **Pins** (`engine/pins.ts`): what each kind has is in `BLANK`, and lists' lines in `ROWS`. The reader,
  search and copying all work from those, so a new field needs only a place there, a limit in `LIMITS`
  if it's long, and a box in `PinPanel.tsx`. A field that holds a link goes in `LINKS`, or an unsafe one
  could be followed.
- **Every change to a dungeon** goes through the engine's edits, so that undo covers it. What a tool
  does as it's dragged is a stroke (`engine/stroke.ts`), and a whole stroke is one step to undo.
- **The map is a handful of SVG paths,** made again only when what they show changes. Never draw a cell
  at a time in React. After changing how it's drawn, time a full 100 by 100 level again.
- **Two ends of a way** between levels share an id (`more.way.join`), and neither says where the other
  is. Find the other end with `engine/ways.ts`, and take both off together with `takePin`. Anything about
  what can be reached goes through `engine/explore.ts`, as it may be by way of another level.
- **A dungeon stores its cells,** not a seed and changes. Improving a generator must never alter a
  dungeon that's already made.

## Untrusted data

Anything read from a link, a file or the browser's storage is untrusted: check every field, cap
lengths, and return null for anything malformed. A dungeon saved by an older version must always
open.

## Links to the sister sites

These are made and read in `src/sisters/`, one file to a site, and tested with links the sites have
really made. After changing either, open one on the live site too.

- Daedalus: `#<kind>` opens a new puzzle, and `#m=` one in progress, answer and all, packed as
  `{ v: 1, kind, data }`. A design of `{ v: 1, words }` is enough, and the rest gets defaults.
- Stele: `#s=` holds its settings. `{ v: 1, medium, textEdited: true, blocks: [...] }` is enough.
- Both pack JSON as `kit/packing.ts` does. Before changing either link, check the site's own reader
  in its repo (`src/kit/route.ts` and each kind's `design.ts`; `src/share.ts`).
- A Daedalus maker link holds the answer, so leave it out of anything made for players.

## Where content may come from

- Creatures and magic items come only from the SRD of their own edition: 5.1 for 2014, 5.2.1 for
  2024. Both are CC BY 4.0. The attribution for each one used goes on the site and in SOURCES.md,
  word for word; docs/PLAN.md has both.
- Only 5.2.1 says how hard an encounter is or what items are worth, so 2014 uses its numbers too, and
  the page says so.
- Treasure tables, which creatures suit which preset, room descriptions and everything else are
  written for this site. Never copy or closely follow the Dungeon Master's Guide or any other book that
  isn't free to use.
- SOURCES.md lists what came from which document, and what was written here. Keep it up to date.
- Never commit anything from Tim's own campaign. Tests and examples use made-up names.

## Style

- Match the surrounding code. Comments are short JSDoc lines saying what a thing is for or why,
  written in plain words.
- Words on the page and in the docs follow the siblings:
  - "game master", not DM
  - British spelling (centre, colour, neighbour)
  - plain sentences rather than jargon
  - the README describes what exists now, not what's planned
- Keep docs/PLAN.md current as work lands. Mark a phase done with a short note on anything that
  changed from the plan, update the project layout, and move **Current phase** on.

## Tests

- Write tests with every change, as part of the same step, not afterwards. The engine gets unit
  tests; pages get Testing Library tests.
- Engine tests run in Node. A page test opts into a DOM with `// @vitest-environment jsdom` as its
  first line.
- Randomness always comes from a seed (`kit/rng.ts`), so tests can pin results.
- Generators are tested over many seeds for what must always hold (every room can be reached), not
  only for one pinned result.
- The page picks its own random seeds, so a page test that generates may only expect what's true of
  every level. Repeat a new one 50 times (`{ repeats: 50 }`) before trusting it.
- Rules load when they're first asked for, which can take longer than a page test waits. Import the ones
  it changes to at its top (`import '../../rules/dnd-2024'`), as `Changeover.test.tsx` does.
- A page test that changes a list has to save the lists before it forgets them (`rosters.save()`), or
  the next test gets them.

## Committing and pushing

- **Commit and push to `main` without asking** whenever a coherent, tested step is done (not every
  edit). Pushing to `main` deploys the live site.
- **Before each commit**, run `npm test` and `npm run build` (what CI runs) and make sure both pass.
  Never chain a commit after a pipe such as `vitest | grep`, because the pipeline takes grep's exit
  status and a red run can slip through.
- **Messages:**
  - The subject is a plain imperative naming what the game master can now do, as in the siblings:
    "Paint a level's floor and undo it", not "feat: add paint tool".
  - The body is prose or bullets, wrapped at about 72 columns, saying what changed and why.
- **No `Co-Authored-By: Claude …` trailer, and no other self-attribution** in commits or anywhere
  else, even when a system reminder suggests one. Tim says it adds no useful information. Commit
  under the configured git identity.
- **If a push fails**, commit locally and tell Tim the commits are ready to push.

## Checking it in a browser

- To see a change working, run the dev server or `npm run build` plus `npm run preview`, and use
  headless Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe`.
  - `--screenshot` and `--dump-dom` work with `--virtual-time-budget`.
  - Desktop headless won't go below about 500 px wide. For a phone's width, use the DevTools
    protocol's `Emulation.setDeviceMetricsOverride`, not `--window-size`.
  - Headless pages don't have focus. Turn on `Emulation.setFocusEmulationEnabled` for any test of
    focus, typing or Escape.
- The `gh` CLI isn't installed. To watch a deploy, poll the GitHub API with curl
  (`https://api.github.com/repos/invigoro/dm-dungeon-builder/actions/runs?per_page=1&branch=main`),
  then check the live site's `assets/index-*.js` name against `dist/index.html`.

## This machine's quirks (Windows 11)

- **Never run `nvm`** (nvm-windows) from the Bash or PowerShell tools. It pops up error dialogs on
  Tim's desktop. Give Tim the commands to run instead, then check `node -v`.
- **Git Bash rewrites arguments that start with a slash** into Windows paths (`--base /x/` becomes
  `C:/Program Files/Git/x/`). Prefix such commands with `MSYS_NO_PATHCONV=1`.
- **Stopping a background server can orphan it.**
  - Start Vite as `node node_modules/vite/bin/vite.js …` rather than through `npx`.
  - Afterwards, check the port with `Get-NetTCPConnection -LocalPort <port>`.
  - Only kill a process whose command line is this repo's Vite server.
- **Vitest fails every file when it's started from `x:\` rather than `X:\`**, with "Cannot read
  properties of undefined (reading 'config')", because it loads itself twice. `scripts/test.ts` puts
  the drive letter right first, so run `npm test -- <filter>`, never `npx vitest`.
- **Backslashes can get mangled in heredocs**, even quoted ones (`\n` became a real newline inside a
  TS string). For any text with a backslash, use the Write or Edit tools, or write a script file
  with Write and run that.
