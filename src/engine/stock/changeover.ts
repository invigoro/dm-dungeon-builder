/**
 * Changing a dungeon's rules. What's in it stays as it was written, so this finds what's still as some
 * other rules have it, to swap for what the new ones call it, or to replace where they've nothing like it.
 */
import type { Dungeon, Level, Rules } from '../dungeon';
import { howMany } from '../loot/dice';
import { insteadOf, rarityOf, worthOf } from '../loot/loot';
import type { LootTable } from '../loot/tables';
import { detailsOf, HARDNESS, longest, MOST_ROWS, type Creature, type Item, type Pin } from '../pins';
import type { MagicItem, Monster, Party, Ruleset } from '../rules';
import { mulberry32 } from '../../kit/rng';
import type { Contents } from './contents';
import { measure } from './encounters';
import type { Kind, OwnList } from './lists';
import { pick } from './pick';
import { asTyped, ownEncounter, usedName, type Roster } from './rosters';

/** The rules it's for from now on. Nothing in it changes, but it remembers that it had others. */
export const changeRules = (dungeon: Dungeon, rules: Rules): Dungeon =>
  rules === dungeon.rules ? dungeon : { ...dungeon, rules, was: dungeon.rules === 'other' ? dungeon.was : dungeon.rules };

/** Leaves whatever's still from other rules as it is, and says no more about it. */
export const settle = (dungeon: Dungeon): Dungeon => (dungeon.was === null ? dungeon : { ...dungeon, was: null });

/** What it takes to tell what's from where. */
export interface Changing {
  now: Ruleset;
  /** Every other set of rules with creatures and items in it. */
  others: readonly Ruleset[];
  /** The game master's own lists. What's on one of those is there on purpose, whatever rules know it. */
  rosters: readonly Roster[];
  tables: readonly LootTable[];
}

export interface Place {
  level: string;
  pin: number;
}

/** A creature or an item that's still as some other rules have it, wherever it is. */
export interface Stray {
  /** What tells it from the others. */
  key: string;
  what: 'creature' | 'item';
  name: string;
  /** What the new rules call it, or null if they've nothing like it. */
  next: string | null;
  /** How rare an item is now, if that's changed, or ''. */
  rated: string;
  /** The pins it's in. */
  places: readonly Place[];
}

/** The first answer that any of some rules have. */
function first<T>(others: readonly Ruleset[], ask: (rules: Ruleset) => T | null): T | null {
  for (const rules of others) {
    const answer = ask(rules);
    if (answer !== null) return answer;
  }
  return null;
}

/** One line of a pin that's as other rules have it, what it is there, and the same line as the new ones have it. */
interface Old<Row, Thing> {
  key: string;
  was: Thing;
  is: Thing | null;
  next: Row | null;
}

/** Whether there's more than one of some creatures. "Sahuagin" is one or many, so that's told from the number. */
const isSeveral = (was: Monster, { count, name }: Creature) => (was.plural === was.name ? (howMany(count) ?? 1) > 1 : name.trim().toLowerCase() === was.plural.toLowerCase());

/** A creature that goes by the same name in both is as dangerous in both, so there's nothing about it to change. */
function oldCreature(creature: Creature, { now, others }: Changing): Old<Creature, Monster> | null {
  const was = now.monster(creature.name) ? null : first(others, (old) => old.monster(creature.name));
  if (!was) return null;
  const called = now.instead(creature.name);
  const is = called === null ? null : now.monster(called);
  return { key: `creature ${was.name}`, was, is, next: is ? { ...creature, name: asTyped(isSeveral(was, creature) ? is.plural : is.name, creature.name) } : null };
}

/** An item may be rarer in one than in the other, and so worth more. */
function oldItem(item: Item, { now, others }: Changing): Old<Item, MagicItem> | null {
  const here = now.magicItem(item.name);
  for (const old of others) {
    const was = old.magicItem(item.name);
    if (!was) continue;
    const key = `item ${was.name}`;
    const called = here ? item.name : now.instead(item.name);
    const is = here ?? (called === null ? null : now.magicItem(called));
    if (called === null || !is) return { key, was, is: null, next: null };
    const worth = item.worth.trim() === worthOf(was, old) ? worthOf(is, now) : item.worth;
    if (here && worth === item.worth) return null;
    return { key, was, is, next: { ...item, name: here ? called : asTyped(called, item.name), worth } };
  }
  return null;
}

