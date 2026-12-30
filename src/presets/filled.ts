/** For tests: a preset filled over many seeds, by every set of rules that has creatures in it. */
import { describe, expect, it } from 'vitest';
import { mulberry32, randomInt } from '../kit/rng';
import { checkDungeon } from '../engine/check';
import { newDungeon, newLevel, type Level } from '../engine/dungeon';
import { generate } from '../engine/generate/generate';
import type { Preset } from '../engine/generate/settings';
import { detailsOf, pinTitle, type Pin } from '../engine/pins';
import { readDungeon, writeDungeon } from '../engine/read';
import { measure } from '../engine/stock/encounters';
import { fill, isLoose, type Stocking } from '../engine/stock/stock';
import { GRID_KINDS, type GridKind } from '../engine/topology/topology';
import { rules } from '../rules/dnd-2014';
import { rules as rules2024 } from '../rules/dnd-2024';
import { CONTENTS } from './contents';

const PARTY = { size: 4, level: 3 };
const kinds = (level: Level, kind: Pin['kind']) => level.pins.filter((pin) => pin.kind === kind);

export function tryFilling(preset: Preset): void {
  const stocking = (seed: number, more: Partial<Stocking> = {}): Stocking => ({ preset: preset.id, contents: CONTENTS[preset.id], rules, party: PARTY, tables: [], settings: {}, seed, ...more });
  const made = (kind: GridKind, seed: number, size = 30) => generate(newLevel(kind, size, size), { preset, seed });

  describe(`a ${preset.id}, filled`, () => {
    it.each(GRID_KINDS)('is sound whatever the seed, in %ss', { timeout: 60_000 }, (kind) => {
      const wrong = new Set<string>();
      for (let seed = 0; seed < 90; seed++) {
        const random = mulberry32(seed);
        const by = seed < 60 ? rules : rules2024;
        const party = { size: 1 + randomInt(random, 10), level: 1 + randomInt(random, 20) };
        const settings = seed % 3 === 0 ? { encounters: randomInt(random, 101), danger: randomInt(random, 101), traps: randomInt(random, 101), treasure: randomInt(random, 101), others: randomInt(random, 101) } : {};
        const bare = made(kind, seed, 8 + (seed % 30));
        const level = fill(bare, stocking(seed, { rules: by, party, settings }));
        const say = (what: string) => wrong.add(`seed ${seed}: ${what}`);

        const before = new Set(checkDungeon({ levels: [bare] }).map(({ says }) => says));
        // An inscription to finish in Stele, and so on, is for the game master. Nothing made up should be a mistake.
        for (const { says } of checkDungeon({ levels: [level] })) if (!before.has(says)) say(says);
        if (new Set(level.pins.map(({ cell }) => cell)).size < level.pins.length || new Set(level.pins.map(({ id }) => id)).size < level.pins.length) say('two pins in one');
        if (level.pins.some(({ cell }) => cell === level.wayIn)) say('something on the way in');
        if (level.locked.some((locked, cell) => locked !== bare.locked[cell]) || level.ground !== bare.ground) say('it changed the map');
        for (const pin of level.pins) {
          if (!isLoose(pin)) say(`${pinTitle(pin)} isn’t loose`);
          if (/[{}]|undefined|null|NaN/.test(JSON.stringify([pin.title, pin.readAloud, pin.notes, Object.values(detailsOf(pin, pin.kind)).map(String)]))) say(`${pinTitle(pin)} has a gap in it`);
        }
        for (const pin of kinds(level, 'encounter')) if (measure(detailsOf(pin, 'encounter').creatures, party, by)?.hard === 'beyond') say(`${pinTitle(pin)} is beyond them`);
        // It's all there when it's opened again, so nothing's too long or malformed.
        const saved = JSON.parse(JSON.stringify(writeDungeon({ ...newDungeon(), levels: [level] })));
        expect(readDungeon(saved)!.levels[0].pins).toEqual(level.pins);
      }
      expect([...wrong].slice(0, 10)).toEqual([]);
    });

    it('comes out the same from the same seed, and otherwise from another', () => {
      const bare = made('square', 1);
      expect(fill(bare, stocking(5))).toEqual(fill(bare, stocking(5)));
      expect(fill(bare, stocking(5)).pins).not.toEqual(fill(bare, stocking(6)).pins);
    });

    it('has enough in it for an evening, and its best at the end', () => {
      let [encounters, best, repeats, all] = [0, 0, 0, 0];
      for (let seed = 0; seed < 40; seed++) {
        const level = fill(made('square', seed), stocking(seed));
        encounters += kinds(level, 'encounter').length / level.rooms.length;
        const hard = kinds(level, 'encounter').map((pin) => measure(detailsOf(pin, 'encounter').creatures, PARTY, rules)!.hard);
        if (hard.includes('high') && kinds(level, 'loot').length > 0) best++;
        const titles = level.pins.filter(({ kind }) => kind !== 'encounter' && kind !== 'loot').map(({ title }) => title);
        repeats += titles.length - new Set(titles).size;
        all += titles.length;
      }
      expect(encounters / 40).toBeGreaterThan(0.3);
      expect(encounters / 40).toBeLessThan(0.6);
      expect(best).toBe(40);
      expect(repeats / all).toBeLessThan(0.05);
    });
  });
}
