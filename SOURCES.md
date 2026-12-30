# Sources

- [Creatures, magic items and rules](#creatures-magic-items-and-rules): from D&D's two System
  Reference Documents.
- [What's written for this site](#whats-written-for-this-site): everything else in a filled dungeon.
- [Pictures](#pictures): from game-icons.net and Font Awesome.

## Creatures, magic items and rules

D&D's free rules are its System Reference Documents: 5.1 for the 2014 edition, and 5.2.1 for 2024's.
Both are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode), and each
asks for its own statement, word for word. Both are here, and at the foot of the site's pages.

> This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of
> the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The
> SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at
> https://creativecommons.org/licenses/by/4.0/legalcode.

> This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of
> the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the
> Creative Commons Attribution 4.0 International License, available at
> https://creativecommons.org/licenses/by/4.0/legalcode.

| What | From | Where it is |
| --- | --- | --- |
| 318 creatures: name, challenge rating, type and page | 5.1 | `src/rules/dnd-2014/creatures.ts` |
| 301 magic items: name, rarity, sort and page | 5.1 | `src/rules/dnd-2014/magic.ts` |
| 330 creatures: name, challenge rating, type and page | 5.2.1 | `src/rules/dnd-2024/creatures.ts` |
| 318 magic items: name, rarity, sort and page | 5.2.1 | `src/rules/dnd-2024/magic.ts` |
| XP for each challenge rating | both, which agree | `src/rules/dnd.ts` |
| Traps' save DCs, attack bonuses and damage | 5.1 | `src/rules/dnd.ts` |
| How hard an encounter is: the XP budget by level | 5.2.1, as 5.1 has none | `src/rules/dnd.ts` |
| What a magic item is worth, by its rarity, and a spell scroll by what it costs to write | 5.2.1, as 5.1 has none | `src/rules/dnd.ts` |

- **How the lists were made:** the text was taken out of each document's PDF with `pdftotext -raw`,
  and a script picked out each stat block's name, type and challenge rating, and each magic item's
  name, type and rarity. A few that the layout had muddled were put right by hand. The PDFs are from
  dndbeyond.com: `SRD_CC_v5.1.pdf`, fetched on 2026-12-29, and `SRD_CC_v5.2.1.pdf`, on 2026-12-30.
- **Changes:** names are in lower case, apart from proper names. An item that comes in several
  rarities is listed once for each, and so is each giant's belt or potion. "Succubus/Incubus" is two
  creatures in 5.1's list. A +1 weapon is offered as a +1 longsword, a +1 dagger and so on. The
  plurals are this site's.
- **From one to the other:** which creature or item in one document is the other's by a new name
  (`src/rules/renamed.ts`) was worked out for this site, from their names and challenge ratings.
- **Links:** a creature or an item links to its page in the document, on dndbeyond.com. Nothing's
  copied from its description.

## What's written for this site

Neither document says any of this, and none of it is taken from another book:

- which creatures would be found together, and in which presets (each edition's `bands.ts`)
- what creatures are doing when they're found
- how much loot there is, and how rare its magic items are, at each level (`src/rules/dnd.ts`)
- the traps, obstacles, sights, people, inscriptions, hiding places and ordinary treasure in each
  preset (`src/presets/contents/`)
- the words for how hard something is in a game that isn't D&D (`src/rules/other.ts`)

A dungeon for another game has only what's in this list, and what's on the game master's own lists.

## Pictures

What's in a dungeon is marked with pictures. They come from two sets, which the picker searches
together or one at a time, and a dungeon can mix them:

- [game-icons.net](#game-iconsnet): about 4,000 fantasy and game icons, made by many people.
- [Font Awesome](#font-awesome): 2,000 everyday icons, its free solid set.

A game-icons picture is named as the set names it (`stone-tower`), and a Font Awesome one with
`fa:` before it (`fa:key`), as in Daedalus, so the two sites name pictures alike.

### game-icons.net

The icons of [game-icons.net](https://game-icons.net/), a set of fantasy and game icons made by many
people.

- **License:** [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), apart from those by
  Viscious Speed and Zeromancer, which are CC0. The set asks: "Please, include a mention 'Icons made
  by {author}' in your derivative work."
- **Credit:** each icon's file carries its author.
  - The picker names each icon's maker.
  - Wherever a page shows icons, it says so: "Icons made by Lorc and Delapouite, from
    game-icons.net (CC BY 3.0)."
- **Where they come from:**
  - **The drawings:** the npm package
    [@iconify-json/game-icons](https://www.npmjs.com/package/@iconify-json/game-icons), version
    1.2.4, which holds the set's 4,134 icons as SVG paths.
  - **Who made each:** the set's repository, [game-icons/icons](https://github.com/game-icons/icons),
    where each contributor's icons are in a folder of their own. scripts/icon-authors.json records
    each folder's icons, from the repository's tree `82d948812bfe3f269ef8f731dcdb07b08160edc4`,
    fetched on 2026-11-01.
- **Which icons:** an icon's author is the folder it's in. 66 icons are left out, leaving 4,068:
  - those whose name is in more than one folder (63, nearly all shared with the `badges` folder),
    as their author is uncertain
  - those in a folder that isn't a person (`badges` and `various-artists`)
  - one that isn't in the repository at all (`female-vampire`)
- **Changes:** none to the drawings. Each is the package's paths in an SVG of its own, filled with
  the colour of the text around it.

#### Contributors

As the set's [license.txt](https://github.com/game-icons/icons/blob/master/license.txt) names them:

- [Lorc](http://lorcblog.blogspot.com)
- [Delapouite](http://delapouite.com)
- [John Colburn](http://ninmunanmu.com)
- [Felbrigg](http://blackdogofdoom.blogspot.co.uk)
- [John Redman](http://www.uniquedicetowers.com)
- [Carl Olsen](https://twitter.com/unstoppableCarl)
- [Sbed](http://opengameart.org/content/95-game-icons)
- PriorBlue
- [Willdabeast](http://wjbstories.blogspot.com)
- [Viscious Speed](http://viscious-speed.deviantart.com) (CC0)
- [Lord Berandas](http://berandas.deviantart.com)
- [Irongamer](http://ecesisllc.wix.com/home)
- [HeavenlyDog](http://www.gnomosygoblins.blogspot.com)
- Lucas
- [Faithtoken](http://fungustoken.deviantart.com)
- Skoll
- [Andy Meneely](http://www.se.rit.edu/~andy/)
- Cathelineau
- Kier Heyl
- Aussiesim
- [Sparker](http://citizenparker.com)
- Zeromancer (CC0)
- Rihlsul
- Quoting
- [Guard13007](https://guard13007.com)
- [DarkZaitzev](http://darkzaitzev.deviantart.com)
- SpencerDub
- GeneralAce135
- Zajkonur
- Catsu
- Starseeker
- Pepijn Poolman
- Pierre Leducq
- Caro Asercion
- SeregaCthtuf

### Font Awesome

The free solid icons of [Font Awesome](https://fontawesome.com/) 7, by Fonticons, Inc.

- **License:** the icons of Font Awesome Free are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  ([its terms](https://fontawesome.com/license/free)).
- **Credit:** the set is credited as a whole, as its own files are.
  - Each icon's file keeps the note Font Awesome's own files carry, naming the set, its version
    and its license, and has "Font Awesome" as its author, which the picker shows.
  - Wherever a page shows its icons, it says so: "Icons from Font Awesome (CC BY 4.0)", after
    game-icons.net's credit when there are both.
- **Where they come from:** the npm package
  [@iconify-json/fa7-solid](https://www.npmjs.com/package/@iconify-json/fa7-solid), version 1.2.5,
  which holds Font Awesome Free 7.3.0's 2,000 solid icons as SVG paths. The brand icons, which are
  companies' logos, aren't used, nor the regular set, as nearly all of its icons are outlines of
  solid ones.
- **Changes:** each drawing is scaled from Font Awesome's square of 640 to game-icons' square of
  512, so every picture is drawn the same way, and is otherwise as the package has it.

### Making them again

- `npm run icon-authors` fetches game-icons' list of files from GitHub, and writes
  scripts/icon-authors.json. Run it again when the game-icons package is updated, and commit what
  it writes.
- `scripts/build-icons.ts` runs before every `npm run dev` and `npm run build`. It writes
  public/icons/, which isn't committed: an SVG for each icon, with its author in it (Font Awesome's
  in `fa/`), and index.json for the picker. It does nothing when they're already up to date.
