import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, VALUABLES, WILD_CACHES, WILD_SIGHTS, WILD_TRAPS } from './common';

export const forest: Contents = {
  settings: { traps: 35 },
  traps: [
    ...WILD_TRAPS,
    { title: 'Swinging log', icon: 'log', passage: 'too', noticed: 'Two ropes go up into the leaves, and the bark’s been rubbed off a trunk at chest height ({Perception}).', setOff: 'Tripping on a root that’s really a cord.', does: 'A log swings down along the path: {attack}, {damage} bludgeoning damage, and whoever it hits is knocked flat.', disarmed: 'Cut the ropes from up in the tree ({Athletics} to climb).' },
    { title: 'Bear trap', icon: 'wolf-trap', passage: 'too', noticed: 'A ring of leaves that are browner than the rest ({Survival}).', setOff: 'Stepping in it.', does: 'Iron jaws shut: {damage} piercing damage, and whoever’s caught can’t move until it’s prised open ({Athletics}).', disarmed: 'Poke it with a stick.' },
    { title: 'Sleeping flowers', icon: 'vine-flower', noticed: 'There are no insects on these flowers, and a fox is asleep among them ({Nature}).', setOff: 'Stopping to rest nearby.', does: 'Everyone who breathes the scent for a minute falls asleep for an hour, unless they fight it off ({Constitution save}). Others in the woods know this, and come by to look.', disarmed: 'Hold your breath, or burn some sage.' },
    { title: 'Lights among the trees', icon: 'floating-ghost', passage: 'too', noticed: 'The lights stay the same distance off, however fast anyone walks ({Insight}).', setOff: 'Following them.', does: 'They lead to the edge of a bog. Whoever’s in front goes in to the waist ({Dexterity save}), and sinks a little each round until they’re pulled out ({Athletics}).', disarmed: 'Look away, and count to twenty.' },
  ],
  challenges: [
    ...CHALLENGES,
    { title: 'The tree that’s fallen across', icon: 'log', stands: 'An oak’s come down across the way. It’s wider than a tall person’s height, and wasps have moved in.', ways: [{ how: 'Climb over, gently', by: 'Athletics' }, { how: 'Smoke out the wasps', by: 'Survival', is: 'easy' }, { how: 'Go round, through the thick of it', by: 'Nature' }] },
    { title: 'A stag that won’t move', icon: 'deer-head', stands: 'A white stag stands in the path, and lowers its head at whoever comes nearest.', ways: [{ how: 'Put down weapons, and wait', by: 'Animal Handling' }, { how: 'Bow', by: 'Religion', is: 'easy' }, { how: 'Shout, and wave cloaks. The woods won’t forget it', by: 'Intimidation' }] },
    { title: 'The path that’s gone', icon: 'direction-signs', stands: 'It was here a moment ago. Now there are trees in front, and trees behind, and they’re the same trees.', ways: [{ how: 'Find moss, sun and slope, and believe them', by: 'Survival' }, { how: 'Turn a coat inside out, as grandmothers say to', by: 'Arcana', is: 'easy' }, { how: 'Ask the trees nicely, and mean it', by: 'Persuasion' }] },
    { title: 'Bog', icon: 'swamp', stands: 'Bright green, quite flat, and very inviting. There’s a hat on it.', ways: [{ how: 'Go from tussock to tussock', by: 'Acrobatics' }, { how: 'Test each step with a pole', by: 'Survival', is: 'easy' }, { how: 'Lay branches to walk on, for an hour', by: 'Athletics', is: 'easy' }] },
  ],
  features: [
    ...WILD_SIGHTS,
    { title: 'Ribbons on a tree', icon: 'pine-tree', readAloud: 'Hundreds of ribbons are tied to the branches of one old tree. Most have faded to grey. One’s new, and red.', notes: 'Each is a wish. Untying one undoes it, and somebody’s luck goes wrong a day’s walk away.' },
    { title: 'Standing stones, humming', icon: 'stone-pile', rooms: 'stone|circle|grove|ring', readAloud: 'The stones lean in towards each other. Close up, each has a low hum to it, like a cat behind a door.', notes: 'They hum louder near anyone who’s lied today.' },
    { title: 'A cart, and nothing to pull it', icon: 'hand-truck', rooms: 'cart|crossroads|camp', readAloud: 'A cart stands with its shafts on the ground, still loaded. The harness is buckled up, with nothing in it.', notes: 'Hoofprints lead up to the shafts, and stop there.' },
    { title: 'A cottage with smoke from the chimney', icon: 'mushroom-house', rooms: 'hut|cottage|camp', readAloud: 'Smoke rises from the chimney, straight up. The door’s ajar, and there’s a smell of baking.', notes: 'The bread’s burnt. Whoever put it in went out to look at something, an hour ago.' },
    { title: 'A shrine to something small', icon: 'shinto-shrine', rooms: 'shrine|grove|grave|spring', readAloud: 'A little stone house, knee high, with a roof of moss. There are acorns in front of it, in rows.', notes: 'Leave something, and nothing in these woods will steal from the party tonight.' },
    { title: 'Birds, all silent', icon: 'raven', readAloud: 'The branches are full of birds, shoulder to shoulder. None of them makes a sound. They’re all looking the same way.' },
    { title: 'Old swords', icon: 'swords-emblem', rooms: 'battle|grave|field', weight: 2, readAloud: 'Swords stand upright in the turf, rusted to the thickness of a twig. A young tree’s grown up round one, and lifted it off the ground.', notes: 'They mark where people fell. Taking one is noticed.' },
    { title: 'A stream that runs uphill', icon: 'water-splash', ground: 'water', readAloud: 'It takes a moment to see what’s wrong with the stream. It’s going the other way.', notes: 'It’s an old enchantment, and leads to whoever made it ({Arcana}).' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/cage|Mother Tallow/.test(title)),
    { title: 'Bramble, a very small knight', icon: 'fairy-wings', readAloud: 'A person six inches high, in armour made from beetles, is standing on a stump with a thorn drawn. “State your business.”', notes: 'Bramble keeps the path, by order of a queen nobody’s seen for years. Being taken seriously is worth more to them than gold.' },
    { title: 'The charcoal burner', icon: 'fire-axe', readAloud: 'A man black with soot is watching a mound of turf smoke. He’s heard the party for ten minutes, and tells them so.', notes: 'He knows every path. He won’t say what he saw at the heart of the wood unless he’s asked twice.' },
    { title: 'Granny Thorn', icon: 'witch-face', readAloud: 'An old woman’s picking mushrooms into a basket. “Not those,” she says, without turning round, to whoever was about to step on them.', notes: 'She’s as good or as bad as she’s treated. She sells one remedy, always the right one, for something that will be missed.' },
    { title: 'A bandit up a tree', icon: 'robber', readAloud: '“Your money,” says a voice from the leaves, “or…” There’s a pause. “Is there still a bear down there?”', notes: 'There is.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS.filter(({ title }) => !/door|mason/.test(title)),
    { title: 'Carved on a trunk', icon: 'bird-twitter', words: 'Jory loves Wren. Wren does not love Jory. The woods love everyone.', notes: 'Three different hands. The last goes deep into the heartwood, and nobody cut it.' },
    { title: 'On a milestone', icon: 'stone-block', words: 'To the sea, forty miles. To the wood’s heart, as long as you like.' },
    { title: 'On a wooden grave marker', icon: 'grave-flowers', words: 'He left the path to look.' },
  ],
  caches: [
    ...WILD_CACHES,
    { title: 'In a hollow tree', icon: 'tree-door', weight: 2, kept: 'At arm’s length down, under dead leaves ({Investigation}). There’s an owl too.' },
    { title: 'Bandits’ chest', icon: 'locked-chest', rooms: 'camp|hut|tower|battle|cart', weight: 2, kept: 'Locked ({thieves’ tools}), and chained to a tree.' },
    { title: 'Under the roots', icon: 'plant-roots', kept: 'In a badger’s old sett, a good way in. Somebody thin must have put it there.' },
    { title: 'At the foot of a stone', icon: 'stone-block', rooms: 'stone|circle|shrine|grave|grove', kept: 'Offerings, some of them very old. Taking them is a choice.' },
  ],
  finds: [...FINDS.filter((find) => !/spectacles|cards/.test(find)), 'A snare, neatly coiled', 'A hatchet', 'A basket of mushrooms, some of them good', 'A bird’s skull', 'A horn that calls ducks', 'A straw doll with a red thread round it', 'A pot of honey', 'An arrow fletched with green', 'A pipe, and leaf for a week', 'A pressed flower that’s still scented'],
  valuables: [...VALUABLES.filter(([name]) => !/casket|regalia|lute/.test(name)), ['A fox fur, well cured', 5, 60], ['A silver arrowhead', 5, 50], ['A drinking horn, banded in gold', 60, 800], ['A crown of gold oak leaves', 250, 4000]],
  coins: [...COINS, 'Coins in a leather pouch, with leaves among them'],
  doing: alsoDoing({ people: { any: ['Skinning a deer that belongs to somebody else', 'Lost, and unwilling to say so'], several: ['Waiting on both sides of the path'] }, beast: { any: ['Watching from the bank, just far enough off', 'Following at a distance. It’s been there for a mile'] } }),
};
