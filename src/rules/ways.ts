/**
 * What some creatures would be doing that others wouldn't, by their names, for any set of rules that has
 * them. The rest do what the presets say their kind does. Written for this site.
 */
import type { Doing } from '../engine/rules';

const WAYS: readonly (readonly [who: string, doing: Doing])[] = [
  ['vampire, vampire spawn', { any: ['Receiving, with everyone in their best', 'At table, with nothing on the plates', 'Being read to', 'Choosing a guest for later', 'Sitting for a portrait that will never be finished'] }],
  ['lich, mummy lord, mage, archmage', { any: ['Reading, and not to be interrupted', 'In the middle of something that can’t be left', 'Dictating to a scribe who’s been dead for years', 'Arranging small bones into a word', 'Looking for one book, and throwing down the rest'] }],
  ['green hag, sea hag, night hag', { any: ['Stirring something, and tasting it', 'Waiting for the party by name', 'Haggling with someone who’s about to make a mistake', 'Sewing, with hair for thread', 'Laying out cards. The last one’s face down'], several: ['Sharing one good chair, by turns', 'Finishing each other’s sentences, and somebody else’s supper'] }],
  ['medusa, basilisk', { any: ['Among statues. They’re all of people, and all looking at the door', 'Asleep in the sun, or where the sun would be'], one: ['Behind a curtain, asking whoever’s there to come round it'] }],
  ['mimic', {
    any: [],
    one: ['Posing as a chest, and a little too clean', 'Posing as a door that isn’t on anyone’s map', 'Posing as a chair by a cold hearth. Whoever last sat in it is still stuck to it', 'Posing as a bookcase with one very tempting book'],
    several: ['Posing as a whole set of furniture', 'Posing as a heap of treasure, a piece each'],
  }],
  ['rust monster', { any: ['Eating the hinges off a door', 'After the party’s metal, not the party', 'Gnawing at a rusted suit of armour, with its owner still in it'] }],
  ['gynosphinx, androsphinx, sphinx of lore, sphinx of valor, sphinx of wonder, guardian naga', { any: ['Waiting for someone who can hold a conversation', 'Guarding a way through, and willing to be answered instead of fought', 'Asking a riddle of the last people who came, who are bones by now'] }],
  ['gargoyle', { any: ['Crouched among the carvings, and as still', 'Perched above the door that the party comes in by'], one: ['Pretending to be one of a set. The set should have one fewer'], several: ['Pretending to be statues. Two of them have swapped places since the party came in'] }],
  ['unicorn, pegasus, centaur, centaur trooper, dryad, treant', { any: ['Standing over something hurt, and in no mood for swords', 'Putting out a fire that somebody left', 'Listening to something that nobody else can hear', 'Waiting to ask what the party wants here, and only once', 'Following tracks. They’re of something the party has met, or will'] }],
  ['satyr, sprite, blink dog', { any: ['Playing a trick on somebody who hasn’t noticed yet', 'Chasing something that isn’t there, and enjoying it', 'Watching from the leaves, and laughing', 'Moving a signpost'] }],
]; // prettier-ignore

const BY_NAME: ReadonlyMap<string, Doing> = new Map(WAYS.flatMap(([who, doing]) => who.split(', ').map((name) => [name, doing] as const)));
export const waysOf = (name: string): Doing | undefined => BY_NAME.get(name);
/** Everyone who has ways of their own, to check that there are such creatures. */
export const WAYWARD: readonly string[] = [...BY_NAME.keys()];
