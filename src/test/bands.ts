/** For tests of a set of rules: whether its bands can fill any kind of place, for any party. Each set has a file of its own, as they take a while. */
import { describe, expect, it } from 'vitest';
import { HIGHEST_LEVEL, type Ruleset } from '../engine/rules';
import { encounter, measure } from '../engine/stock/encounters';
import { mulberry32 } from '../kit/rng';
import { PRESETS } from '../presets';
import { RULES_NAMES } from '../rules/names';

export function testBands(rules: Ruleset) {
  describe(`an encounter in ${RULES_NAMES[rules.id]}`, () => {
    it.each(PRESETS.map(({ id }) => id))('can be found in a %s for any party, as hard as it’s wanted', (place) => {
      const wrong: string[] = [];
      for (let level = 1; level <= HIGHEST_LEVEL; level++) {
        for (const size of [1, 4, 8]) {
          for (const hard of ['low', 'moderate', 'high'] as const) {
            const [seen, party] = [new Set<string>(), { size, level }];
            let [off, crowds] = [0, 0];
            for (let seed = 0; seed < 40; seed++) {
              const made = encounter({ hard, place, has: () => false, living: new Map(), bands: new Map() }, party, rules, mulberry32(seed));
              if (!made) return expect.fail(`nothing for ${size} of level ${level}, ${hard}`);
              seen.add(made.band.who[0]);
              if (measure(made.creatures, party, rules)?.hard !== hard) off++;
              if (made.count > Math.max(6, size + 2)) crowds++;
              if (made.creatures.some(({ name }) => !rules.monster(name))) wrong.push('no such creature');
            }
            // There's little in either document that's strong enough for eight of the highest levels.
            if (seen.size < (size * level > 100 ? 2 : 4) || off > 0 || crowds > 10) wrong.push(`${size} of level ${level}, ${hard}: ${seen.size} bands, ${off} not as hard as wanted, ${crowds} crowds`);
          }
        }
      }
      expect(wrong).toEqual([]);
    });
  });
}
