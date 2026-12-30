/**
 * Things kept in this browser as they're made, in IndexedDB, which holds far more than
 * localStorage's five megabytes. Each entry holds its data untouched: whoever opens it reads and
 * checks it.
 *
 * Every function here throws when the browser won't store anything (in some private windows, say),
 * so that the page can say so. Losing weeks of work quietly would be much worse.
 */

export interface Entry {
  id: string;
  title: string;
  /** When it was last changed, in milliseconds since 1970. */
  saved: number;
  data: unknown;
}

/** Whether something is an entry, from a file or from storage. */
export function isEntry(value: unknown): value is Entry {
  const entry = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return (
    typeof entry.id === 'string' &&
    /^[\w-]{1,64}$/.test(entry.id) &&
    typeof entry.title === 'string' &&
    typeof entry.saved === 'number' &&
    Number.isFinite(entry.saved) &&
    entry.data !== undefined
  );
}

/** Somewhere to keep one sort of thing. */
export interface Shelf {
  /** Every entry, newest first. */
  entries(): Promise<Entry[]>;
  entry(id: string): Promise<Entry | null>;
  /**
   * Keeps an entry. `last` is when it was saved as far as this page knows: if it's been saved since,
   * by another tab, nothing is written and this gives false, rather than one tab undoing the other's
   * work.
   */
  keep(entry: Entry, last: number | null): Promise<boolean>;
  forget(id: string): Promise<void>;
  /** Adds entries from a file, keeping the newer of any that's in both, and says how many were new or newer. */
  addAll(incoming: readonly Entry[]): Promise<number>;
}

const finished = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** A shelf by its name, which is never the site's, as that may change. Each has a database of its own, so that a new one doesn't disturb the rest. */
function shelf(name: string): Shelf {
  function open(): Promise<IDBDatabase> {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(name, { keyPath: 'id' });
    return finished(request);
  }

  /** Does something with the store, and waits until it's really been written. */
  async function withStore<T>(mode: IDBTransactionMode, use: (store: IDBObjectStore) => Promise<T>): Promise<T> {
    const database = await open();
    try {
      const transaction = database.transaction(name, mode);
      const written = new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error ?? new DOMException('Not written', 'AbortError'));
      });
      // Handled below; this only stops it being reported twice when `use` fails first.
      written.catch(() => {});
      const result = await use(transaction.objectStore(name));
      await written;
      return result;
    } finally {
      database.close();
    }
  }

  return {
    async entries() {
      const all: unknown[] = await withStore('readonly', (store) => finished(store.getAll()));
      return all.filter(isEntry).sort((one, other) => other.saved - one.saved);
    },
    async entry(id) {
      const found: unknown = await withStore('readonly', (store) => finished(store.get(id)));
      return isEntry(found) ? found : null;
    },
    keep: (entry, last) =>
      withStore('readwrite', async (store) => {
        const there: unknown = await finished(store.get(entry.id));
        if (isEntry(there) && there.saved !== last) return false;
        await finished(store.put(entry));
        return true;
      }),
    forget: (id) => withStore('readwrite', async (store) => void (await finished(store.delete(id)))),
    addAll: (incoming) =>
      withStore('readwrite', async (store) => {
        let added = 0;
        for (const entry of incoming) {
          const there: unknown = await finished(store.get(entry.id));
          if (isEntry(there) && there.saved >= entry.saved) continue;
          await finished(store.put(entry));
          added++;
        }
        return added;
      }),
  };
}

/** The dungeons, which is what's meant where nothing else is said. */
export const { entries, entry, keep, forget, addAll } = shelf('dungeons');
/** The game master's loot tables, which any dungeon can use. */
export const tableShelf = shelf('loot-tables');
/** The game master's lists of creatures. */
export const rosterShelf = shelf('creature-lists');
/** The kinds of place that are the game master's own. */
export const placeShelf = shelf('places');

/** Asks the browser not to clear what's kept here when it runs short of space. It may say no. */
export async function askToKeep(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // Then it's kept as anything else is, and the page says to export a copy.
  }
}

/** What a file holds. */
export interface Exported {
  dungeons: readonly Entry[];
  tables: readonly Entry[];
  /** Lists of creatures. */
  creatures: readonly Entry[];
  /** Kinds of place. */
  places: readonly Entry[];
}

/** Dungeons as a file, and the game master's own lists and places if there are any, to keep or to move to another browser. */
export const exportFile = (dungeons: readonly Entry[], tables: readonly Entry[] = [], creatures: readonly Entry[] = [], places: readonly Entry[] = []) =>
  JSON.stringify({ format: 'dungeons', v: 1, dungeons, ...(tables.length > 0 && { tables }), ...(creatures.length > 0 && { creatures }), ...(places.length > 0 && { places }) }, null, 1);

/** What's in a file, or null if it isn't one of this site's. */
export function readExport(text: string): Exported | null {
  try {
    const data = JSON.parse(text);
    if (data?.format !== 'dungeons' || data.v !== 1 || !Array.isArray(data.dungeons)) return null;
    const entriesIn = (list: unknown) => (Array.isArray(list) ? list.filter(isEntry) : []);
    return { dungeons: entriesIn(data.dungeons), tables: entriesIn(data.tables), creatures: entriesIn(data.creatures), places: entriesIn(data.places) };
  } catch {
    return null;
  }
}
