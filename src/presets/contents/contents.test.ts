import { describe, expect, it } from 'vitest';
import { isIconName } from '../../kit/iconNames';
import { mulberry32 } from '../../kit/rng';
import { longest } from '../../engine/pins';
import { rules as dnd } from '../../rules/dnd-2014';
import { rulesFor } from '../../rules/other';
import { EVERY_ICON } from '../../test/everyIcon';
import { PRESETS } from '..';
import { CONTENTS } from '.';

describe.each(PRESETS.map((preset) => [preset.id, preset] as const))('what a %s is filled with', (id, preset) => {
  const contents = CONTENTS[id];
  const { traps, challenges, features, characters, inscriptions, caches, finds, valuables, coins, doing } = contents;
  const ideas = [traps, challenges, features, characters, inscriptions, caches];

  it('has enough of everything, and nothing twice', () => {
    for (const [i, each] of ideas.entries()) {
      expect(each.length, `list ${i}`).toBeGreaterThanOrEqual(5);
      expect(new Set(each.map(({ title }) => title)).size, `list ${i}`).toBe(each.length);
    }
    for (const each of [finds, coins, valuables.map(([name]) => name)]) expect(new Set(each).size).toBe(each.length);
  });

  it('has pictures that there are, and words that fit', () => {
    for (const { title, icon } of ideas.flat()) {
      expect(icon === undefined || (isIconName(icon) && EVERY_ICON.has(icon)), `${title}: ${icon}`).toBe(true);
      expect(title.length).toBeLessThanOrEqual(longest('title'));
    }
    for (const { title, ways } of challenges) expect(ways.length, title).toBeGreaterThanOrEqual(2);
    for (const { how } of challenges.flatMap(({ ways }) => ways)) expect(how.length).toBeLessThanOrEqual(270);
    for (const [name, least, most] of valuables) expect(name.length <= longest('name') && least >= 1 && most > least, name).toBe(true);
  });

  it.each([dnd, rulesFor('')])('asks only for tests that $id’s rules have', (rules) => {
    const party = { size: 4, level: 5 };
    const braces = [...JSON.stringify(ideas).matchAll(/\{([^{}":]+)\}/g)].map(([, word]) => word);
    expect(braces.length).toBeGreaterThan(20);
    expect([...new Set(braces)].filter((word) => rules.word(word, 'mild', party, mulberry32(1)) === null)).toEqual([]);
    const by = challenges.flatMap(({ ways }) => ways.flatMap(({ by }) => by ?? []));
    expect(by.filter((name) => rules.test(name, 'easy', party, mulberry32(1)) === null)).toEqual([]);
  });

  it('knows what every sort of creature would be doing', () => {
    for (const { mind } of dnd.monsters) expect(doing[mind].any.length, mind).toBeGreaterThanOrEqual(4);
    expect([doing.anyone.any, doing.anyone.one, doing.anyone.several].map((each) => each!.length >= 3)).toEqual([true, true, true]);
  });

  it('says nothing that only D&D would, once another game’s words are in it', () => {
    const rules = rulesFor('');
    const party = { size: 4, level: 5 };
    // Who the finds and people are is up to the game master, but a rule or a coin of D&D's would be out of place.
    const words = ideas.map((each) => each.map(({ icon: _, ...said }) => said));
    const all = JSON.stringify({ words, finds, valuables: valuables.map(([name]) => name), coins, doing }).replace(/\{([^{}":]+)\}/g, (_, word: string) => rules.word(word, 'deadly', party, mulberry32(1))!);
    expect(all.match(/\bDC\b|\b\d*d\d+\b|\b(gp|sp|cp|XP|CR|AC|HP)\b|saving throw|\bsave\b|hit points|goblin|\borc\b|kobold|\belf|elven|dwar(f|ves)|beholder|D&D|challenge rating|cantrip|long rest|short rest/gi)).toBeNull();
  });

  it('has something of its own for some of its rooms', () => {
    const names = JSON.stringify(preset).toLowerCase();
    const suited = new Set(ideas.flat().flatMap(({ title, rooms }) => (rooms?.split('|').some((word) => names.includes(word)) ? [title] : [])));
    expect(suited.size).toBeGreaterThanOrEqual(5);
  });
});
