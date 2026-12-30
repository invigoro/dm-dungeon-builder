import { expect, it } from 'vitest';
import { fileName } from './files';

it('makes a file’s name from a title', () => {
  expect(fileName('The Drowned Mill!', 'dungeon')).toBe('the-drowned-mill');
  expect(fileName('  ../a:b  ', 'dungeon')).toBe('a-b');
  expect(fileName('***', 'dungeon')).toBe('dungeon');
  expect(fileName('', 'dungeon')).toBe('dungeon');
});
