import { describe, expect, it } from 'vitest';
import { newLevel, type Level } from './dungeon';
import { addRoom, paint, setEdges, setWayIn } from './edit';
import { reachOf, stepsFrom } from './paths';
import { gridOf } from './topology/grid';
import { GRID_KINDS } from './topology/topology';

describe.each(GRID_KINDS)('what can be reached, in %ss', (kind) => {
  const empty = newLevel(kind, 12, 5);
  const grid = gridOf(empty);
  const at = (column: number) => grid.cell(column, 2);
  const between = (column: number) => grid.edge(at(column), 0);
  const row = Array.from({ length: 9 }, (_, i) => at(i));
  // A passage with a room at each end of it.
  const passage = setWayIn(addRoom(addRoom(paint(empty, row, 'floor'), [at(0), at(1)]), [at(7), at(8)]), at(0));
  const far = (level: Level) => reachOf(level)!.get(2);

  it('is counted in steps, through doors but not walls or windows', () => {
    expect([...stepsFrom(passage, at(0))].filter((steps) => steps >= 0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    for (const edge of ['door', 'locked-door', 'barred-door', 'portcullis', 'archway'] as const) expect(far(setEdges(passage, [between(4)], edge))).toBe('open');
    for (const edge of ['wall', 'window'] as const) expect(far(setEdges(passage, [between(4)], edge))).toBe('none');
  });

  it('says when a secret door’s the only way', () => {
    const secret = setEdges(passage, [between(4)], 'secret-door');
    expect(far(secret)).toBe('secret');
    expect(reachOf(secret)!.get(1)).toBe('open');
    // Another way round makes no secret of it.
    const round = paint(secret, Array.from({ length: 9 }, (_, i) => grid.cell(i, 3)), 'floor');
    expect(far(round)).toBe('open');
  });

  it('goes as far as the edge of lava, deep water and chasms, but not across', () => {
    for (const ground of ['lava', 'deep-water', 'chasm'] as const) {
      expect(far(paint(passage, [at(4)], ground))).toBe('none');
      expect(far(paint(passage, [at(7), at(8)], ground))).toBe('open');
    }
    expect(far(paint(passage, [at(4)], 'water'))).toBe('open');
  });

  it('isn’t known without a way in', () => {
    expect(reachOf(setWayIn(passage, -1))).toBeNull();
  });
});
