/**
 * Which page an address opens, from the URL's fragment, which never reaches a server:
 *
 * - nothing: the home page
 * - "#d=…": a dungeon kept in this browser, by its id
 *
 * The address never holds the dungeon itself, which would be far too long.
 */
export type Route = { page: 'home' } | { page: 'dungeon'; id: string } | { page: 'lost' };

const PREFIX = '#d=';

export function readRoute(hash: string): Route {
  if (hash === '' || hash === '#') return { page: 'home' };
  const id = hash.startsWith(PREFIX) ? hash.slice(PREFIX.length) : '';
  return /^[\w-]{1,64}$/.test(id) ? { page: 'dungeon', id } : { page: 'lost' };
}

/** The fragment that opens a dungeon. */
export const dungeonHash = (id: string) => `${PREFIX}${id}`;
