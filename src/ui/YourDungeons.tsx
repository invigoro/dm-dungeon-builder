import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { readDungeon } from '../engine/read';
import { download } from '../kit/files';
import { addAll, entries, exportFile, forget, readExport, tableShelf, type Entry } from '../kit/library';
import { dungeonHash } from '../kit/route';
import { findTables, isTable, saveTables, useTables } from './tables';

/** "3 November 2026", in the reader's own way of writing dates. */
const dayOf = (time: number) => new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
const titleOf = (entry: Entry) => entry.title || 'Untitled dungeon';
const dungeons = (count: number) => (count === 1 ? '1 dungeon' : `${count} dungeons`);
const lootTables = (count: number) => (count === 1 ? '1 loot table' : `${count} loot tables`);

/** The dungeons kept in this browser, to open again, and to keep as a file or move to another browser. */
export function YourDungeons() {
  // Undefined while they're being found, null when the browser won't say.
  const [kept, setKept] = useState<Entry[] | null | undefined>(undefined);
  const [forgetting, setForgetting] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const { tables } = useTables();

  const closed = useRef(false);
  const refresh = useCallback(async () => {
    const found = await entries().catch(() => null);
    if (!closed.current) setKept(found);
  }, []);
  useEffect(() => {
    closed.current = false;
    void refresh();
    return () => void (closed.current = true);
  }, [refresh]);

  async function remove(entry: Entry) {
    setForgetting(null);
    try {
      await forget(entry.id);
      setSaid(`Removed ${titleOf(entry)}.`);
    } catch {
      setSaid(`Couldn’t remove ${titleOf(entry)}.`);
    }
    await refresh();
  }

  /** Everything that's kept here, the loot tables too, so that one file's enough to move to another browser. */
  async function exportAll() {
    await saveTables();
    const tables = await tableShelf.entries().catch(() => []);
    download(`dungeons-${new Date().toISOString().slice(0, 10)}.json`, exportFile(kept ?? [], tables));
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const found = readExport(await file.text());
    if (found === null) {
      setSaid('That file doesn’t hold any dungeons from this site.');
      return;
    }
    const good = found.dungeons.filter((entry) => readDungeon(entry.data) !== null);
    const goodTables = found.tables.filter(isTable);
    try {
      const added = await addAll(good);
      const addedTables = goodTables.length > 0 ? await tableShelf.addAll(goodTables) : 0;
      if (addedTables > 0) await findTables();
      const same = good.length + goodTables.length - added - addedTables;
      const unread = found.dungeons.length - good.length;
      setSaid(
        [
          `Added ${dungeons(added)}${addedTables > 0 ? ` and ${lootTables(addedTables)}` : ''}.`,
          same > 0 && `${same === 1 ? '1 was' : `${same} were`} already here, and as new.`,
          unread > 0 && `${dungeons(unread)} couldn’t be read.`,
        ]
          .filter(Boolean)
          .join(' '),
      );
    } catch {
      setSaid('This browser wouldn’t save them.');
    }
    await refresh();
  }

  return (
    <section className="your-dungeons">
      <h2>Your dungeons</h2>
      {kept === null && (
        <p className="warning">This browser won’t keep anything for this site, as some private windows won’t. You can still draw a dungeon and export it.</p>
      )}
      {kept?.length === 0 && <p className="hint">Dungeons you draw are kept here, in this browser, as you draw them.</p>}
      {kept && kept.length > 0 && (
        <ul className="saved">
          {kept.map((entry) => (
            <li key={entry.id}>
              <a href={dungeonHash(entry.id)} className="saved-title">
                {titleOf(entry)}
              </a>
              <span className="hint">changed {dayOf(entry.saved)}</span>
              {forgetting === entry.id ? (
                <span className="row">
                  <button type="button" onClick={() => remove(entry)}>
                    Remove for good
                  </button>
                  <button type="button" onClick={() => setForgetting(null)}>
                    Keep it
                  </button>
                </span>
              ) : (
                <button type="button" className="link-button" aria-label={`Remove ${titleOf(entry)}`} onClick={() => setForgetting(entry.id)}>
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="row">
        <button type="button" disabled={(!kept || kept.length === 0) && tables.length === 0} onClick={exportAll}>
          Export them all to a file
        </button>
        <label className="button">
          Import from a file
          <input type="file" accept=".json,application/json" className="hidden-file" onChange={upload} />
        </label>
      </div>
      <p className="hint">They’re kept only in this browser, which could clear them. Export them now and then to keep a copy, or to move them to another browser. Your loot tables go in the same file.</p>
      <p className="said" role="status">
        {said}
      </p>
    </section>
  );
}
