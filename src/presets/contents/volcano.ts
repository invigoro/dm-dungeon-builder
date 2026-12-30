import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES, WILD_CACHES, WILD_SIGHTS, WILD_TRAPS } from './common';

export const volcano: Contents = {
  settings: { traps: 40 },
  traps: [
    ...WILD_TRAPS.filter(({ title }) => /rocks|pit/.test(title)),
    { title: 'Crust', icon: 'earth-crack', passage: 'too', noticed: 'The black rock gives a little underfoot, and there’s a red line in the cracks ({Nature}).', setOff: 'Standing still on it.', does: 'A leg goes through: {damage} fire damage, or half on a {Dexterity save}. Everyone else has about as long as it takes to say so.', disarmed: 'Lay something flat to walk on, or cross at a run without stopping ({Acrobatics}).' },
    { title: 'The mountain breathes out', icon: 'steam-blast', passage: 'too', noticed: 'The walls are scoured smooth on one side, and it’s quiet now but for a low whistle ({Perception}).', setOff: 'Being here when the whistling stops.', does: 'Steam fills the tunnel from end to end: {damage} fire damage, or half on a {Constitution save}. It does it again every ten minutes.', disarmed: 'Count between one breath and the next ({Nature}), and go straight after.' },
    { title: 'Heavy air', icon: 'poison-cloud', noticed: 'A dead lizard lies in the hollow, and a dead bird, and a dead fox that came for the bird ({Survival}).', setOff: 'Going down into the hollow, or sitting on its floor.', does: 'There’s nothing to smell. Everyone below waist height makes a {Constitution save} each minute, and takes {a little damage} poison damage when they fail.', disarmed: 'Stay upright, and hold a flame at knee height to see where it begins.' },
    { title: 'Glass underfoot', icon: 'broken-bottle', passage: 'too', noticed: 'The floor glitters, and somebody’s wrapped the feet of their boots in rags and left them here ({Perception}).', setOff: 'Walking across it in anything thin.', does: 'It goes through leather: {a little damage} piercing damage, and slower going until it’s been picked out ({Medicine}). It also crunches, so there’s no doing it quietly.', disarmed: 'Sweep a path, or tie on something thick.' },
    { title: 'The smiths’ alarm', icon: 'anvil-impact', noticed: 'A hammer’s been hung over an anvil by a hair, with a wire running from it to the way in ({Perception}).', setOff: 'Touching the wire.', does: 'The hammer falls. The note does {a little damage} damage to anyone within reach of the anvil, and brings whoever works here, with their tools.', disarmed: 'Catch the hammer first ({Sleight of Hand}), or cut the wire while holding both ends ({thieves’ tools}).' },
  ],
  challenges: [
    ...CHALLENGES,
    { title: 'The heat', icon: 'thermometer-hot', stands: 'The air shakes. Buckles are too hot to touch, and somebody’s waterskin has started to sing.', ways: [{ how: 'Go through quickly, and drink all there is', by: 'Constitution' }, { how: 'Take off armour, and wrap up in wet cloth', by: 'Survival', is: 'easy' }, { how: 'Find the draught, and stay in it', by: 'Nature' }] },
    { title: 'Stones across the fire', icon: 'stone-path', ground: 'lava', stands: 'Seven black stones stand out of the glow in a line. The fourth goes down a little, and comes up again.', ways: [{ how: 'Step when it’s up', by: 'Acrobatics' }, { how: 'Watch it for a while, and learn how often', by: 'Insight', is: 'easy' }, { how: 'Jump from the third to the fifth', by: 'Athletics', is: 'hard' }] },
    { title: 'A wall that’s still soft', icon: 'melting-metal', stands: 'The last flow has filled the tunnel to the roof. It’s black outside, and there’s a dent where someone’s pushed it with a pole.', ways: [{ how: 'Break in while it’s soft, and dig fast', by: 'Athletics' }, { how: 'Pour on water, and stand well back', by: 'Nature' }, { how: 'Look for the way that the pole’s owner went', by: 'Investigation' }] },
    { title: 'An offering’s expected', icon: 'burning-embers', stands: 'Three masked figures stand at a stone lip, with a red glow behind them. “Everybody gives something,” says the middle one. “Or somebody.”', ways: [{ how: 'Give up something that burns well' }, { how: 'Say that you’re priests from the other mountain', by: 'Deception' }, { how: 'Know the words, and send them home', by: 'Religion', is: 'hard' }, { how: 'Look like more trouble than you’re worth', by: 'Intimidation' }] },
  ],
  features: [
    ...ROOM_SIGHTS.filter(({ title }) => /forge|altar|Scratches|Beds/.test(title)),
    ...WILD_SIGHTS.filter(({ title }) => title !== 'A campfire, not quite out'),
    { title: 'People made of ash', icon: 'mummy-head', rooms: 'petrified|ash|camp|mouth|crack|travellers', weight: 2, readAloud: 'Grey figures sit, lie and kneel on the ground, smooth as pebbles. One has its arms round a smaller one.', notes: 'They’re hollow. They were people, when the mountain last woke, and there’s nothing left inside but buttons and rings. The small one’s a dog.' },
    { title: 'Black mirror', icon: 'mirror-mirror', rooms: 'obsidian|glass|hall|cave', readAloud: 'A sheet of black glass as tall as a house stands out of the wall. The party’s in it, and a little behind them, so is the glow.', notes: 'Pieces chipped from it are sharp enough to shave with. Reflections in it are a moment late.' },
    { title: 'Columns like organ pipes', icon: 'stalagtite', rooms: 'basalt|column|hall|great', readAloud: 'Stone columns stand packed together, every one with six sides, rising like steps to the roof.', notes: 'Nobody made them ({Nature}). Someone’s carved a small seat into the top of the highest, with a view over everything.' },
    { title: 'Eggs in the embers', icon: 'nest-eggs', rooms: 'hatchery|ember|nest|den|garden|glowing', weight: 2, readAloud: 'A dozen stones as big as buckets sit half buried in hot ash. One’s got a crack in it, and the crack’s got a light in it.', notes: 'Away from the heat, an egg goes cold within the hour. Somebody would pay a fortune for one that hadn’t.' },
    { title: 'A half-made sword', icon: 'broad-dagger', rooms: 'forge|smith|slag|bellows', readAloud: 'A blade lies across the anvil, dull red, with nobody near it. It’s seven feet long.', notes: 'It’s been cooling for a hundred years, and is nearly cold enough to hold.' },
    { title: 'Yellow flowers', icon: 'crystal-cluster', rooms: 'sulphur|vent|steam', readAloud: 'The rock’s grown a crust of yellow needles, as fine as frost. They chime when anyone breathes on them.', notes: 'It’s sulphur, and burns blue. A bag of it’s worth something to an alchemist.' },
    { title: 'Bread', icon: 'sliced-bread', readAloud: 'Six flat loaves are baking on a hot stone, set out in a neat row. One’s been turned over.' },
    { title: 'Snow', icon: 'snowflake-1', readAloud: 'White flakes are coming down, slow and silent, out of the dark. They’re warm.', notes: 'It’s ash. There’s a hole in the roof up there, with a rope hanging just inside it ({Perception}).' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/cage|Tallow|sword|Pim/.test(title)),
    { title: 'Doctor Ammonite', icon: 'spyglass', readAloud: 'A woman with no eyebrows is lowering a thermometer into a crack, on a string. “Splendid,” she says. “Oh dear. Splendid.”', notes: 'She’s worked out when it’ll next erupt, to the hour. It’s sooner than anyone would like. She’ll tell whoever carries her instruments.' },
    { title: 'Somebody chosen', icon: 'crown-of-thorns', readAloud: 'A young man in a wreath sits on a painted chair. He’s been given a lot of very good food, and he’s just begun to wonder why.', notes: 'His whole village is so proud of him. He’d leave at once, if somebody could think of what to tell his mother.' },
    { title: 'Clinker, a smith', icon: 'blacksmith', readAloud: 'A broad person in a leather apron holds up a horseshoe with their bare fingers. It’s white hot. “Close the door,” they say. “There’s a draught.”', notes: 'They’ll mend anything made of metal, or make it better, for a true story that they’ve not heard. They were here before the mountain was.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS.filter(({ title }) => !/door|mason/.test(title)),
    { title: 'Pressed into old lava', icon: 'footprint', words: 'We ran this way.', notes: 'It was written with a finger, while it was soft. There are footprints on either side, and they turn back.' },
    { title: 'Round a stone bowl', icon: 'burning-embers', words: 'Feed me while I am small.' },
    { title: 'Above the forge', icon: 'flat-hammer', words: 'Nothing made here may be used against the maker.', notes: 'It’s a warning, not a rule. Such things turn in the hand ({Arcana}).' },
  ],
  caches: [
    ...WILD_CACHES.filter(({ title }) => !/nest/.test(title)),
    { title: 'In a cooled bubble', icon: 'stone-sphere', weight: 2, kept: 'Inside a hollow ball of rock, that rattles ({Athletics} to crack it). It was thrown in, and the lava closed over it.' },
    { title: 'Thrown, and missed', icon: 'coins-pile', rooms: 'offering|altar|shrine|vent|fire|lake', weight: 2, kept: 'On a ledge below the lip, where offerings that fell short have been piling up. It’s hot, and a long reach ({Athletics}).' },
    { title: 'The smith’s chest', icon: 'locked-chest', rooms: 'forge|smith|slag|store', weight: 2, kept: 'Made of black iron, and locked ({thieves’ tools}). The handle’s hotter than the lid.' },
    { title: 'On an ash figure', icon: 'shiny-purse', kept: 'In what used to be their hand. It comes away when it’s touched, and so does the hand.' },
  ],
  finds: [...FINDS.filter((find) => !/loaf|candles|paper|letter|cards|shopping/.test(find)), 'A lump of black glass', 'A pair of tongs', 'A stone that floats', 'A mask with smoked lenses', 'A pot of burn ointment', 'A fan made of tin', 'A flask, melted out of shape', 'A bag of yellow powder', 'A gauntlet for a hand with four fingers', 'A bell that’s run like wax', 'A boot with no sole'],
  valuables: [...VALUABLES.filter(([name]) => !/silk|tapestry|saffron|vellum|prayer book|lace|lute|portrait/.test(name)), ['A fire opal with a flicker in it', 120, 2000], ['A knife of black glass, with a gold hilt', 40, 600], ['A lump of gold, still warm', 60, 1500], ['A ruby the size of a thumbnail', 200, 3500]],
  coins: [...COINS.filter((coins) => !/sock|cloth/.test(coins)), 'Coins, run together in a lump', 'Coins, black with soot'],
  doing: alsoDoing({ people: { any: ['Cooking on a hot rock', 'Lowering something into the glow on a chain'], several: ['Dancing round a crack in the floor, and getting nearer to it'] }, element: { any: ['Bathing in it', 'Building something out of what’s just cooled'], several: ['Pushing one another in, for fun'] }, dragon: { any: ['Lying in the fire, up to its chin'] }, beast: { any: ['Basking where the floor’s warmest'] } }),
};
