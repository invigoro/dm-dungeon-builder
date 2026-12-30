import type { Contents } from '../../engine/stock/contents';
import { BUILT_CACHES, BUILT_CHALLENGES, BUILT_SIGHTS, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, DOING, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES } from './common';

export const dungeon: Contents = {
  traps: [
    ...BUILT_TRAPS,
    { title: 'The portcullis behind you', icon: 'dungeon-gate', passage: 'too', noticed: 'A groove down each side of the doorway, and rust stains on the sill ({Perception}).', setOff: 'The third person to go through.', does: 'A portcullis drops, and splits the party in two. Whoever’s under it takes {damage} piercing damage, or none on a {Dexterity save}.', disarmed: 'Wedge the grooves ({thieves’ tools}). Lifting it afterwards takes two people ({Athletics}).' },
    { title: 'Rolling stone', icon: 'rolling-energy', passage: 'only', noticed: 'The floor slopes, and both walls are scored at the same height ({Investigation}).', setOff: 'Lifting the latch at the bottom of the slope.', does: 'A round stone comes down the passage, as wide as it is. A {Dexterity save} gets someone into a corner, and the rest take {damage} bludgeoning damage.', disarmed: 'Chock the stone at the top, which means getting there first.' },
    { title: 'Bones that aren’t finished', icon: 'crossed-bones', noticed: 'The skeleton in the corner has too many hands ({Medicine}).', setOff: 'Coming within reach of it.', does: 'The spare hands catch hold ({Dexterity save}), and squeeze for {a little damage} bludgeoning damage a round until they’re prised off ({Athletics}).', disarmed: 'Smash them from out of reach.' },
  ],
  challenges: [
    ...CHALLENGES,
    ...BUILT_CHALLENGES,
    { title: 'The toll', icon: 'two-coins', stands: 'A table across the way, a cash box, and a clerk of whatever lives here. “Two silver each. Four for anyone with a sword.”', ways: [{ how: 'Pay' }, { how: 'Find something wrong with the paperwork', by: 'Investigation' }, { how: 'Say you’re expected', by: 'Deception' }, { how: 'Lean on the table', by: 'Intimidation' }] },
    { title: 'The dark that drinks light', icon: 'candle-light', stands: 'Every light dims to a coal, and then to nothing. There’s a floor, and there are walls, and there’s something else to be felt for.', ways: [{ how: 'Go by touch, roped together', by: 'Perception' }, { how: 'Hum, and listen to what comes back', by: 'Performance', is: 'hard' }, { how: 'Find the stone that’s causing it, and turn it over', by: 'Arcana' }] },
  ],
  features: [
    ...ROOM_SIGHTS,
    ...BUILT_SIGHTS,
    { title: 'The map on the wall', icon: 'treasure-map', readAloud: 'Someone’s drawn a plan of these rooms on the plaster in charcoal, and crossed most of them out.', notes: 'It’s right as far as it goes. The crossed-out rooms are those where somebody died.' },
    { title: 'Water through the ceiling', icon: 'dripping-stone', readAloud: 'Water drips from the roof into a row of helmets, set out to catch it. Every helmet makes a different note.', notes: 'It plays most of a tune. Anyone who whistles the end of it hears a latch lift nearby.' },
    { title: 'A chain with nothing on it', icon: 'crossed-chains', readAloud: 'A chain as thick as an arm is bolted to the wall. It ends in an open collar, big enough to step through.' },
    { title: 'Tally marks in chalk', icon: 'chalk-outline-murder', readAloud: 'Chalk arrows point three different ways. Each has been signed, and each signature’s been crossed out by the next.' },
  ],
  characters: [
    ...CHARACTERS,
    { title: 'Grub, who’s had enough', icon: 'boots', readAloud: 'Somebody very small sits on an upturned bucket, polishing one enormous boot. They don’t look up. “If you’re going to, get on with it.”', notes: 'They’ll tell all they know about the boss for a promise of the other boot.' },
    { title: 'A rival, stuck', icon: 'dungeon-gate', readAloud: '“Ah. Good.” The voice comes from behind the grating. “Would you believe that I was winning?”', notes: 'An adventurer from another party. The rest went on without them. They’ll keep to any bargain that’s been said aloud, and to nothing else.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS,
    { title: 'Rules of the house', icon: 'scroll-unfurled', words: 'No fires. No singing. No feeding it.' },
    { title: 'The builder’s mark', icon: 'compass', words: 'Raised in nine years, by three hundred hands, for one who never came to see it.', notes: 'Beside it are the marks of all the masons ({History}). One of them has a descendant in the nearest town.' },
  ],
  caches: [
    ...BUILT_CACHES,
    { title: 'Tribute, in a heap', icon: 'coins-pile', kept: 'Piled up in front of a rough carving. Those who live here won’t touch it, and won’t forgive anyone who does.' },
    { title: 'A sack marked “mine”', icon: 'swap-bag', kept: 'Under a pile of furs, which has a sleeping smell about it.' },
  ],
  finds: [...FINDS, 'A gnawed drumstick', 'A chipped mug marked “BOSS”', 'A bent spoon, sharpened', 'A bundle of torches', 'A jailer’s ring, with no keys', 'A helmet that’s been used as a pot', 'A tooth on a string', 'A map of somewhere else', 'A whetstone, worn thin'],
  valuables: VALUABLES,
  coins: COINS,
  doing: DOING,
};
