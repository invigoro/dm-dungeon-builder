import { describe, expect, it } from 'vitest';
import { EDGES, GROUNDS, newLevel, type Edge } from '../../engine/dungeon';
import { paint, setEdges } from '../../engine/edit';
import { gridOf } from '../../engine/topology/grid';
import { cellsPath, edgePaths, groundPaths, openPath } from './drawing';

const empty = newLevel('square', 8, 8);
const cells = [0, 1, 2].map((column) => gridOf(empty).cell(column, 0));

describe('drawing', () => {
  it('draws nothing for solid rock', () => {
    expect(openPath(empty)).toBe('');
    expect(groundPaths(empty)).toEqual([]);
    expect(cellsPath(empty, [])).toBe('');
    expect(edgePaths(empty)).toEqual({ walls: '', leaves: '', marks: '', dots: '' });
  });

  it('draws each kind of ground but floor over the outline of what’s open', () => {
    const level = paint(paint(empty, cells, 'floor'), [cells[0]], 'water');
    expect(groundPaths(level).map(({ ground }) => ground)).toEqual(['water']);
    expect(groundPaths(level)[0].path).toBe(cellsPath(level, [cells[0]]));
    expect(openPath(level)).toBe(cellsPath(level, cells));
    const every = GROUNDS.slice(1).reduce((level, ground, i) => paint(level, [i], ground), empty);
    expect(groundPaths(every)).toHaveLength(GROUNDS.length - 2);
  });

  it('draws every kind of thing on an edge differently', () => {
    const grid = gridOf(empty);
    const side = [0, 1, 2, 3].find((side) => grid.across(cells[0], side) === cells[1])!;
    const drawn = (edge: Edge) => JSON.stringify(edgePaths(setEdges(paint(empty, cells, 'floor'), [grid.edge(cells[0], side)], edge)));
    expect(new Set(EDGES.map(drawn)).size).toBe(EDGES.length);
    expect(EDGES.map(drawn).join()).not.toContain('NaN');
  });
});