/** Some writing as its words and nothing else, with a space at each end, so that "orc" isn't found in "sorcerer". */
const wordsOf = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}+]+/gu, ' ').trim()} `;
/** Whether the game master's own lists have something, by any of its names. */
function listing(lists: readonly OwnList[]): (names: readonly string[]) => boolean {
  // The lists can be long, so they're searched as one, and once for each name.
  const all = lists.flatMap((list) => list.rows.map(({ name }) => wordsOf(name))).join('|');
  const known = new Map<string, boolean>();
  return (names) =>
    names.some((name) => {
      if (!known.has(name)) known.set(name, all.includes(wordsOf(name)));
      return known.get(name)!;
    });
}

/** Everything that's still as other rules have it, by name. */
export function strays({ levels }: Pick<Dungeon, 'levels'>, changing: Changing): Stray[] {
  const found = new Map<string, Stray & { places: Place[] }>();
  const [onRoster, onTable] = [listing(changing.rosters), listing(changing.tables)];
  const add = (old: Pick<Stray, 'key' | 'what' | 'name' | 'next' | 'rated'>, place: Place) => {
    const there = found.get(old.key);
    if (!there) found.set(old.key, { ...old, places: [place] });
    else if (!there.places.some(({ level, pin }) => level === place.level && pin === place.pin)) there.places.push(place);
  };
  for (const { id, pins } of levels) {
    for (const pin of pins) {
      const place = { level: id, pin: pin.id };
      if (pin.kind === 'encounter') {
        for (const creature of detailsOf(pin, 'encounter').creatures) {
          const old = oldCreature(creature, changing);
          if (!old || (!old.is && onRoster([old.was.name, old.was.plural]))) continue;
          const { key, was, is } = old;
          add({ key, what: 'creature', name: was.name, next: is?.name ?? null, rated: '' }, place);
        }
      } else if (pin.kind === 'loot') {
        for (const item of detailsOf(pin, 'loot').items) {
          const old = oldItem(item, changing);
          if (!old || (!old.is && onTable([old.was.name]))) continue;
          const { key, was, is } = old;
          add({ key, what: 'item', name: was.name, next: is?.name ?? null, rated: is && is.rarity !== was.rarity ? is.rarity : '' }, place);
        }
      }
    }
  }
  return [...found.values()].sort((one, other) => one.what.localeCompare(other.what) || one.name.localeCompare(other.name));
}

/** A dungeon with its pins changed. Those that aren't, and levels with none that are, are the same ones as before. */
function rewrite(dungeon: Dungeon, change: (pin: Pin, level: Level) => Pin): Dungeon {
  const levels = dungeon.levels.map((level) => {
    const pins = level.pins.map((pin) => change(pin, level));
    return pins.some((pin, i) => pin !== level.pins[i]) ? { ...level, pins } : level;
  });
  return levels.some((level, i) => level !== dungeon.levels[i]) ? { ...dungeon, levels } : dungeon;
}
/** Once there's nothing left from other rules, there's no more to say about them. */
const settled = (dungeon: Dungeon, changing: Changing) => (strays(dungeon, changing).length === 0 ? settle(dungeon) : dungeon);

const withCreatures = (pin: Pin, creatures: readonly Creature[]): Pin => ({ ...pin, more: { ...pin.more, encounter: { ...detailsOf(pin, 'encounter'), creatures } } });
const withItems = (pin: Pin, items: readonly Item[]): Pin => ({ ...pin, more: { ...pin.more, loot: { ...detailsOf(pin, 'loot'), items } } });

/** Some strays, by their keys, as the new rules have them, everywhere they are. It changes nothing else about a pin, so changing back is the same again. */
export function swap(dungeon: Dungeon, keys: ReadonlySet<string>, changing: Changing): Dungeon {
  function swapped<Row>(rows: readonly Row[], old: (row: Row) => Old<Row, unknown> | null): readonly Row[] | null {
    const next = rows.map((row) => {
      const found = old(row);
      return (found && keys.has(found.key) && found.next) || row;
    });
    return next.some((row, i) => row !== rows[i]) ? next : null;
  }
  const next = rewrite(dungeon, (pin) => {
    const creatures = pin.kind === 'encounter' && swapped(detailsOf(pin, 'encounter').creatures, (creature) => oldCreature(creature, changing));
    const items = pin.kind === 'loot' && swapped(detailsOf(pin, 'loot').items, (item) => oldItem(item, changing));
    return creatures ? withCreatures(pin, creatures) : items ? withItems(pin, items) : pin;
  });
  return next === dungeon ? dungeon : settled(next, changing);
}

/** What it takes to find something else to put in a place. */
export interface Replacing extends Changing {
  party: Party;
  /** Whether creatures and loot come only from the game master's own lists. */
  own: Dungeon['own'];
  /** Which preset a level's filled as, by its id. */
  place(level: Level): string;
  contents: Contents;
  kinds: readonly Kind[];
  seed: number;
}

/**
 * Something else in place of some strays that the new rules have nothing like: a creature that's as
 * dangerous, and of the same sort, or an item that's as rare; or else whatever the game master's lists have.
 */
export function replace(dungeon: Dungeon, keys: ReadonlySet<string>, replacing: Replacing): Dungeon {
  const { now, others, party, own, place, contents, kinds, seed } = replacing;
  const random = mulberry32(seed);
  const rosters = replacing.rosters.filter(({ mixed }) => mixed);
  const used = new Map<string, number>();
  const use = (name: string) => used.set(name, (used.get(name) ?? 0) + 1);

  /** The same creature takes another's place everywhere, and no other's. */
  const chosen = new Map<string, Monster | null>();
  function another(was: Monster, where: string): Monster | null {
    if (chosen.has(was.name)) return chosen.get(was.name)!;
    const suits = new Set(now.bands.filter(({ places }) => places.includes(where)).flatMap(({ who }) => who));
    const taken = new Set(chosen.values());
    const found = pick(now.monsters, random, (monster) => (monster.danger !== was.danger || taken.has(monster) ? 0 : (monster.mind === was.mind ? 1 : 0.001) * (suits.has(monster.name) ? 6 : 1)));
    chosen.set(was.name, found);
    return found;
  }

  function creatures(pin: Pin, level: Level): Pin {
    const details = detailsOf(pin, 'encounter');
    const going = new Map(details.creatures.flatMap((creature) => {
      const old = oldCreature(creature, replacing);
      return old && !old.is && keys.has(old.key) ? [[creature, old.was] as const] : [];
    }));
    const [leader] = going.keys();
    if (!leader) return pin;
    const pictured = (rules: Ruleset, who: Monster) => rules.bands.some((band) => band.icon === pin.icon && band.who.includes(who.name));
    /** A picture that was of what's gone goes too. */
    const icon = (instead: readonly Monster[]) =>
      [...going.values()].some((was) => others.some((old) => pictured(old, was))) && !instead.some((monster) => pictured(now, monster)) ? (now.bands.find(({ who }) => instead.some(({ name }) => who.includes(name)))?.icon ?? '') : pin.icon;

    if (own.creatures || now.bare) {
      // They make way for one encounter, about as hard as they were.
      const old = others.find((rules) => rules.monster(leader.name))!;
      const was = HARDNESS.find((each) => each === details.hard) ?? measure([...going.keys()], party, old)?.hard ?? 'moderate';
      const made = ownEncounter(rosters, { hard: was === 'beyond' ? 'high' : was, place: place(level), kinds, used }, party, now, random);
      if (!made) return pin;
      use(usedName(made.row));
      const next = details.creatures.flatMap((creature) => (creature === leader ? made.creatures : going.has(creature) ? [] : [creature])).slice(0, MOST_ROWS);
      const notes = pin.notes.includes(made.note) ? pin.notes : [pin.notes.trimEnd(), made.note].filter(Boolean).join('\n').slice(0, longest('notes'));
      return { ...pin, icon: icon([]), notes, more: { ...pin.more, encounter: { ...details, creatures: next, hard: made.hard || details.hard } } };
    }
    const instead: Monster[] = [];
    const next = details.creatures.map((creature) => {
      const was = going.get(creature);
      const found = was && another(was, place(level));
      if (!found) return creature;
      instead.push(found);
      return { ...creature, name: asTyped(isSeveral(was, creature) ? found.plural : found.name, creature.name) };
    });
    return instead.length === 0 ? pin : { ...withCreatures(pin, next), icon: icon(instead) };
  }

  function items(pin: Pin, level: Level): Pin {
    const { items } = detailsOf(pin, 'loot');
    const looting = { contents, rules: now, party, tables: replacing.tables, only: own.loot || now.bare, place: place(level), kinds, treasure: 50, used };
    let changed = false;
    const next = items.flatMap((item) => {
      const old = oldItem(item, replacing);
      if (!old || old.is || !keys.has(old.key)) return [item];
      // If it doesn't say how rare it is, it's as rare as it was.
      const found = insteadOf(rarityOf(item, now) ? item : { ...item, worth: old.was.rarity }, looting, random);
      if (found.length === 0 || found[0].name === item.name) return [item];
      changed = true;
      for (const { name } of found) use(name);
      return found.map((each) => ({ ...each, locked: item.locked }));
    });
    return changed ? withItems(pin, next.slice(0, MOST_ROWS)) : pin;
  }

  const next = rewrite(dungeon, (pin, level) => (pin.kind === 'encounter' ? creatures(pin, level) : pin.kind === 'loot' ? items(pin, level) : pin));
  return next === dungeon ? dungeon : settled(next, replacing);
}
