import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, BUILT_CACHES, BUILT_CHALLENGES, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES } from './common';

export const sewers: Contents = {
  settings: { traps: 40 },
  traps: [
    ...BUILT_TRAPS.filter(({ title }) => /Darts|False floor|Falling block|Alarm/.test(title)),
    { title: 'The bath’s been emptied', icon: 'drowning', passage: 'too', noticed: 'There’s a line of soap scum on the wall, higher than anyone’s head ({Perception}).', setOff: 'Being here when a bell rings somewhere above.', does: 'A bathhouse’s worth of hot water comes down the tunnel. Everyone’s swept along it ({Athletics} to hold on), and takes {damage} bludgeoning damage at the next grating.', disarmed: 'Climb to the ledge when the bell goes. It’s rung every hour.' },
    { title: 'Marsh gas', icon: 'poison-gas', passage: 'too', noticed: 'Bubbles come up in the channel and burst with a smell of eggs ({Nature}).', setOff: 'Holding a flame lower than the knee.', does: 'Blue fire runs the length of the channel: {damage} fire damage to anyone in or beside it, or half on a {Dexterity save}.', disarmed: 'Keep lights high. Or throw a torch in first, from round the corner.' },
    { title: 'Slime on the walk', icon: 'slime', passage: 'too', noticed: 'The bricks shine, and there’s a long streak where somebody’s heel went ({Perception}).', setOff: 'Walking at anything faster than a shuffle.', does: 'Feet go, and then the rest: a {Dexterity save}, or into the channel for {a little damage} damage and a mouthful of it. A {Constitution save} keeps that down.', disarmed: 'Scatter sand or ashes, or hold on to the wall.' },
    { title: 'Grating with a counterweight', icon: 'dungeon-gate', passage: 'too', noticed: 'The chain beside the grating has been oiled, and nothing else here has ({Investigation}).', setOff: 'Lifting the grating without holding down the lever.', does: 'It falls again as soon as somebody’s under it: {damage} piercing damage, or none on a {Dexterity save}. There’s now a grating in the way.', disarmed: 'Tie the lever down ({thieves’ tools}). Those who live here use a bootlace.' },
    { title: 'Smugglers’ hooks', icon: 'fishing-hook', ground: 'water', noticed: 'Cork floats sit in a line across the water, and the water’s moving, and they aren’t ({Survival}).', setOff: 'Wading between them.', does: 'Barbed hooks on a line, just under the surface: {attack}, {damage} piercing damage, and whoever’s caught is held until they’re cut free.', disarmed: 'Unhook the line from its ring, on the left bank ({thieves’ tools}).' },
  ],
  challenges: [
    ...CHALLENGES.filter(({ title }) => title !== 'Black water'),
    ...BUILT_CHALLENGES.filter(({ title }) => /guard|oil/.test(title)),
    { title: 'The current', icon: 'whirlpool-shuriken', stands: 'Two channels meet here, and go down a hole in the middle, turning. A hat goes round and round it.', ways: [{ how: 'Wade across, roped together', by: 'Athletics' }, { how: 'Shut the sluice, which hasn’t been moved in years', by: 'Strength', is: 'hard' }, { how: 'Go hand over hand along the pipe', by: 'Acrobatics' }] },
    { title: 'The smell', icon: 'gluttonous-smile', stands: 'It’s so strong that it’s nearly a colour. Eyes stream, and lamps burn green.', ways: [{ how: 'Hold on to your breakfast', by: 'Constitution' }, { how: 'Stuff a cloth with herbs, or tobacco', by: 'Medicine', is: 'easy' }, { how: 'Find where it’s coming from, and shut the lid', by: 'Survival' }] },
    { title: 'Rats, politely waiting', icon: 'rat', stands: 'Rats line both sides of the tunnel, shoulder to shoulder, up on their hind legs. There’s a gap between them, just wide enough to walk down.', ways: [{ how: 'Walk down the middle, and don’t hurry', by: 'Animal Handling' }, { how: 'Leave something to eat, and let them pass first', by: 'Animal Handling', is: 'easy' }, { how: 'Bow to the large one', by: 'Persuasion' }] },
    { title: 'Bars across the way', icon: 'window-bars', stands: 'Iron bars, as thick as a thumb, from roof to channel bed. One’s been sawn nearly through, and somebody’s filled the cut with soap.', ways: [{ how: 'Finish sawing', by: 'thieves’ tools' }, { how: 'Bend it', by: 'Strength', is: 'hard' }, { how: 'Duck under, where the bottom’s rusted away', by: 'Athletics' }] },
  ],
  features: [
    ...ROOM_SIGHTS.filter(({ title }) => /Barrels|Lids|well|altar|Scratches|Glass/.test(title)),
    { title: 'Light through a grating', icon: 'street-light', rooms: 'under|market|bath|gallows|junction', readAloud: 'Bars of daylight come down through a grating, a long way up. There are feet going by, and somebody’s selling onions.', notes: 'A shout can be heard up there, though nobody would answer it. It’s an easy way to know the hour, and which street this is.' },
    { title: 'What the city’s lost', icon: 'ring', readAloud: 'A ledge has been set out like a shop window: combs, spoons, one earring, a set of teeth, eleven left shoes.', notes: 'A tosher’s collection, laid out to dry. They’ll swap any of it, but not sell.' },
    { title: 'A small boat, moored', icon: 'canoe', ground: 'water', readAloud: 'A flat-bottomed boat’s tied to a ring, with a pole laid across it. It’s been painted black, and so has the pole.', notes: 'Smugglers’. There’s a dry sack under the seat, and a paper with tide times on it.' },
    { title: 'Street, with a roof on it', icon: 'street-light', rooms: 'buried|forgotten|vault|old|walled', weight: 2, readAloud: 'There are cobbles underfoot. On either side are doorsteps, windows, and a sign with a boot on it. Someone’s built the whole city over the top.', notes: 'The boot-maker’s door isn’t locked. The boots in the window are out of fashion by two hundred years, and one pair’s wet.' },
    { title: 'White roots', icon: 'tree-roots', readAloud: 'Roots have come down through the roof, white as string, and reached the water. Things have been woven into them: feathers, ribbon, a doll.', notes: 'They’re from the oak in the square. The doll’s hair is real.' },
    { title: 'A ledger on a nail', icon: 'notebook', rooms: 'office|store|toll|pump|sluice', readAloud: 'A book hangs from a nail by a string. It says when each channel was cleared, and by whom, in twelve years of the same neat hand.', notes: 'The last entry’s “Went to see about the noise in the oldest one”.' },
    { title: 'The white crocodile', icon: 'croc-jaws', ground: 'water', readAloud: 'Something long and pale lies along the bottom of the pool. It’s a good while before it blinks.', notes: 'It’s old, well fed, and somebody’s: there’s a collar on it, with a bell. It only wants to be left alone.' },
    { title: 'Chalk marks', icon: 'chalk-outline-murder', readAloud: 'Marks in three colours of chalk crowd the corner: arrows, circles, an eye, a fish with a line through it.', notes: 'Thieves’, toshers’ and rat catchers’ ({Investigation}). The fish means that something lives in the water.' },
    { title: 'A cork, bobbing', icon: 'square-bottle', readAloud: 'A corked bottle knocks against the grating, over and over. There’s paper in it.', notes: 'It says “Help”, and gives the address of a very good house. The ink’s run, but it’s this week’s date.' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/Ashgrove|cage/.test(title)),
    { title: 'Nan Sieve, a tosher', icon: 'fishing-net', readAloud: 'A woman up to her waist in the channel is shaking something in a sieve. “Mind the third brick,” she says, without turning round.', notes: 'She’s worked these tunnels for fifty years, and can find anything that’s been dropped down any drain. She takes a third. She won’t go near the oldest cistern.' },
    { title: 'An inspector of drains', icon: 'top-hat', readAloud: 'A man in a tall hat and waders holds a lamp up to the wall, and writes something down. He sees the party, and takes out a second form.', notes: 'He’s real, he’s honest, and he’s found something that somebody important doesn’t want found. He doesn’t know it yet. His report’s due tomorrow.' },
    { title: 'Somebody who isn’t dead', icon: 'rolled-cloth', readAloud: 'A pile of wet cloth sits up and coughs. “Is it over?” it says. “Did they believe it?”', notes: 'They’re known to have drowned last week, with witnesses. They’ll pay to stay that way, or be very useful to anyone who’d keep quiet.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS.filter(({ title }) => title !== 'Over the door'),
    { title: 'Cast in an iron cover', icon: 'stone-wheel', words: 'Laid by order of the council, who shall not be blamed.' },
    { title: 'Painted over an arch', icon: 'direction-signs', words: 'Fresh water. Do not foul.', notes: 'It was true a hundred years ago ({History}). The arch leads to something that still thinks so.' },
    { title: 'Scratched at the water line', icon: 'water-drop', words: 'Came up to here. Then up to here. Then we stopped measuring.' },
  ],
  caches: [
    ...BUILT_CACHES.filter(({ title }) => /brick|adventurer|chest/.test(title)),
    { title: 'Behind the grating', icon: 'dungeon-gate', weight: 2, kept: 'In a sack, hung on the inside of a drain too narrow for a grown person’s shoulders ({Sleight of Hand} to hook it out).' },
    { title: 'Under the surface', icon: 'water-splash', ground: 'water', kept: 'On the end of a fine chain, let down where the water’s thickest ({Perception} to see the chain).' },
    { title: 'The guild’s cut', icon: 'locked-box', rooms: 'thieves|guildhall|market|smuggler', weight: 3, kept: 'In an iron box, with a list of who’s paid ({thieves’ tools}). The names are worth something as well.' },
    { title: 'What the rats have brought', icon: 'nest-eggs', rooms: 'rat|larder|nest|king', weight: 3, kept: 'In a nest of shredded silk and somebody’s will. They’ve chosen well.' },
  ],
  finds: [...FINDS.filter((find) => !/dry socks|loaf|shopping/.test(find)), 'A wedding ring, engraved to somebody else', 'A cork leg', 'A glass eye, blue', 'Half a love letter', 'A toy boat', 'A silver-plated tap', 'A rat’s skull on a cord', 'A bar of very good soap', 'A bathhouse token', 'A key that’s been filed smooth', 'A doll with real hair'],
  valuables: [...VALUABLES.filter(([name]) => !/tapestry|prayer book|lace|vellum/.test(name)), ['A signet that somebody threw away', 25, 300], ['A set of gold teeth', 15, 150], ['A stolen chalice, wrapped in a stocking', 60, 900], ['A plague doctor’s mask, silvered', 80, 1200]],
  coins: [...COINS, 'Coins, green with damp', 'Wishing-well pennies, and better'],
  doing: alsoDoing({ people: { any: ['Fishing for something, with a hook and a lamp', 'Changing out of wet clothes'], several: ['Dividing up what they took last night, by candlelight', 'Carrying something long in a carpet'] }, beast: { any: ['Gnawing at a sack that’s got something in it'], several: ['Swimming, nose to tail', 'Pouring out of a pipe, and still coming'] }, mindless: { any: ['Blocking a pipe, and growing', 'Coming up through the grating, a little at a time'] }, monster: { any: ['Lying along the bottom of the channel, with only its eyes out'] } }),
};
