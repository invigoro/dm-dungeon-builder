import { describe, expect, it } from 'vitest';
import { readCells, readTableOf } from './csv';

describe('cells', () => {
  it('are parted by a mark, unless they’re in quotes', () => {
    expect(readCells('Wolf,2,"dark, damp"\r\n"The ""Baron""",1,\n\n,,\n', ',')).toEqual([['Wolf', '2', 'dark, damp'], ['The "Baron"', '1', '']]);
    expect(readCells('a\tb "c"\n"two\nlines"\td', '\t')).toEqual([['a', 'b "c"'], ['two\nlines', 'd']]);
    expect(readCells('', ',')).toEqual([]);
    // One that's never closed takes the rest, rather than going round for ever.
    expect(readCells('"open,1\n2', ',')).toEqual([['open,1\n2']]);
  });
});

describe('a table with headings', () => {
  const headings = { name: ['name', 'creature'], cr: ['cr', 'danger'], note: ['note', 'page'] } as const;
  it('is read by what they say, whatever parts them and in any order', () => {
    const rows = [{ name: 'Marsh wolf', cr: '1/4', note: 'p. 43' }, { name: 'Ogre', cr: '2' }];
    for (const between of [',', ';', '\t']) {
      const text = [['CR', 'Creature', 'Colour', 'Page'], ['1/4', 'Marsh wolf', 'grey', 'p. 43'], ['2', 'Ogre', '', '']].map((row) => row.join(between)).join('\n');
      expect(readTableOf(`\uFEFF${text}`, headings, 'name')).toEqual(rows);
    }
    expect(readTableOf('Name,Note,Page\nOgre,big,12', headings, 'name')).toEqual([{ name: 'Ogre', note: 'big; 12' }]);
  });
  it('isn’t one without the heading that’s needed', () => {
    expect(readTableOf('CR,Page\n1,2', headings, 'name')).toBeNull();
    expect(readTableOf('Ogre, 2\nWolf, 1', headings, 'name')).toBeNull();
    expect(readTableOf('', headings, 'name')).toBeNull();
  });
});
