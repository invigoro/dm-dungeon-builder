import { expect, it } from 'vitest';
import { plural, singular } from './plural';

it('says what several are called', () => {
  const pairs = {
    goblin: 'goblins', Wolf: 'Wolves', elf: 'elves', thief: 'thieves', harpy: 'harpies', monkey: 'monkeys', witch: 'witches', lynx: 'lynxes', 'dire wolf': 'dire wolves',
    huntsman: 'huntsmen', 'Swordswoman': 'Swordswomen', 'marsh folk': 'marsh folk', deer: 'deer', 'field mouse': 'field mice', dwarf: 'dwarfs', ox: 'oxen', fox: 'foxes',
    'captain of the guard': 'captains of the guard', 'swarm of flies': 'swarms of flies', 'thief who’s had enough': 'thieves who’s had enough', 'B-9 drone': 'B-9 drones', roof: 'roofs', giraffe: 'giraffes', '': 's',
  }; // prettier-ignore
  expect(Object.fromEntries(Object.keys(pairs).map((one) => [one, plural(one)]))).toEqual(pairs);
  // And back again.
  expect(Object.values(pairs).map(singular)).toEqual(Object.keys(pairs));
});

it('says what one of several is called', () => {
  const pairs = { smugglers: 'smuggler', horses: 'horse', slaves: 'slave', knives: 'knife', zombies: 'zombie', abbesses: 'abbess', octopuses: 'octopus', fungi: 'fungus', goblin: 'goblin', boss: 'boss', ogre: 'ogre' };
  expect(Object.fromEntries(Object.keys(pairs).map((many) => [many, singular(many)]))).toEqual(pairs);
});
