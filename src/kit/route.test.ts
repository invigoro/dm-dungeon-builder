import { describe, expect, it } from 'vitest';
import { dungeonHash, readRoute } from './route';

describe('routes', () => {
  it('open the home page, or a dungeon by its id', () => {
    expect(readRoute('')).toEqual({ page: 'home' });
    expect(readRoute('#')).toEqual({ page: 'home' });
    expect(readRoute(dungeonHash('a1-b2'))).toEqual({ page: 'dungeon', id: 'a1-b2' });
  });

  it('are lost for anything else', () => {
    for (const hash of ['#d=', '#d=a b', '#d=../x', '#x=a', '#maze', `#d=${'a'.repeat(65)}`]) expect(readRoute(hash)).toEqual({ page: 'lost' });
  });
});
