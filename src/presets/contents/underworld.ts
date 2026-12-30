import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES, WILD_CACHES, WILD_SIGHTS, WILD_TRAPS } from './common';

export const underworld: Contents = {
  settings: { traps: 40, others: 60 },
  traps: [
    ...WILD_TRAPS,
    ...BUILT_TRAPS.filter(({ title }) => /Alarm|Darts/.test(title)),
    { title: 'Fungus that screams', icon: 'mushroom-gills', passage: 'too', noticed: 'The tall grey ones have shut their caps, and they lean away from the light ({Nature}).', setOff: 'Bringing a light within ten paces.', does: 'All of them shriek at once. It does {a little damage} damage to anyone who hasn’t covered their ears, and a {Constitution save} keeps the head clear. Things come to see what’s been caught.', disarmed: 'Cover the lights, and feel the way through ({Stealth}).' },
    { title: 'Web across the dark', icon: 'spider-web', passage: 'too', noticed: 'A drop of water’s hanging in mid-air, at chest height ({Perception}).', setOff: 'Walking on.', does: 'It’s as strong as rope, and it sticks: a {Dexterity save}, or be held until cut free ({Athletics}). Someone up above feels it shake, and starts down.', disarmed: 'Burn it, from the bottom, with everybody well back.' },
    { title: 'Spores', icon: 'mushrooms-cluster', noticed: 'There are people sitting among the mushrooms, smiling. There’s a mushroom growing out of one’s ear ({Medicine}).', setOff: 'Breathing in, among them.', does: '{damage} poison damage, or half on a {Constitution save}. Those who fail feel wonderful, and want to sit down.', disarmed: 'Wet cloths over faces, and somebody at the back who hasn’t gone in, with a rope.' },
    { title: 'Bridge with a toll', icon: 'rope-bridge', ground: 'chasm', noticed: 'The knots at this end are old. Those at the far end were tied today, and they’re slip knots ({Investigation}).', setOff: 'Getting halfway over.', does: 'Somebody pulls a string. The bridge swings down against the near wall, with everyone on it: {damage} damage, or half for holding on ({Dexterity save}).', disarmed: 'Send one across first on a line, to retie them ({Acrobatics}).' },
  ],
  challenges: [
    ...CHALLENGES.filter(({ title }) => title !== 'Choked with thorns'),
    { title: 'Dark that goes on', icon: 'candle-light', stands: 'The lamps show a circle of floor, and past that nothing: no wall, no roof, no echo. The ground slopes, and it isn’t clear which way.', ways: [{ how: 'Leave a light behind, and walk straight away from it', by: 'Survival' }, { how: 'Throw stones, and listen', by: 'Perception' }, { how: 'Follow the cart ruts, wherever they go', by: 'Investigation', is: 'easy' }] },
    { title: 'A border', icon: 'barricade', stands: 'A chain’s been stretched between two pillars. Behind it are six guards with covered lamps, a desk, and a set of scales. “Purpose of visit,” says the one at the desk.', ways: [{ how: 'Trade. It’s always trade', by: 'Persuasion' }, { how: 'Show them somebody’s seal', by: 'Deception' }, { how: 'Pay in salt, or in daylight stories', by: 'Performance', is: 'easy' }] },
    { title: 'The current in the sunless sea', icon: 'big-wave', ground: 'water', stands: 'Black water lies as far as the lamps reach. It’s going somewhere, without a ripple, quite fast.', ways: [{ how: 'Build a raft of mushroom caps', by: 'Survival' }, { how: 'Ring the bell on the post, and wait to see who comes', by: 'Wisdom', is: 'easy' }, { how: 'Swim, upstream of where you want to be', by: 'Athletics', is: 'hard' }] },
    { title: 'The old one’s asleep', icon: 'sleepy', stands: 'The hill in the middle of the cavern’s breathing. The way goes over it.', ways: [{ how: 'Over, barefoot, between one breath and the next', by: 'Stealth' }, { how: 'Round, along a ledge as wide as a hand', by: 'Acrobatics' }, { how: 'Hum what the locals hum when they cross', by: 'Performance' }] },
  ],
  features: [
    ...ROOM_SIGHTS.filter(({ title }) => /altar|throne|Statues/.test(title)),
    ...WILD_SIGHTS,
    { title: 'Stars', icon: 'glowing-hands', rooms: 'cavern|city|sea|market|battlefield|field', readAloud: 'There are lights overhead, thousands of them, some moving. It takes a while to see that they’re windows.', notes: 'It’s a town, built downwards from the roof. They lower a basket for traders, if the right lamp’s waved ({History}).' },
    { title: 'The stone people', icon: 'stone-bust', rooms: 'colossus|petrified|garden|temple|forest|gate', readAloud: 'A hand sticks up out of the ground, taller than a house. The rest of it must be down there too.', notes: 'It’s holding something shut. Whoever made it carved instructions round the wrist, and most of them say “do not” ({History}).' },
    { title: 'Forest with no leaves', icon: 'mushrooms', rooms: 'fungus|forest|meadow|farm|glow', weight: 2, readAloud: 'Mushrooms stand as tall as oaks. Pale dust drifts down from them, and settles on everything like snow. Somewhere among them there’s an axe at work.', notes: 'The wood’s as good as timber, if it’s cut at the right hour. The woodcutter’s friendly, but only from a distance, and only if greeted first.' },
    { title: 'A sun on a pole', icon: 'sundial', rooms: 'market|village|post|farm|gate|city', readAloud: 'There’s a lamp on a pole, painted yellow, with a smiling face. Children are lying under it on a blanket.', notes: 'None of them has seen the real one. They’ll have a great many questions.' },
    { title: 'Fish with lamps', icon: 'angler-fish', ground: 'water', readAloud: 'Small lights move about under the water, in pairs. They come to the edge, and stop, and look.', notes: 'They’re good to eat, and they’ll glow for a day afterwards. So will whoever eats them.' },
    { title: 'The long ladder', icon: 'ladder', rooms: 'pillar|abyss|bridge|watchtower|tunnel|stair', readAloud: 'Iron rungs go up the rock, out of the light. There’s a boot on one of them, about twenty feet up, with nobody in it.', notes: 'It comes out in a well, in a village, after two days’ climb. Those who live there think it’s haunted.' },
    { title: 'Silk', icon: 'spider-web', rooms: 'web|cages|egg|hollow', weight: 2, readAloud: 'Grey silk hangs in sheets from the roof. There are shapes wrapped up in it: a horse, a cart, a person with one hand free.', notes: 'The hand moves, a little. They’ve been there for three days, and they know what’s upstairs.' },
    { title: 'Whispering crystals', icon: 'crystal-growth', rooms: 'crystal|singing|cavern|shrine', readAloud: 'The crystals here are talking, all at once and very low. When the party stops to listen, so do they.', notes: 'They keep the last thing that was said near them. One’s got the voice of somebody who came this way a year ago, asking not to be followed.' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/sword/.test(title)),
    { title: 'Moth, a guide', icon: 'butterfly', readAloud: 'A person all in grey is sitting just outside the light. They’ve been there for some time. “You walk loudly,” they say. “I can show you how not to.”', notes: 'They were born down here, and the lamps hurt their eyes. They’ll lead anyone anywhere, for something that’s been in the sun. They don’t go near the throne.' },
    { title: 'The ferryman’s daughter', icon: 'canoe', readAloud: 'A girl leans on a pole, in a boat made of a single shell. “One coin, one tooth or one song,” she says. “Each.”', notes: 'The song has to be new to her. She’s heard most of them. She won’t put anyone down on the far shore after the bell’s rung.' },
    { title: 'Professor Umber', icon: 'spectacles', readAloud: 'A man with a very long beard’s taking notes, by the light of a mushroom. He holds up a hand. “Year?” he says.', notes: 'He came down for a weekend. When he’s told, he’ll sit for a while, and then ask who won. He’s drawn the only good map there is.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS.filter(({ title }) => !/mason|door/.test(title)),
    { title: 'Where the daylight ends', icon: 'sunbeams', words: 'Look back once.' },
    { title: 'Round the rim of the abyss', icon: 'hole', words: 'We dropped a bell. We are still listening.', notes: 'Anyone who’s quiet for a minute can hear it, very faintly, ringing as it falls.' },
    { title: 'On a milestone', icon: 'stone-tablet', words: 'To the sun: nine days. To the other one: four.' },
  ],
  caches: [
    ...WILD_CACHES,
    { title: 'Trader’s drop', icon: 'hand-truck', weight: 2, kept: 'Behind a stone with a white stripe. It’s left for somebody who’ll leave something else in its place, and they’ll know if it’s gone.' },
    { title: 'Spun into a web', icon: 'spider-web', rooms: 'web|egg|hollow|cage', weight: 3, kept: 'In a bundle the size of a person, which it is. They won’t be needing it ({Athletics} to cut it down quietly).' },
    { title: 'In the colossus’s eye', icon: 'eyeball', rooms: 'colossus|temple|throne|gate|petrified', weight: 2, kept: 'The left one’s hollow, and somebody’s made a home in it, and gone out ({Athletics} to climb up).' },
    { title: 'On the shore', icon: 'square-bottle', ground: 'water', kept: 'Washed up with the bones, from a ship. Nobody’s ever seen a ship here.' },
  ],
  finds: [...FINDS.filter((find) => !/loaf|polish|shopping/.test(find)), 'A pair of smoked spectacles', 'A bag of salt, sealed as if it were gold', 'A lump of glowing fungus, in a net', 'A whistle too high to hear', 'A cloak woven from spider silk, torn', 'A dried blind fish', 'A stone carving of the sun, not quite right', 'A coil of silk rope', 'A child’s drawing of a tree, with the leaves blue', 'A bone comb', 'A map, in knots'],
  valuables: [...VALUABLES.filter(([name]) => !/saffron/.test(name)), ['A bolt of spider silk', 50, 900], ['A black sapphire', 150, 2800], ['A crown made for something with horns', 200, 4500], ['A lamp that’s never gone out', 80, 1500], ['A seed, in a gold case', 60, 1000]],
  coins: [...COINS, 'Square coins, with no face on them', 'Shells, that spend as coins do here'],
  doing: alsoDoing({ people: { any: ['Leading a string of pack lizards, with bells tied up in cloth', 'Cutting mushrooms, and stacking them'], several: ['Trading, by signs, with people who can’t be seen', 'Carrying a covered chair, at a run'] }, beast: { any: ['Grazing on the walls'] }, monster: { any: ['Hanging from the roof, and letting down a thread', 'Listening to the floor with one ear'] }, undead: { any: ['Marching, in good order, for a war that’s been over for an age'] }, element: { any: ['Asleep as a hill, and just turning over'] } }),
};
