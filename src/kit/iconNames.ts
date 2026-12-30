/** The sets pictures come from, and how each picture's named. Apart from icons.ts, so that checking a name needs nothing of the page. */

/** A set of pictures, and how its license asks for it to be credited. */
export interface IconSet {
  /** What its names start with in links (`fa:key`): none for game-icons.net, as links made before there were others have. */
  prefix: string;
  name: string;
  url: string;
  license: string;
  licenseUrl: string;
  /** Whether each icon's own maker is named, as game-icons.net asks, rather than only the set. */
  byMaker: boolean;
}

export const ICON_SETS: readonly IconSet[] = [
  {
    prefix: '',
    name: 'game-icons.net',
    url: 'https://game-icons.net/',
    license: 'CC BY 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
    byMaker: true,
  },
  {
    prefix: 'fa',
    name: 'Font Awesome',
    url: 'https://fontawesome.com/',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    byMaker: false,
  },
];

const PREFIXES = ICON_SETS.flatMap((set) => (set.prefix ? [set.prefix] : []));

/** An icon's name, as links and files spell it: `stone-tower`, or `fa:key` from another set. Anything else is never fetched. */
export const ICON_NAME = new RegExp(`^(?:(?:${PREFIXES.join('|')}):)?[a-z0-9]+(-[a-z0-9]+)*$`);
export const isIconName = (value: unknown): value is string => typeof value === 'string' && value.length <= 60 && ICON_NAME.test(value);

/** The set an icon's from, by its name's prefix. */
export const setOf = (name: string): IconSet => {
  const prefix = name.includes(':') ? name.slice(0, name.indexOf(':')) : '';
  return ICON_SETS.find((set) => set.prefix === prefix) ?? ICON_SETS[0];
};
