import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, BUILT_CACHES, BUILT_CHALLENGES, BUILT_SIGHTS, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES } from './common';

export const castle: Contents = {
  settings: { traps: 35 },
  traps: [
    ...BUILT_TRAPS,
    { title: 'Murder holes', icon: 'arrow-dunk', rooms: 'gatehouse|antechamber|lodge|guard', noticed: 'Square holes in the ceiling, and a smell of hot oil ({Perception}).', setOff: 'Stopping beneath them, or trying the inner door.', does: 'Boiling oil pours down: {damage} fire damage, or half on a {Dexterity save}.', disarmed: 'Hold a table overhead, or deal with whoever’s upstairs.' },
    { title: 'Falling chandelier', icon: 'candlebright', rooms: 'hall|chamber|music|gallery', noticed: 'The chandelier’s rope is tied off beside the door, with a knot made to slip ({Perception}).', setOff: 'Anyone standing by the door can do it, with one pull.', does: 'It comes down on whoever’s in the middle of the room: {damage} bludgeoning damage, or half on a {Dexterity save}. What was lit is now on the floor.', disarmed: 'Tie the knot again properly.' },
    { title: 'The false step', icon: 'stairs', noticed: 'One step’s an inch higher than the others ({Investigation}).', setOff: 'Running up or down it.', does: 'Whoever’s running falls the whole flight: {a little damage} bludgeoning damage and a great deal of noise, unless they catch themselves ({Dexterity save}).', disarmed: 'Mark it with chalk, and walk.' },
    { title: 'Suit of armour, falling', icon: 'visored-helm', noticed: 'A suit of armour stands on a plinth, and a cord runs from its heel to the carpet ({Perception}).', setOff: 'Treading on the edge of the carpet.', does: 'The halberd falls first: {attack}, {damage} slashing damage. Then the rest of it, very loudly.', disarmed: 'Cut the cord, or step over the edge.' },
  ],
  challenges: [
    ...CHALLENGES,
    ...BUILT_CHALLENGES,
    { title: 'A steward with a list', icon: 'scroll-quill', stands: 'A steward wants to know who the party are, whom they’re with, and why their boots are like that.', ways: [{ how: 'Give a name that’s on the list', by: 'Deception' }, { how: 'Complain about the service', by: 'Performance' }, { how: 'Be carrying something that’s expected', by: 'Persuasion', is: 'easy' }] },
    { title: 'Hounds', icon: 'sniffing-dog', stands: 'Three hounds lie across the doorway. They’re well trained, and they’ve been trained to do this.', ways: [{ how: 'Find out the word they know', by: 'Animal Handling' }, { how: 'Send something good to eat the other way', by: 'Animal Handling', is: 'easy' }, { how: 'Go by the window ledge', by: 'Acrobatics' }] },
  ],
  features: [
    ...ROOM_SIGHTS,
    ...BUILT_SIGHTS,
    { title: 'Portraits, with a gap', icon: 'portrait', readAloud: 'Eleven generations look down from the wall, all with the same chin. There’s a pale square where a twelfth used to hang.', notes: 'It’s in the attic, facing the wall. The chin’s different.' },
    { title: 'A cradle, rocking', icon: 'rocking-chair', rooms: 'nursery|chamber|solar', readAloud: 'An old cradle, with a clean blanket. It’s moving, very slightly.', notes: 'There’s a draught from behind the panelling, where a passage comes out ({Investigation}).' },
    { title: 'The garden’s one flower', icon: 'flower-emblem', rooms: 'garden|courtyard|bailey', readAloud: 'Everything here’s dead but for one white rose, which is in full bloom, whatever the season.', notes: 'It was planted on a grave. If it’s picked, the nearest dog howls until dawn.' },
    { title: 'Muddy boots by the door', icon: 'boots', readAloud: 'A line of boots stands by the wall, all muddy and all the same size but for one pair. Those are tiny, and wet.' },
    { title: 'The banner that’s upside down', icon: 'flying-flag', readAloud: 'The family’s banner hangs over the hearth, wrong way up.', notes: 'It’s a signal. Someone here wants help from outside, and daren’t ask ({History}).' },
  ],
  characters: [
    ...CHARACTERS,
    { title: 'Hesper, the cook', icon: 'chef-toque', readAloud: 'A broad woman with flour to her elbows looks the party up and down. “You’ll be the ones who didn’t come in by the gate. Sit. Eat.”', notes: 'She’s run this house for thirty years, whoever’s name was over the door. She’ll help anyone who clears their plate.' },
    { title: 'The younger son', icon: 'person', readAloud: 'A young man in very good clothes is climbing out of a window. He stops, with a leg on each side of it.', notes: 'He’s eloping, tonight, with somebody quite unsuitable. He’ll trade a key to the family’s rooms for a rope and no questions.' },
    { title: 'Old Corin, the gaoler', icon: 'skeleton-key', readAloud: 'An old man’s asleep in a chair by the door, with a ring of keys on his chest. He isn’t snoring.', notes: 'He’s awake, and has been hoping for years that someone would take them.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS,
    { title: 'The family’s motto', icon: 'bordered-shield', words: 'What we have, we were given. What we were given, we keep.', notes: 'Underneath, much smaller and much later: “ask who by”.' },
    { title: 'A memorial brass', icon: 'hasty-grave', words: 'Here lies Osric, third of that name, who built this tower and was warned about it.' },
    { title: 'A note under a cup', icon: 'scroll-quill', words: 'Not the wine.' },
  ],
  caches: [
    ...BUILT_CACHES,
    { title: 'The jewel case', icon: 'jewel-crown', rooms: 'lord|solar|chamber|guest|nursery', kept: 'In a locked case, on a dressing table ({thieves’ tools}). The maid has counted what’s in it.' },
    { title: 'Behind the portrait', icon: 'portrait', rooms: 'gallery|hall|council|study|library|music', kept: 'A small iron door behind the third picture along, whose hinges are on the wrong side ({Investigation}).' },
    { title: 'In the family tomb', icon: 'coffin', rooms: 'chapel', kept: 'Under an effigy’s folded hands. It’s well known, and well cursed, as they say in the kitchen.' },
    { title: 'In the flour bin', icon: 'barrel', rooms: 'kitchen|larder|buttery|store', kept: 'A foot down, wrapped in oilcloth. It’s the cook’s, against her old age.' },
  ],
  finds: [...FINDS, 'A napkin with a crest on it', 'A falconer’s glove', 'A bill, unpaid for years', 'A half-embroidered cushion', 'A seating plan, much corrected', 'A bottle of very old wine', 'A brass hand bell', 'A dog’s collar, engraved “Duke”', 'An invitation, with the date torn off', 'A silver-backed hairbrush'],
  valuables: [...VALUABLES, ['A signet ring', 20, 200], ['A silver salt cellar, like a ship', 60, 700], ['A duke’s chain of office', 300, 4000], ['A portrait in a gilded frame', 100, 1500]],
  coins: [...COINS, 'The week’s wages, in small packets', 'Rents, in a labelled bag'],
  doing: alsoDoing({ people: { any: ['Searching the room for somebody else'], several: ['At dinner. Somebody’s in the middle of a toast', 'Being inspected by an officer who’s in a temper', 'Moving a very heavy cabinet, and blaming each other'] } }),
};
