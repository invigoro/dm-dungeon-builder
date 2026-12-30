/** The dungeon check: what a game master would rather find out before the session than during it. */
import { isDoor, roomOf, SOLID, type Level } from './dungeon';
import { reachOf, stepsFrom } from './paths';
import { detailsOf, isBlank, KIND_NAMES, pinTitle, type Pin } from './pins';
import { roomPlaces } from './rooms';

export interface Finding {
  says: string;
  /** What to open to put it right, if it's one thing. */
  about?: { what: 'room' | 'pin'; id: number };
}

/** Everything about a level that looks like a mistake, the worst first. It may be meant, so nothing's changed. */
export function checkLevel(level: Level): Finding[] {
  if (level.ground.every((ground) => ground === SOLID) && level.pins.length === 0) return [];
  const found: Finding[] = [];
  const places = roomPlaces(level);
  const reach = reachOf(level);
  const steps = stepsFrom(level, level.wayIn);
  if (!reach) found.push({ says: 'This level has no way in, so there’s no telling what can be reached. Way in, among the tools, puts one there.' });

  level.rooms.forEach((room, i) => {
    const name = `${i + 1}. ${room.name.trim() || 'Unnamed room'}`;
    const about = { what: 'room', id: room.id } as const;
    if (!places.has(room.id)) found.push({ says: `${name} isn’t on the map.`, about });
    else if (reach?.get(room.id) === 'none') found.push({ says: `${name} can’t be reached.`, about });
  });

  const shutIn = new Map(keysShutIn(level).map(({ pin, own }) => [pin.id, own]));
  for (const pin of level.pins) {
    const say = (says: string) => found.push({ says, about: { what: 'pin', id: pin.id } });
    const [name, room] = [`“${pinTitle(pin).replace(/^“|”$/g, '')}”`, level.roomAt[pin.cell]];
    if (level.ground[pin.cell] === SOLID) say(`${name} is in solid rock.`);
    // A room that can't be reached has already said so for everything in it.
    else if (reach && steps[pin.cell] < 0 && reach.get(room) !== 'none') say(`${name} can’t be reached on foot.`);
    if (pin.opens.some((edge) => !isDoor(level.edges[edge]))) say(`${name} opens a door that isn’t there any more.`);
    if (shutIn.has(pin.id)) say(shutIn.get(pin.id) ? `${name} is behind the door it opens.` : `${name} is behind a door whose own key can’t be got to.`);

    if (isBlank(pin)) {
      const number = roomOf(level, room)?.number;
      say(`The ${KIND_NAMES[pin.kind].toLowerCase()} ${number ? `in room ${number}` : 'outside any room'} ${pin.kind === 'way' ? 'have' : 'has'} nothing written about ${pin.kind === 'way' ? 'them' : 'it'}.`);
    } else if (pin.kind === 'puzzle' && detailsOf(pin, 'puzzle').player === '') say(`${name} has no link for the players yet.`);
    else if (pin.kind === 'inscription' && detailsOf(pin, 'inscription').words.trim() === '') say(`${name} doesn’t say what’s written.`);
    else if (pin.kind === 'way' && detailsOf(pin, 'way').leadsTo.trim() === '') say(`${name} doesn’t say where it leads.`);
  }
  return found;
}

/**
 * The pins that open doors but can't be got to while those doors are shut. It goes through the level as
 * the players would: every door that has a key stays shut until one of its keys has been reached. `own`
 * says whether it's one of the pin's own doors that's in the way.
 */
function keysShutIn(level: Level): { pin: Pin; own: boolean }[] {
  const keys = level.pins.flatMap((pin) => {
    const doors = pin.opens.filter((edge) => isDoor(level.edges[edge]));
    return doors.length > 0 && level.ground[pin.cell] !== SOLID ? [{ pin, doors }] : [];
  });
  if (level.wayIn < 0 || keys.length === 0) return [];
  const all = stepsFrom(level, level.wayIn);
  const shut = new Set(keys.flatMap(({ doors }) => doors));
  let left = keys.filter(({ pin }) => all[pin.cell] >= 0);
  for (;;) {
    const steps = stepsFrom(level, level.wayIn, true, shut);
    const got = left.filter(({ pin }) => steps[pin.cell] >= 0);
    if (got.length === 0) break;
    for (const { doors } of got) for (const door of doors) shut.delete(door);
    left = left.filter((key) => !got.includes(key));
  }
  return left.map(({ pin, doors }) => ({ pin, own: stepsFrom(level, level.wayIn, true, new Set(doors))[pin.cell] < 0 }));
}
