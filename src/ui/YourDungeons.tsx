import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { readDungeon } from '../engine/read';
import { download } from '../kit/files';
import { addAll, entries, exportFile, forget, readExport, type Entry } from '../kit/library';
import { dungeonHash } from '../kit/route';

/** "3 November 2026", in the reader's own way of writing dates. */
const dayOf = (time: number) => new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
const titleOf = (entry: Entry) => entry.title || 'Untitled dungeon';
const dungeons = (count: number) => (count === 1 ? '1 dungeon' : `${count} dungeons`);

/** The dungeons kept in this browser, to open again, and to keep as a file or move to another browser. */
export function YourDungeons() {
  // Undefined while they're being found, null when the browser won't say.
  const [kept, setKept] = useState<Entry[] | null | undefined>(undefined);
  const [forgetting, setForgetting] = useState<string | null>(null);
  const [said, setSaid] = useState('');

  const refresh = useCallback(
    () =>
      entries().then(setKept, () => {
        setKept(null);
      }),
    [],
  );
  useEffect(() => void refresh(), [refresh]);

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

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const found = readExport(await file.text());
    if (found === null) {
      setSaid('That file doesn’t hold any dungeons from this site.');
      return;
    }
    const good = found.filter((entry) => readDungeon(entry.data) !== null);
    try {
      const added = await addAll(good);
      const same = good.length - added;
      setSaid(
        [
          `Added ${dungeons(added)}.`,
          same > 0 && `${same === 1 ? '1 was' : `${same} were`} already here, and as new.`,
          good.length < found.length && `${dungeons(found.length - good.length)} couldn’t be read.`,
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
        <button type="button" disabled={!kept || kept.length === 0} onClick={() => download(`dungeons-${new Date().toISOString().slice(0, 10)}.json`, exportFile(kept!))}>
          Export them all to a file
        </button>
        <label className="button">
          Import from a file
          <input type="file" accept=".json,application/json" className="hidden-file" onChange={upload} />
        </label>
      </div>
      <p className="hint">They’re kept only in this browser, which could clear them. Export them now and then to keep a copy, or to move them to another browser.</p>
      <p className="said" role="status">
        {said}
      </p>
    </section>
  );
}
