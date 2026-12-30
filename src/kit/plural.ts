/** What one of something, and several of it, are called in English, near enough. */

/** Words that don't just take an s, by how they end. */
const ENDINGS: readonly (readonly [RegExp, string])[] = [
  [/(deer|elk|sheep|fish|folk|spawn|swine|bison|moose|infantry|cavalry|undead|series|species)$/i, '$1'],
  [/(wo)?man$/i, '$1men'],
  [/child$/i, 'children'],
  [/(^|\s)(field|dor|wood)?mouse$/i, '$1$2mice'],
  [/(^|\s)louse$/i, '$1lice'],
  [/goose$/i, 'geese'],
  [/foot$/i, 'feet'],
  [/tooth$/i, 'teeth'],
  [/(^|\s)ox$/i, '$1oxen'],
  [/(wol|el|shel|cal|hal|thie)f$/i, '$1ves'],
  [/(kni|wi|li)fe$/i, '$1ves'],
  [/(fung|homuncul|cact)us$/i, '$1i'],
  [/([^aeiou]|qu)y$/i, '$1ies'],
  [/(s|x|z|ch|sh)$/i, '$1es'],
  [/$/, 's'],
];

/** "Captain of the guard" as what there are several of, and the rest. */
const parted = (name: string): readonly [head: string | undefined, tail: string] => {
  const [, head, tail = ''] = name.match(/^(.+?)( (?:of|from|with|in|on|at|who|that|made)\b.*)$/i) ?? [];
  return [head, tail];
};

/** "wolf" as "wolves", and "captain of the guard" as "captains of the guard". */
export function plural(name: string): string {
  const [head, tail] = parted(name);
  if (head) return plural(head) + tail;
  const [ending, many] = ENDINGS.find(([ending]) => ending.test(name))!;
  return name.replace(ending, many);
}
/** What a word for several might be for one of. */
const ONES: readonly (readonly [RegExp, string])[] = [
  [/(zomb|gen|pix|faer|brown|magp)ies$/i, '$1ie'],
  [/ies$/i, 'y'],
  [/ves$/i, 'f'],
  [/ves$/i, 'fe'],
  [/men$/i, 'man'],
  [/children$/i, 'child'],
  [/mice$/i, 'mouse'],
  [/lice$/i, 'louse'],
  [/geese$/i, 'goose'],
  [/feet$/i, 'foot'],
  [/teeth$/i, 'tooth'],
  [/oxen$/i, 'ox'],
  [/i$/i, 'us'],
  [/(ss|[^aeo]us|x|z|ch|sh)es$/i, '$1'],
  [/s$/i, ''],
];

/** "wolves" as "wolf". A word that isn't for several stays as it is, and so does one that's the same for both. */
export function singular(name: string): string {
  const [head, tail] = parted(name);
  if (head) return singular(head) + tail;
  if (plural(name) === name) return name;
  return ONES.filter(([ending]) => ending.test(name)).map(([ending, one]) => name.replace(ending, one)).find((one) => plural(one) === name) ?? name;
}
