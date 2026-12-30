/** The dungeon check: what a game master would rather find out before the session than during it. */
import { isDoor, roomOf, SOLID, type Dungeon, type Level } from './dungeon';
import { explore, type Explored } from './explore';
import { reachOf } from './paths';
import { detailsOf, isBlank, joinOf, KIND_NAMES, pinTitle, type Pin } from './pins';
import { roomPlaces } from './rooms';
import { leadsFrom } from './ways';

export interface Finding {
  /** The level it's on, by its id. */
  level: string;
  says: string;
  /** What to open to put it right, if it's one thing. */
  about?: { what: 'room' | 'pin'; id: number };
}

/** Everything about a dungeon that looks like a mistake, level by level, the worst first. It may be meant, so nothing's changed. */
export function checkDungeon(dungeon: Pick<Dungeon, 'levels'>): Finding[] {
  const explored = explore(dungeon);
  const shutIn = new Map(keysShutIn(dungeon, explored).map(({ pin, own }) => [pin, own]));
  return dungeon.levels.flatMap((level) => checkLevel(dungeon, level, explored, shutIn));
}

function checkLevel(dungeon: Pick<Dungeon, 'levels'>, level: Level, explored: Explored, shutIn: ReadonlyMap<Pin, boolean>): Finding[] {
  if (level.ground.every((ground) => ground === SOLID) && level.pins.length === 0) return [];
  const found: Finding[] = [];
  const places = roomPlaces(level);
  const { from, steps } = explored.get(level.id)!;
  const reach = reachOf(level, from);
  const leads = leadsFrom(dungeon, level);
  const alone = dungeon.levels.length > 1 && leads.size === 0;
  if (reach) {
    if (alone) found.push({ level: level.id, says: 'No stairs join this level to the others.' });
  } else if (alone) found.push({ level: level.id, says: 'No stairs join this level to the others, and it has no way in of its own, so there’s no telling what can be reached.' });
  // Until there's a way into the dungeon somewhere, that's all there is to say.
  else if ([...explored.values()].every(({ from }) => from.length === 0)) found.push({ level: level.id, says: 'This level has no way in, so there’s no telling what can be reached. Way in, among the tools, puts one there.' });
  else found.push({ level: level.id, says: 'Nothing on this level can be reached, as none of the stairs to it can be.' });

  level.rooms.forEach((room, i) => {
    const name = `${i + 1}. ${room.name.trim() || 'Unnamed room'}`;
    const about = { what: 'room', id: room.id } as const;
    if (!places.has(room.id)) found.push({ level: level.id, says: `${name} isn’t on the map.`, about });
    else if (reach?.get(room.id) === 'none') found.push({ level: level.id, says: `${name} can’t be reached.`, about });
  });

  for (const pin of level.pins) {
    const say = (says: string) => found.push({ level: level.id, says, about: { what: 'pin', id: pin.id } });
    const [name, room] = [`“${pinTitle(pin, leads).replace(/^“|”$/g, '')}”`, level.roomAt[pin.cell]];
    if (level.ground[pin.cell] === SOLID) say(`${name} is in solid rock.`);
    // A room that can't be reached has already said so for everything in it.
    else if (reach && steps[pin.cell] < 0 && reach.get(room) !== 'none') say(`${name} can’t be reached on foot.`);
    if (pin.opens.some((edge) => !isDoor(level.edges[edge]))) say(`${name} opens a door that isn’t there any more.`);
    if (shutIn.has(pin)) say(shutIn.get(pin) ? `${name} is behind the door it opens.` : `${name} is behind a door whose own key can’t be got to.`);

    if (isBlank(pin)) {
      const number = roomOf(level, room)?.number;
      say(`The ${KIND_NAMES[pin.kind].toLowerCase()} ${number ? `in room ${number}` : 'outside any room'} ${pin.kind === 'way' ? 'have' : 'has'} nothing written about ${pin.kind === 'way' ? 'them' : 'it'}.`);
    } else if (joinOf(pin) !== '' && !leads.has(pin.id)) say(`${name} leads nowhere, as its other end has gone.`);
    else if (pin.kind === 'puzzle' && detailsOf(pin, 'puzzle').player === '') say(`${name} has no link for the players yet.`);
    else if (pin.kind === 'inscription' && detailsOf(pin, 'inscription').words.trim() === '') say(`${name} doesn’t say what’s written.`);
    else if (pin.kind === 'way' && !leads.has(pin.id) && detailsOf(pin, 'way').leadsTo.trim() === '') say(`${name} doesn’t say where it leads.`);
  }
  return found;
}

/**
 * The pins that open doors but can't be got to while those doors are shut. It goes through the dungeon as
 * the players would: every door that has a key stays shut until one of its keys has been reached. `own`
 * says whether it's one of the pin's own doors that's in the way.
 */
function keysShutIn(dungeon: Pick<Dungeon, 'levels'>, explored: Explored): { pin: Pin; own: boolean }[] {
  const keys = dungeon.levels.flatMap((level) =>
    level.pins.flatMap((pin) => {
      const doors = pin.opens.filter((edge) => isDoor(level.edges[edge]));
      return doors.length > 0 && level.ground[pin.cell] !== SOLID ? [{ level: level.id, pin, doors }] : [];
    }),
  );
  if (keys.length === 0) return [];
  const isReached = (explored: Explored, { level, pin }: (typeof keys)[number]) => explored.get(level)!.steps[pin.cell] >= 0;
  const shut = new Map<string, Set<number>>(dungeon.levels.map(({ id }) => [id, new Set(keys.flatMap(({ level, doors }) => (level === id ? doors : [])))]));
  let left = keys.filter((key) => isReached(explored, key));
  for (;;) {
    const now = explore(dungeon, shut);
    const got = left.filter((key) => isReached(now, key));
    if (got.length === 0) break;
    for (const { level, doors } of got) for (const door of doors) shut.get(level)!.delete(door);
    left = left.filter((key) => !got.includes(key));
  }
  return left.map((key) => ({ pin: key.pin, own: !isReached(explore(dungeon, new Map([[key.level, new Set(key.doors)]])), key) }));
}
