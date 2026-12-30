/**
 * What goes by another name in D&D's other edition, so that a dungeon can go from one to the other. What
 * isn't here either has the same name in both, or is only in one.
 */
import { byName, plural } from './dnd';

const CREATURES: readonly (readonly [in2014: string, in2024: string])[] = [
  ['acolyte', 'priest acolyte'], ['androsphinx', 'sphinx of valor'], ['azer', 'azer sentinel'], ['bugbear', 'bugbear warrior'],
  ['centaur', 'centaur trooper'], ['cult fanatic', 'cultist fanatic'], ['flying sword', 'animated flying sword'],
  ['giant poisonous snake', 'giant venomous snake'], ['giant sea horse', 'giant seahorse'], ['gnoll', 'gnoll warrior'],
  ['goblin', 'goblin warrior'], ['gynosphinx', 'sphinx of lore'], ['half-red dragon veteran', 'half-dragon'],
  ['hobgoblin', 'hobgoblin warrior'], ['kobold', 'kobold warrior'], ['merfolk', 'merfolk skirmisher'], ['minotaur', 'minotaur of Baphomet'],
  ['poisonous snake', 'venomous snake'], ['quipper', 'piranha'], ['rug of smothering', 'animated rug of smothering'],
  ['sahuagin', 'sahuagin warrior'], ['sea horse', 'seahorse'], ['shrieker', 'shrieker fungus'],
  ['swarm of poisonous snakes', 'swarm of venomous snakes'], ['swarm of quippers', 'swarm of piranhas'], ['thug', 'tough'],
  ['tribal warrior', 'warrior infantry'], ['veteran', 'warrior veteran'],
]; // prettier-ignore

const GIANTS = ['hill', 'frost', 'stone', 'fire', 'cloud', 'storm'];
const ITEMS: readonly (readonly [in2014: string, in2024: string])[] = [
  ...['potion', 'belt'].flatMap((what) => GIANTS.map((giant) => [`${what} of ${giant} giant strength`, `${what} of giant strength (${giant})`] as const)),
  ...['greater', 'superior', 'supreme'].map((how) => [`potion of ${how} healing`, `potion of healing (${how})`] as const),
  ...['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'].map((nth, i) => [`spell scroll (${nth} level)`, `spell scroll (level ${i + 1})`] as const),
  ['deck of many things', 'mysterious deck'],
  ['iron bands of binding', 'iron bands'],
];

const ALL = [...CREATURES, ...CREATURES.map((names) => names.map(plural) as [string, string]), ...ITEMS];
const [by2014, by2024] = [0, 1].map((edition) => byName(ALL, (names) => [names[edition]]));
/** What an edition calls something that goes by another name in the other, one or several of it, or null. */
export const in2014 = (name: string): string | null => by2024(name)?.[0] ?? null;
export const in2024 = (name: string): string | null => by2014(name)?.[1] ?? null;
/** Every pair, to check that each edition has its half. */
export const RENAMED = { creatures: CREATURES, items: ITEMS };
