/** For tests: what must be true of any level that's been generated. */
import { MOST_ROOMS, NONE, SOLID, type Level } from '../dungeon';
import { isWalkable, reachOf, stepsFrom } from '../paths';
import { gridOf } from '../topology/grid';
import { flood } from './work';

/** Everything wrong with a level, in words: nothing, if it's sound. */
export function wrongWith(level: Level): string[] {
  const grid = gridOf(level);
  const wrong: string[] = [];
  const { ground, edges, roomAt, rooms, wayIn } = level;
  if (wayIn < 0 || !isWalkable(ground[wayIn])) wrong.push('there’s no way in');
  for (const [room, reach] of reachOf(level) ?? []) if (reach === 'none') wrong.push(`room ${room} can’t be reached`);
  const steps = stepsFrom(level, wayIn);
  const cut = ground.filter((each, cell) => isWalkable(each) && steps[cell] < 0).length;
  if (cut > 0) wrong.push(`${cut} cells can’t be reached`);

  edges.forEach((edge, at) => {
    if (edge === NONE) return;
    const { cell, other } = grid.edgeAt(at);
    if (other < 0 || ground[cell] === SOLID || ground[other] === SOLID) wrong.push(`edge ${at} is beside something solid`);
  });
  const ids = new Set(rooms.map((room) => room.id));
  if (rooms.length === 0 || ids.size !== rooms.length || rooms.length > MOST_ROOMS) wrong.push(`there are ${rooms.length} rooms with ${ids.size} ids`);
  roomAt.forEach((room, cell) => {
    if (room !== 0 && (ground[cell] === SOLID || !ids.has(room))) wrong.push(`cell ${cell} is in room ${room}, and shouldn’t be`);
  });
  for (const { id, name } of rooms) {
    const first = roomAt.indexOf(id);
    if (first < 0) wrong.push(`room ${id} isn’t on the map`);
    else if (flood(grid, first, (cell) => roomAt[cell] === id).length !== roomAt.filter((room) => room === id).length) wrong.push(`room ${id} is in pieces`);
    if (name === '') wrong.push(`room ${id} has no name`);
  }
  return wrong;
}
