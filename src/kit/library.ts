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

// Never the site's name, which may change.
const DATABASE = 'dungeons';
const STORE = 'dungeons';

const finished = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function open(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
  return finished(request);
}

/** Does something with the store, and waits until it's really been written. */
async function withStore<T>(mode: IDBTransactionMode, use: (store: IDBObjectStore) => Promise<T>): Promise<T> {
  const database = await open();
  try {
    const transaction = database.transaction(STORE, mode);
    const written = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new DOMException('Not written', 'AbortError'));
    });
    // Handled below; this only stops it being reported twice when `use` fails first.
    written.catch(() => {});
    const result = await use(transaction.objectStore(STORE));
    await written;
    return result;
  } finally {
    database.close();
  }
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

/** Every entry, newest first. */
export async function entries(): Promise<Entry[]> {
  const all: unknown[] = await withStore('readonly', (store) => finished(store.getAll()));
  return all.filter(isEntry).sort((one, other) => other.saved - one.saved);
}

export async function entry(id: string): Promise<Entry | null> {
  const found: unknown = await withStore('readonly', (store) => finished(store.get(id)));
  return isEntry(found) ? found : null;
}

/**
 * Keeps an entry. `last` is when it was saved as far as this page knows: if it's been saved since,
 * by another tab, nothing is written and this gives false, rather than one tab undoing the other's
 * work.
 */
export const keep = (entry: Entry, last: number | null): Promise<boolean> =>
  withStore('readwrite', async (store) => {
    const there: unknown = await finished(store.get(entry.id));
    if (isEntry(there) && there.saved !== last) return false;
    await finished(store.put(entry));
    return true;
  });

export const forget = (id: string): Promise<void> => withStore('readwrite', async (store) => void (await finished(store.delete(id))));

/** Adds entries from a file, keeping the newer of any that's in both, and says how many were new or newer. */
export const addAll = (incoming: readonly Entry[]): Promise<number> =>
  withStore('readwrite', async (store) => {
    let added = 0;
    for (const entry of incoming) {
      const there: unknown = await finished(store.get(entry.id));
      if (isEntry(there) && there.saved >= entry.saved) continue;
      await finished(store.put(entry));
      added++;
    }
    return added;
  });

/** Asks the browser not to clear what's kept here when it runs short of space. It may say no. */
export async function askToKeep(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // Then it's kept as anything else is, and the page says to export a copy.
  }
}

/** Entries as a file, to keep or to move to another browser. */
export const exportFile = (entries: readonly Entry[]) => JSON.stringify({ format: 'dungeons', v: 1, dungeons: entries }, null, 1);

/** The entries a file holds, or null if it isn't one of this site's. */
export function readExport(text: string): Entry[] | null {
  try {
    const data = JSON.parse(text);
    return data?.format === 'dungeons' && data.v === 1 && Array.isArray(data.dungeons) ? data.dungeons.filter(isEntry) : null;
  } catch {
    return null;
  }
}
