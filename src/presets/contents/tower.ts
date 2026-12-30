import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, BUILT_CACHES, BUILT_CHALLENGES, BUILT_SIGHTS, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES } from './common';

export const tower: Contents = {
  settings: { traps: 60, others: 60 },
  traps: [
    ...BUILT_TRAPS.filter(({ title }) => !/crossbow|False floor|Pit/.test(title)),
    { title: 'A page that bites', icon: 'evil-book', rooms: 'library|scroll|study|map|apprentice', noticed: 'The book’s been chained shut, and the chain’s been chewed ({Arcana}).', setOff: 'Opening it past the title page.', does: 'It snaps shut on whoever’s reading: {damage} piercing damage, or none on a {Dexterity save}. Then it flaps off to sulk on a high shelf.', disarmed: 'Read it something first. It likes poetry ({Performance}).' },
    { title: 'Glowing letters on the floor', icon: 'rune-stone', noticed: 'The dust’s been disturbed in a circle, and there are letters under it, very faintly lit ({Arcana}).', setOff: 'Crossing the circle.', does: 'Light comes up through the floor: {damage} damage to everyone in the room, or half on a {Dexterity save}. The letters go out, and begin slowly to come back.', disarmed: 'Rub out the third letter with a wet thumb, from outside ({Arcana}).' },
    { title: 'The floor’s on the ceiling', icon: 'falling', noticed: 'There’s a scatter of coins, a shoe and a surprised-looking cat, all lying on the ceiling ({Perception}).', setOff: 'Getting to the middle of the room.', does: 'Down becomes up. Everyone falls fifteen feet to the ceiling for {damage} damage, or half on a {Dexterity save}. A minute later it changes back.', disarmed: 'Turn over the hourglass on the mantelpiece, whichever way up that is.' },
    { title: 'Helpful broom', icon: 'broom', rooms: 'cupboard|kitchen|hall|lodge|quarters|laboratory', noticed: 'The broom in the corner’s leaning towards the party, not the wall ({Insight}).', setOff: 'Dropping anything, or having muddy boots.', does: 'It sweeps, very hard. Whoever made the mess takes {a little damage} bludgeoning damage, a {Dexterity save} to stay upright, and is swept as far as the stairs.', disarmed: 'Wipe your feet.' },
    { title: 'Somebody else’s face', icon: 'mirror-mirror', rooms: 'mirror|robing|bath|bedchamber|gallery', noticed: 'The reflection’s wearing its rings on the other hand, which would be right, if it weren’t for everyone else’s ({Investigation}).', setOff: 'Meeting its eyes.', does: 'It reaches out, and swaps places. Whoever’s caught (a {Charisma save}) looks out from the glass, and takes {a little damage} damage each minute, while something wearing their face says that it’s fine.', disarmed: 'Hang a cloth over the glass before anyone looks.' },
  ],
  challenges: [
    ...CHALLENGES,
    ...BUILT_CHALLENGES.filter(({ title }) => !/guard|oil/.test(title)),
    { title: 'A door that wants conversation', icon: 'talk', stands: 'The knocker clears its throat. “Business?” it says. It’s been alone for a month, and it isn’t going to waste this.', ways: [{ how: 'Talk about knockers', by: 'Persuasion' }, { how: 'Let it win an argument', by: 'Performance', is: 'easy' }, { how: 'Tell it the hinges have been saying things', by: 'Deception' }] },
    { title: 'Stairs that go round', icon: 'spiral-arrow', stands: 'Forty steps up, there’s the same window, with the same dead fly on the sill. Down does it too.', ways: [{ how: 'Shut your eyes, and count the steps aloud', by: 'Wisdom' }, { how: 'Work out which step’s the join', by: 'Arcana' }, { how: 'Climb out of the window, and in at the next', by: 'Athletics', is: 'hard' }] },
    { title: 'An apprentice, in charge', icon: 'wizard-face', stands: 'Somebody of about fourteen in a robe that’s too long for them holds up a wand. “I’m allowed to,” they say. “He said, if anyone came.” The wand’s fizzing.', ways: [{ how: 'Ask what they’re working on', by: 'Persuasion', is: 'easy' }, { how: 'Say you’re the examiners', by: 'Deception' }, { how: 'Get the wand, gently', by: 'Sleight of Hand', is: 'hard' }] },
    { title: 'The guardian’s instructions', icon: 'robot-golem', stands: 'A clay figure ten feet high stands in the doorway. Round its neck is a card. It says: “Let nobody in. This means you, Osbert.”', ways: [{ how: 'Persuade it that you’re not “nobody”', by: 'Intelligence' }, { how: 'Change the card', by: 'Sleight of Hand' }, { how: 'Go in backwards, so that it thinks you’re leaving', by: 'Deception', is: 'easy' }] },
  ],
  features: [
    ...ROOM_SIGHTS,
    ...BUILT_SIGHTS.filter(({ title }) => !/height marks|painted/.test(title)),
    { title: 'A model of the tower', icon: 'evil-tower', rooms: 'study|map|observatory|hall|golem|library', readAloud: 'On a stand is the tower itself, a foot and a half high, with every window lit. There are people in one of the windows, the size of ants.', notes: 'It’s the party, in this room, looking at something on a stand. What’s done to the model happens to the tower, but gently.' },
    { title: 'Cat, in two places', icon: 'cat', readAloud: 'A grey cat’s asleep on the chair. It’s also asleep on the windowsill.', notes: 'There’s only the one. It’s the only thing here that does as it likes, and it goes wherever there isn’t any danger.' },
    { title: 'Star chart, corrected', icon: 'star-swirl', rooms: 'observatory|map|study|astro', readAloud: 'The night sky’s been painted on the ceiling, very exactly. One star’s been scrubbed out, so hard that the plaster shows.', notes: 'There’s a gap in the real sky as well, if anyone looks ({Arcana}). It was there last month.' },
    { title: 'A shelf of jars', icon: 'vial', rooms: 'specimen|potion|herb|laboratory|store', weight: 2, readAloud: 'Jars, in rows, with neat labels. “Laughter, a child’s.” “Tuesday.” “Fog, best quality.” “Mine. Do not open.”', notes: 'They’re what they say. Tuesday’s been used, but for a drop.' },
    { title: 'Somebody turned into something', icon: 'frog', rooms: 'apprentice|guest|failed|laboratory|kitchen|menagerie', readAloud: 'A toad sits on a cushion, under a glass dome. It’s wearing a small gold chain, and it looks furious.', notes: 'He’s a baron, and he had it coming. He could be changed back by anyone with the right page, and wouldn’t say thank you.' },
    { title: 'Letters, unopened', icon: 'envelope', rooms: 'hall|lodge|study|bedchamber|scroll', readAloud: 'Letters are heaped inside the door, up to the knee. Some are from kings.', notes: 'The one on top’s dated tomorrow, and it’s addressed to the party.' },
    { title: 'An experiment, still running', icon: 'fizzing-flask', rooms: 'laboratory|furnace|failed|golem|alchemist', readAloud: 'Blue liquid goes round and round a tangle of glass pipes, and drips into a flask. The flask’s nearly full. A note beside it says “NOT PAST THE LINE”.', notes: 'It’s a finger’s width from the line, and will get there in an hour. Turning the tap’s all that’s needed ({Arcana} to know which).' },
    { title: 'Snow in a cupboard', icon: 'snowflake-1', rooms: 'cupboard|portal|frozen|bigger|robing', readAloud: 'Behind the coats there’s a pine wood, by night, and it’s snowing. A lantern’s moving, a long way off among the trees.', notes: 'It’s a real place, about a thousand miles north. Shut the door, and it’s a cupboard for an hour.' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/deserter|Tallow/.test(title)),
    { title: 'Osbert, who’s not allowed in', icon: 'wizard-face', readAloud: 'A stout man in a singed hat’s sitting on the stairs, with his chin in his hands. “It was one time,” he says.', notes: 'He was an apprentice for thirty years. He knows every trap here, as he set most of them off. He wants his notebook back, and an apology.' },
    { title: 'Pennyroyal, the housekeeper', icon: 'feather', readAloud: 'A small brisk woman’s dusting a skeleton. “If you’re the new ones,” she says, “the pit wants emptying. If you’re not, wipe your feet.”', notes: 'She isn’t magical, or impressed. She’s got keys to all but the vault, and the wizard’s more afraid of her than she is of him.' },
    { title: 'Something in a circle', icon: 'imp', readAloud: 'A small red creature sits inside a chalk ring, doing a crossword. “Seven letters,” it says. “‘Freedom.’ Blank, E, L, E, A, S, E.”', notes: 'It’ll tell the truth, or most of it, for one word crossed out of its contract. It’s been here for ninety years, and it does the filing.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS.filter(({ title }) => !/mason/.test(title)),
    { title: 'On the front door', icon: 'closed-doors', words: 'No hawkers. No heroes.' },
    { title: 'In the margin of a spell', icon: 'spell-book', words: 'Do NOT say this line aloud. I mean it. L.', notes: 'The line’s been underlined. L’s portrait is in the gallery, with a black ribbon on it.' },
    { title: 'Burned into a workbench', icon: 'burning-book', words: 'It works. It works. Oh, it works too well.' },
  ],
  caches: [
    ...BUILT_CACHES.filter(({ title }) => !/adventurer/.test(title)),
    { title: 'In a hollow book', icon: 'secret-book', rooms: 'library|study|scroll|map|apprentice', weight: 2, kept: 'It’s “A Short History of Turnips”, and it’s been taken down more often than one would think ({Investigation}).' },
    { title: 'Invisible, on the table', icon: 'invisible', kept: 'There’s a clean patch in the dust, the shape of a box. The box is there too ({Arcana}, or walk into it).' },
    { title: 'The wizard’s own chest', icon: 'locked-chest', rooms: 'bedchamber|study|vault|binding', weight: 3, kept: 'It asks for a password. It’s the cat’s name ({Persuasion}, or ask the housekeeper).' },
    { title: 'Under “Miscellaneous”', icon: 'vial', rooms: 'store|specimen|potion|herb|laboratory|wand|cupboard', weight: 2, kept: 'In the last drawer of a great many, behind a stuffed owl.' },
  ],
  finds: [...FINDS, 'A wand, snapped and glued', 'A pointed hat, very small', 'A jar with a moth in it that glows', 'A recipe for soup, in runes', 'An hourglass that runs upwards', 'A bottle of ink that changes colour', 'A feather that won’t stay still', 'A list of things not to touch', 'A chess piece that sulks', 'A library book, sixty years late', 'A crystal ball with a chip in it'],
  valuables: [...VALUABLES, ['A silver astrolabe', 60, 900], ['A star map, on black silk', 50, 700], ['A crystal ball that shows only yesterday', 100, 1800], ['A first edition, signed in blood', 80, 1600], ['A jar of powdered diamond', 100, 3000]],
  coins: [...COINS, 'Coins that were lead until lately', 'A purse that counts what’s in it aloud'],
  doing: alsoDoing({ people: { any: ['Copying out of a book, one word at a time, with one eye shut', 'Trying to get the lid back on something'], several: ['Sitting an examination', 'Standing round a scorch mark, and blaming whoever’s in it'] }, made: { any: ['Fetching water. Nobody’s told it to stop', 'Playing chess against itself, and losing'] }, element: { any: ['Heating the bath water, and resenting it'] }, monster: { any: ['Looking for whoever’s meant to feed it'] }, fiend: { any: ['Reading the small print'] } }),
};
