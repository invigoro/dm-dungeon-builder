import type { Contents } from '../../engine/stock/contents';
import { BUILT_CACHES, BUILT_CHALLENGES, BUILT_SIGHTS, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, DOING, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES } from './common';

export const labyrinth: Contents = {
  settings: { traps: 65 },
  traps: [
    ...BUILT_TRAPS.filter(({ title }) => title !== 'Poisoned lock'),
    { title: 'Walls that close', icon: 'crush', passage: 'too', noticed: 'The dust along the foot of both walls has been pushed into a ridge ({Investigation}).', setOff: 'Reaching the middle.', does: 'The walls come in. Everyone has two rounds to get out, and after that takes {damage} bludgeoning damage each round. They open again in an hour.', disarmed: 'Jam them with something that won’t break ({Athletics} to hold them a round longer).' },
    { title: 'Turning passage', icon: 'maze-cornea', passage: 'only', noticed: 'There’s a curved line cut in the floor, as fine as a hair ({Perception}).', setOff: 'Standing past the line, all together.', does: 'The floor turns, too slowly to feel. When they walk on, it’s back the way they came, or into somewhere new ({Survival} to notice).', disarmed: 'Leave someone behind the line.' },
    { title: 'Breath of the bull', icon: 'bull-horns', passage: 'too', noticed: 'The bronze bull’s head on the wall has soot in its nostrils ({Perception}).', setOff: 'Turning one’s back on it.', does: 'It breathes out fire in a line along the passage: {damage} fire damage, or half on a {Dexterity save}.', disarmed: 'Stop its nostrils with wet cloth, or walk past it backwards.' },
    { title: 'The easy way', icon: 'direction-signs', noticed: 'This way’s lit, swept, and slightly downhill. None of the others are ({Insight}).', setOff: 'Going to the end of it.', does: 'A slab drops behind them, and spears come up through the floor: {attack} against everyone, {damage} piercing damage.', disarmed: 'Take the other way.' },
  ],
  challenges: [
    ...CHALLENGES,
    ...BUILT_CHALLENGES.filter(({ title }) => !/guard|oil/.test(title)),
    { title: 'Two doors, two faces', icon: 'drama-masks', stands: 'A carved face over each door. One says, “He lies.” The other says, “She’s right.”', ways: [{ how: 'Reason it out: they can’t both be honest, and they can’t both be lying', by: 'Intelligence' }, { how: 'Look at which threshold is more worn', by: 'Investigation', is: 'easy' }, { how: 'Watch the faces while someone says something untrue', by: 'Insight' }] },
    { title: 'The passage that repeats', icon: 'maze', stands: 'The same crack in the same wall, the same dropped coin. This is the third time.', ways: [{ how: 'Walk it backwards', by: 'Wisdom' }, { how: 'Leave thread, and see where it’s been cut', by: 'Survival' }, { how: 'Find the seam where it joins on to itself', by: 'Arcana' }] },
    { title: 'Walls to climb', icon: 'brick-wall', stands: 'The walls here don’t reach the roof. From the top, one could see the whole of it. Something else has thought of that, by the scratches.', ways: [{ how: 'Climb up, and look', by: 'Athletics' }, { how: 'Go along the tops, quietly', by: 'Acrobatics', is: 'hard' }, { how: 'Hold up a mirror on a pole', by: 'Investigation', is: 'easy' }] },
  ],
  features: [
    ...ROOM_SIGHTS,
    ...BUILT_SIGHTS.filter(({ title }) => !/height marks|floorboard/.test(title)),
    { title: 'A thread, going both ways', icon: 'yarn', readAloud: 'A red thread’s tied to a ring in the wall. It runs off in both directions, pulled tight.', notes: 'One end leads to the way in. The other’s in somebody’s hand. They aren’t moving.' },
    { title: 'Hoofprints in plaster', icon: 'hoof', readAloud: 'The floor was mended here, and something walked across it while it was wet. It went on two feet.' },
    { title: 'Seven pairs of sandals', icon: 'sandal', readAloud: 'Seven pairs of sandals stand in a row by the wall, very neatly. They’re all quite small.', notes: 'They’re from a time when somebody sent children in here, as payment.' },
    { title: 'A model of the maze', icon: 'maze', rooms: 'builder|map|heart|study', weight: 2, readAloud: 'On a table is the whole labyrinth, carved from one piece of olive wood. There’s a tiny bull in it, and it isn’t where it was a moment ago.', notes: 'It’s true: the bull shows where the beast is. Picking it up makes a noise somewhere, and it isn’t a pleased one.' },
    { title: 'Mirrors at the corner', icon: 'mirror-mirror', readAloud: 'Polished bronze at every corner shows four passages, and the party coming down three of them.' },
    { title: 'Garlands, fresh', icon: 'vine-flower', readAloud: 'Flowers hang along the wall, freshly cut, though there’s no daylight for half a mile.', notes: 'Someone still loves whatever lives here.' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/deserter|Mother Tallow/.test(title)),
    { title: 'Ilex, with a ball of thread', icon: 'yarn', readAloud: 'A young woman winds red thread onto a card as she walks. She looks more annoyed than frightened. “Is this one yours?”', notes: 'She’s come for her brother, and he isn’t what he was. She doesn’t want him killed.' },
    { title: 'The builder’s apprentice', icon: 'compass', readAloud: 'A very old man is measuring a wall with a knotted string. “No,” he says. “No, no. It was never here.”', notes: 'He helped to build it, sixty years ago. The walls have moved since, and it hurts his pride. He knows what the builder was afraid of.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS,
    { title: 'At the turn', icon: 'direction-signs', words: 'Left was right when I was young.', notes: 'It’s a clue: the walls have changed since it was written.' },
    { title: 'Beneath a carved bull', icon: 'bull-horns', words: 'He was a boy. We gave him a house with no doors, and called him a monster when he could not leave.' },
    { title: 'A row of arrows, each crossed out', icon: 'arrow-cluster', words: 'This way. No, this way. I am sorry. This way.' },
  ],
  caches: [
    ...BUILT_CACHES.filter(({ title }) => title !== 'A purse on a hook'),
    { title: 'Offerings', icon: 'bowl-of-rice', rooms: 'offering|tribute|shrine|idol|heart|lair', weight: 2, kept: 'Laid out on a low stone, in the order they were given. There’s a space for the next.' },
    { title: 'At a dead end', icon: 'maze', kept: 'Where nobody would go on purpose. Those who hid it scratched a small star at the last turn ({Investigation}).' },
  ],
  finds: [...FINDS, 'A ball of red thread, nearly used up', 'A broken horn', 'A clay tablet, with half of a map', 'A jar of olives', 'A bronze mask with one eye', 'A bundle of chalk', 'A sandal strap', 'A compass that points inwards', 'A child’s clay bull'],
  valuables: [...VALUABLES, ['A gold bee', 20, 250], ['A painted jar, whole', 30, 500], ['A bull’s head cup, in silver', 120, 2000], ['A double axe in gold leaf', 150, 2500]],
  coins: [...COINS, 'Coins, each with a hole in it'],
  doing: DOING,
};
