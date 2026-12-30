import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, VALUABLES, WILD_CACHES, WILD_SIGHTS, WILD_TRAPS } from './common';

export const cave: Contents = {
  settings: { traps: 35 },
  traps: [
    ...WILD_TRAPS,
    { title: 'Thin crust', icon: 'earth-crack', passage: 'too', noticed: 'The floor rings like a bowl underfoot ({Nature}).', setOff: 'More than one person on it at a time.', does: 'It breaks, and they drop into the cave beneath: {damage} bludgeoning damage, or half on a {Dexterity save}. Climbing back takes a rope or some skill ({Athletics}).', disarmed: 'Cross one by one, lying flat.' },
    { title: 'Puffballs', icon: 'mushrooms', noticed: 'The mushrooms here are swollen tight, and a dead bat lies among them ({Nature}).', setOff: 'Brushing against one.', does: 'They burst, one after another. Everyone nearby takes {damage} poison damage, or half on a {Constitution save}, and coughs loudly for a minute.', disarmed: 'Wet them down first, or hold a cloth to the face and tread carefully ({Stealth}).' },
    { title: 'Bad air', icon: 'poison-cloud', noticed: 'Flames burn low and blue ({Survival}).', setOff: 'Staying longer than it takes to say so.', does: 'Heads swim. Everyone makes a {Constitution save} each minute, and takes {a little damage} poison damage when they fail. Open flames go out, or worse.', disarmed: 'Keep moving, and keep heads low.' },
    { title: 'Stones on a string', icon: 'stone-pile', passage: 'too', noticed: 'A cord’s been laid along the wall, and stained to match it ({Perception}).', setOff: 'Following the wall by touch in the dark.', does: 'Stones that were stacked overhead come down: {damage} bludgeoning damage, or half on a {Dexterity save}. Everyone who lives here hears it.', disarmed: 'Cut the cord at both ends at once ({thieves’ tools}).' },
  ],
  challenges: [
    ...CHALLENGES,
    { title: 'The squeeze', icon: 'hole', stands: 'The way on is a crack a foot and a half wide and thirty feet long. It bends in the middle.', ways: [{ how: 'Breathe out, and wriggle', by: 'Acrobatics' }, { how: 'Take everything off, and push it ahead', by: 'Dexterity', is: 'easy' }, { how: 'Look for another way round, for an hour', by: 'Survival' }] },
    { title: 'Bats, thousands of them', icon: 'evil-bat', stands: 'The whole roof is moving. The floor’s soft with what they’ve left there.', ways: [{ how: 'Creep through without a light', by: 'Stealth' }, { how: 'Wait until dusk, when they all go out' }, { how: 'Go through at a run, with cloaks over heads', by: 'Constitution', is: 'easy' }] },
    { title: 'The slope of loose stone', icon: 'falling-rocks', stands: 'A steep slope of scree, that slides two steps down for every three up.', ways: [{ how: 'Run at it', by: 'Athletics' }, { how: 'Pick out the stones that are bedded', by: 'Nature' }, { how: 'Go up the side wall, with a rope for the rest', by: 'Athletics', is: 'hard' }] },
    { title: 'Voices that come back wrong', icon: 'echo-ripples', stands: 'Three tunnels, and an echo that answers a moment too soon. It says the words, but not quite in the same order.', ways: [{ how: 'Work out which tunnel the echo doesn’t come from', by: 'Perception' }, { how: 'Follow the air', by: 'Survival', is: 'easy' }, { how: 'Ask it something, and listen to what it changes', by: 'Insight' }] },
  ],
  features: [
    ...WILD_SIGHTS,
    { title: 'Painted hands', icon: 'open-palm', rooms: 'paint|mouth|great|camp', readAloud: 'Hands have been stencilled on the rock in red, hundreds of them, from the floor to well above anyone’s reach.', notes: 'One of the lowest has six fingers. It’s newer than the rest.' },
    { title: 'Glowing worms', icon: 'glowing-hands', readAloud: 'Blue points of light cover the roof, like a sky with too many stars. Threads hang down from them, almost too fine to see.', notes: 'They dim when there’s a loud noise. The threads are sticky, and harmless.' },
    { title: 'The stone organ', icon: 'dripping-stone', rooms: 'drip|hanging|great|whisper|cavern', readAloud: 'Curtains of stone hang in folds from the roof. The wind moves through them, and they sound a low note, on and off, like breathing.', notes: 'Struck in the right order, they carry for a mile through the caves. Those who live here use it to talk to each other.' },
    { title: 'A pool with no bottom', icon: 'water-splash', ground: 'water', readAloud: 'The water’s so clear that the edge of it can only be told by touch. The bottom drops away into blue, and then into black.', notes: 'Small white fish, with no eyes, come to anything warm.' },
    { title: 'A boat', icon: 'canoe', ground: 'water', readAloud: 'A small boat’s been pulled up on the stones. There’s no way in here that’s wide enough for it.', notes: 'It was built here, by someone who meant to leave by the river. They got as far as the oars.' },
    { title: 'Bones in the wall', icon: 'dinosaur-bones', rooms: 'bone|great|cavern|den|dry', readAloud: 'A skeleton longer than a wagon lies in the rock itself, curled up as though it were asleep.' },
    { title: 'Crystals', icon: 'crystal-growth', rooms: 'crystal|glow|cave', readAloud: 'Crystals as thick as a leg cross from wall to wall. Lamplight goes in at one end of them, and comes out a different colour.', notes: 'A piece broken off is worth a few coins, and rings for an hour.' },
    { title: 'Warm stone', icon: 'steam', rooms: 'steam|vent|moss|nest|den|warm', readAloud: 'The rock’s warm here, and damp, and there’s moss on it as soft as a bed. Something’s slept in it lately.' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/cage|Mother Tallow/.test(title)),
    { title: 'Odd Fennick, a hermit', icon: 'beard', readAloud: 'A man with a beard to his belt is fishing, in what turns out to be a bucket.', notes: 'He’s been here nineteen years, and talks to the dark as to a neighbour. He knows which caves flood, and when. He won’t go near the largest.' },
    { title: 'A miner on a ledge', icon: 'mining-helmet', readAloud: '“Don’t shout!” The whisper comes from overhead. “It’s right underneath me. It’s been there since yesterday.”', notes: 'She fell through from an old working. She has a pick, some blasting powder, and a broken ankle.' },
    { title: 'Drip, who’s made of stone', icon: 'rock-golem', readAloud: 'What looked like a pillar says, very slowly, “Ex. Cuse. Me.”', notes: 'It’s been standing here for a thousand years, and somebody’s left a rucksack on its foot. It answers one question truly, if there’s time to wait for the answer.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS.filter(({ title }) => title !== 'Over the door'),
    { title: 'Smoke on the roof', icon: 'candle-flame', words: 'GO BACK. IT IS NOT A CAVE.', notes: 'It’s been written with a candle, by someone lying on their back.' },
    { title: 'Scratched beside a crack', icon: 'chisel', words: 'Tomas went in here on the ninth. I wait until the twelfth.', notes: 'There’s a heel of candle, and twelve scratches.' },
    { title: 'Smugglers’ marks', icon: 'anchor', words: 'Three fathoms at the turn. Mind the old man. Share and share alike.', notes: 'The old man’s a rock, or was ({Investigation}).' },
  ],
  caches: [
    ...WILD_CACHES,
    { title: 'Among the bones', icon: 'ribcage', kept: 'Under what’s left of several meals ({Investigation}). Whatever ate them had no use for it.' },
    { title: 'Smugglers’ barrels', icon: 'barrel', rooms: 'smuggler|larder|camp|store', kept: 'Under a tarpaulin, chalked with a mark that others will know.' },
    { title: 'Under the water', icon: 'water-splash', ground: 'water', kept: 'In a sack, tied to a rock and sunk in three feet of water ({Perception}).' },
    { title: 'The hoard’s edge', icon: 'coins-pile', rooms: 'lair|hoard|nest|den', weight: 3, kept: 'Heaped up, and slept on. There’s a hollow in the middle of it that’s still warm.' },
  ],
  finds: [...FINDS.filter((find) => !/loaf|boot polish/.test(find)), 'A miner’s lamp, dry', 'A coil of fuse', 'A blind white fish, dried', 'A boot, with the foot’s bones', 'A smooth stone with a hole through it', 'A bear’s claw', 'A flint knife, very old and very sharp', 'A lump of ore that could be anything', 'A bone flute', 'A piece of blue chalk'],
  valuables: [...VALUABLES.filter(([name]) => !/saffron|silk|tapestry/.test(name)), ['A gold nugget', 10, 400], ['A geode, not yet split', 5, 80], ['A fist-sized amethyst', 40, 600], ['An idol in green stone', 50, 1200]],
  coins: [...COINS, 'Coins, crusted together with lime'],
  doing: alsoDoing({ beast: { any: ['Licking salt off the rock'], several: ['Hanging from the roof, and all looking down'] }, people: { any: ['Dyeing the river, to see where it comes out', 'Painting on the wall, and rather well'] } }),
};
