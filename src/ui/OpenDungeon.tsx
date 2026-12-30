import { useEffect, useState } from 'react';
import type { Dungeon } from '../engine/dungeon';
import { readDungeon } from '../engine/read';
import { download } from '../kit/files';
import { entry, exportFile, type Entry } from '../kit/library';
import { Editor } from './editor/Editor';
import { Site } from './Site';

interface OpenDungeonProps {
  id: string;
  /** The dungeon, when it's just been made, so that it opens even where it couldn't be saved. */
  given: { dungeon: Dungeon; last: number | null } | null;
  onOpen(dungeon: Dungeon): void;
  onReload(): void;
}

type Found = { dungeon: Dungeon; last: number | null } | { broken: Entry } | 'missing' | 'blocked';

/** Finds a dungeon in this browser and opens it, or says why it can't. */
export function OpenDungeon({ id, given, onOpen, onReload }: OpenDungeonProps) {
  const [found, setFound] = useState<Found | null>(given);
  useEffect(() => {
    if (given) return;
    let current = true;
    entry(id)
      .then((kept): Found => {
        if (!kept) return 'missing';
        const dungeon = readDungeon(kept.data);
        return dungeon ? { dungeon: { ...dungeon, id }, last: kept.saved } : { broken: kept };
      })
      .catch((): Found => 'blocked')
      .then((found) => current && setFound(found));
    return () => {
      current = false;
    };
  }, [id, given]);

  if (found === null) return <p className="opening">Opening the dungeon…</p>;
  if (found === 'missing')
    return (
      <Trouble>
        There’s no dungeon here by that address. Dungeons are kept in the browser they were made in, so it may be in another one, or it’s
        been removed.
      </Trouble>
    );
  if (found === 'blocked') return <Trouble>This browser won’t let the site open what’s kept in it. A private window can do that.</Trouble>;
  if ('broken' in found) {
    const { broken } = found;
    return (
      <Trouble>
        “{broken.title || 'Untitled dungeon'}” can’t be read. It may have been made by a newer version of this site: reload the page to try
        again. It’s still kept here, and nothing’s been changed.{' '}
        <button type="button" onClick={() => download('unreadable-dungeon.json', exportFile([broken]))}>
          Export it as it is
        </button>
      </Trouble>
    );
  }
  return <Editor dungeon={found.dungeon} last={found.last} onOpen={onOpen} onReload={onReload} />;
}

function Trouble({ children }: { children: React.ReactNode }) {
  return (
    <Site>
      <p className="message">{children}</p>
      <p>
        <a href="#">Your dungeons</a>
      </p>
    </Site>
  );
}
