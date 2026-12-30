/** What several of something are called, in English, near enough. */

/** Words that don't just take an s, by how they end. */
const ENDINGS: readonly (readonly [RegExp, string])[] = [
  // "Captain of the guard": it's the captain that there are several of.
  [/^(.+?)( (?:of|from|with|in|on|at|who|that|made)\b.*)$/i, '$1$2'],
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

/** "wolf" as "wolves", and "captain of the guard" as "captains of the guard". */
export function plural(name: string): string {
  const [first, ...rest] = ENDINGS;
  const [, head, tail] = name.match(first[0]) ?? [];
  if (head) return plural(head) + tail;
  const [ending, many] = rest.find(([ending]) => ending.test(name))!;
  return name.replace(ending, many);
}
