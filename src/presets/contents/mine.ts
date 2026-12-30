import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, BUILT_CACHES, BUILT_CHALLENGES, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES, WILD_CACHES, WILD_SIGHTS, WILD_TRAPS } from './common';

export const mine: Contents = {
  settings: { traps: 45 },
  traps: [
    ...WILD_TRAPS.filter(({ title }) => /pit|rocks/.test(title)),
    { title: 'The prop that’s holding it up', icon: 'wood-beam', passage: 'too', noticed: 'The timber’s bowed like a drawn bow, and it creaks when anyone breathes ({Perception}).', setOff: 'Leaning on it, or squeezing past in a hurry.', does: 'The roof comes in: {damage} bludgeoning damage to everyone near, or half on a {Dexterity save}. What’s left is a heap to dig through.', disarmed: 'Set another prop beside it before anyone goes by ({Athletics}).' },
    { title: 'Runaway wagon', icon: 'mine-wagon', passage: 'only', noticed: 'The rails are bright, and the wedge under the wagon at the top of the slope has a cord tied to it ({Investigation}).', setOff: 'Treading on the loose sleeper.', does: 'A ton of ore comes down the rails. A {Dexterity save} gets someone flat against the wall, and the rest take {damage} bludgeoning damage.', disarmed: 'Throw the points, which are rusted, and send it down the other branch ({Athletics}).' },
    { title: 'Firedamp', icon: 'poison-gas', passage: 'too', noticed: 'The bird in the cage by the wall is lying on its back ({Nature}).', setOff: 'Bringing in a flame.', does: 'The air itself goes up: {damage} fire damage to everyone, or half on a {Dexterity save}. It can be heard all through the workings.', disarmed: 'Go in without lights, or beat the air out with a coat for a quarter of an hour ({Constitution}).' },
    { title: 'A charge that didn’t go off', icon: 'dynamite', noticed: 'A hole’s been drilled in the rock, with an inch of fuse sticking out ({Investigation}).', setOff: 'Striking a spark near it, or hitting the wall.', does: 'It goes off, some years late: {damage} damage to all within ten paces, or half on a {Dexterity save}.', disarmed: 'Wet the fuse, and draw it out slowly ({thieves’ tools}).' },
    { title: 'Rotten ladder', icon: 'ladder', noticed: 'The rungs are black in the middle, and the third one down is only bark ({Survival}).', setOff: 'Putting weight on the third rung.', does: 'It goes, and so do those below it. Whoever’s on it falls to the next landing for {damage} damage, or catches hold of the side ({Dexterity save}).', disarmed: 'Climb by the uprights, or let down a rope.' },
  ],
  challenges: [
    ...CHALLENGES,
    ...BUILT_CHALLENGES.filter(({ title }) => /guard|stair/.test(title)),
    { title: 'The lift', icon: 'cage', rooms: 'shaft|winding|working|hollow', stands: 'A cage of planks hangs over the shaft on a rope as thick as a wrist. The winch is up here. Whoever goes down needs somebody to wind it.', ways: [{ how: 'Wind it steadily, all the way', by: 'Athletics' }, { how: 'Find the weight that balances it, and mend that', by: 'Investigation' }, { how: 'Slide down the rope', by: 'Acrobatics', is: 'hard' }] },
    { title: 'Rails across nothing', icon: 'rail-road', stands: 'The ground’s gone. The rails haven’t: they cross the hole with their sleepers dangling, and a wagon stands on this side.', ways: [{ how: 'Walk a rail', by: 'Acrobatics' }, { how: 'Ride the wagon over, fast', by: 'Constitution' }, { how: 'Lash the sleepers together first', by: 'Survival', is: 'easy' }] },
    { title: 'Knocking in the wall', icon: 'hammer-drop', stands: 'Three knocks, from inside the rock. After a while there are three more, a little nearer.', ways: [{ how: 'Knock back, and work out the signal', by: 'History' }, { how: 'Dig toward it, for two hours', by: 'Athletics' }, { how: 'Leave a crust, as miners do, and walk on without looking round', by: 'Religion', is: 'easy' }] },
    { title: 'Miners who won’t come out', icon: 'mining-helmet', stands: 'Six people have barred the tunnel with a wagon, and sit behind it with picks. They haven’t been paid since spring, and they’ve heard what’s below.', ways: [{ how: 'Promise to see them paid, and mean it', by: 'Persuasion' }, { how: 'Pay them' }, { how: 'Say it’s dead', by: 'Deception', is: 'hard' }] },
  ],
  features: [
    ...ROOM_SIGHTS.filter(({ title }) => /forge|Beds|hearth|altar|Straw/.test(title)),
    ...WILD_SIGHTS.filter(({ title }) => title !== 'A name cut deep'),
    { title: 'The gold that isn’t', icon: 'gold-mine', rooms: 'vein|seam|face|pocket|sealed', readAloud: 'The whole wall glitters. There are pick marks all over it, and then, about shoulder height, they stop.', notes: 'It’s fool’s gold ({Nature}). The last blow opened a crack, and there’s cold air coming out of that.' },
    { title: 'Names on the lamp board', icon: 'mining-helmet', rooms: 'lamp|mouth|office|pay|winding|bunk', readAloud: 'A board on the wall has forty hooks and forty brass tags. Every lamp’s back in its place, except for seven.', notes: 'A lamp’s taken going in, and hung up coming out. The seven tags all have the same surname.' },
    { title: 'Tea, still warm', icon: 'campfire', rooms: 'camp|mess|bunk|office|smithy', readAloud: 'A kettle, five tin mugs, and a loaf with one slice cut. Steam’s coming off the mugs.', notes: 'They went further in, all five, and didn’t take their coats ({Survival}).' },
    { title: 'Something’s ribs', icon: 'dinosaur-bones', rooms: 'bones|seam|face|hollow|gallery|dug', readAloud: 'The tunnel goes between two rows of curved white pillars, which meet overhead.', notes: 'They’re ribs. The miners dug the length of it without knowing, and it’s seams of good ore on either side ({Nature}).' },
    { title: 'A door, where there can’t be one', icon: 'closed-doors', rooms: 'face|dug|sealed|drift|working', weight: 2, readAloud: 'The pick marks end at a door. It’s dressed stone, with a lintel, and the rock’s grown round it.', notes: 'Nobody had dug here before. It opens towards the party, and it’s been scraped along the floor lately.' },
    { title: 'Toy wagon', icon: 'mine-wagon', readAloud: 'A little wagon, carved from pit prop, stands on two lengths of string laid out like rails.', notes: 'A miner’s been making it for a birthday. It’s finished but for one wheel, and the wheel’s in a waistcoat, on a hook, near the way out.' },
    { title: 'A wall of props', icon: 'wood-beam', rooms: 'gallery|drift|sealed|hollow', readAloud: 'Timbers have been set here so close together that they touch, from floor to roof, as if there were something to hold back rather than up.', notes: 'They’ve been hammered in from this side. On the other, something leans.' },
    { title: 'Water with a skin on it', icon: 'water-splash', ground: 'water', readAloud: 'The water’s orange, and has a skin on it like cold soup. A rope goes down into it, and it’s tight.', notes: 'There’s a sunken wagon on the end, with its load still in it ({Athletics} to haul it up, and a lot of noise).' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/cage|Hallow|Tallow|sword/.test(title)),
    { title: 'Deep Mabel', icon: 'miner', readAloud: 'A woman with one white eye is listening to the rock, with a tin mug held against it. She waves for quiet.', notes: 'She can hear where it’s hollow, and what’s walking there. She’ll say, for a drink. She was the one who told them to stop digging.' },
    { title: 'The new owner', icon: 'top-hat', readAloud: 'A person in very clean boots holds a map the wrong way up. “I was assured,” they say, “that there was a railway.”', notes: 'They bought the mine from a man in a tavern. The deeds are real. The man’s cousin works for what lives at the bottom.' },
    { title: 'Tam Underlight', icon: 'lantern-flame', readAloud: 'A boy with a lantern sits by a pony, with his arm over its neck. “She won’t go any further,” he says. “She’s never wrong.”', notes: 'The pony’s right. He knows every passage as far as this one, and he’d lead anyone who’ll take them both back up.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS.filter(({ title }) => !/mason|door/.test(title)),
    { title: 'Chalked on a prop', icon: 'wood-beam', words: 'Good for one year. J.', notes: 'There’s a date, and it was eleven years ago.' },
    { title: 'By the way in', icon: 'coal-wagon', words: 'No whistling. No women named Ruth. Leave the first crust for them below.', notes: 'Nobody remembers what Ruth did ({History}).' },
    { title: 'At the end of the seam', icon: 'mining', words: 'It stops being rock here.' },
  ],
  caches: [
    ...WILD_CACHES.filter(({ title }) => !/nest/.test(title)),
    ...BUILT_CACHES.filter(({ title }) => /chest|adventurer/.test(title)),
    { title: 'Under a wagon', icon: 'mine-wagon', weight: 2, kept: 'One’s been tipped over where the rails end, and there’s a gap beneath it just wide enough for an arm ({Investigation}).' },
    { title: 'The pay chest', icon: 'locked-chest', rooms: 'pay|office|weighing', weight: 3, kept: 'Bolted to the floor and locked ({thieves’ tools}). The bolts are longer than the floor’s thick ({Investigation} to notice).' },
    { title: 'A miner’s own share', icon: 'swap-bag', kept: 'Behind a wedge in the wall, with a chalk cross above it. It’s how things are kept from the foreman.' },
    { title: 'In the lunch tin', icon: 'knapsack', rooms: 'mess|bunk|camp|lamp', kept: 'Under half a pasty that nobody would lift.' },
  ],
  finds: [...FINDS.filter((find) => !/whistle|polish/.test(find)), 'A brass tag with a number on it', 'A pick handle, carved with a face', 'A coil of fuse', 'A tin mug with somebody’s name scratched in it', 'A birdcage, with its door open', 'A lump of coal with a fern in it', 'A candle, bitten', 'A pair of knee pads', 'A lamp, with an inch of oil', 'A lucky horseshoe', 'A deck plan of the workings, out of date'],
  valuables: [...VALUABLES.filter(([name]) => !/saffron|silk|tapestry|lute/.test(name)), ['A nugget like a clenched fist', 60, 1200], ['A bag of gold dust', 15, 400], ['A seam of silver, in a lump', 10, 250], ['An uncut emerald, still in its rock', 100, 2500]],
  coins: [...COINS, 'Wages, in paper twists', 'Company tokens, good at any mint'],
  doing: alsoDoing({ people: { any: ['Loading a wagon with whatever isn’t nailed down', 'Digging, with a lookout posted'], several: ['Sharing a pipe under a sign that says not to', 'Arguing over a map, with a lamp on each corner of it'] }, beast: { any: ['Nosing through an old lunch tin'] }, monster: { any: ['Making a tunnel that isn’t on the map', 'Sharpening something against the rails'] }, element: { any: ['Going through the rock as if it were water, and back'] } }),
};
