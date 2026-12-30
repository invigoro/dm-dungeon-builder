import { useEffect, useRef, useState } from 'react';
import type { Dungeon } from '../engine/dungeon';
import { keep } from '../kit/library';
import { dungeonHash, readRoute, type Route } from '../kit/route';
import { SITE_NAME } from '../kit/site';
import { entryOf } from './editor/saver';
import { Home } from './Home';
import { OpenDungeon } from './OpenDungeon';
import { Site } from './Site';

interface Opened {
  route: Route;
  /** Goes up each time a page opens, so that each starts afresh. */
  count: number;
  given: { dungeon: Dungeon; last: number | null } | null;
}

/** The page the address holds. */
export function App() {
  const [{ route, count, given }, setOpened] = useState<Opened>(() => ({ route: readRoute(window.location.hash), count: 0, given: null }));
  // A dungeon that's just been made, for the page about to open.
  const made = useRef<Opened['given']>(null);

  const showing = useRef(window.location.hash);

  const open = () => {
    showing.current = window.location.hash;
    const route = readRoute(window.location.hash);
    const given = route.page === 'dungeon' && made.current?.dungeon.id === route.id ? made.current : null;
    made.current = null;
    setOpened(({ count }) => ({ route, given, count: count + 1 }));
  };
  useEffect(() => {
    // Quick changes each tell of the last one, and opening that twice would lose what's been done in it.
    const changed = () => window.location.hash !== showing.current && open();
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  useEffect(() => {
    if (route.page !== 'dungeon') document.title = SITE_NAME;
  }, [route]);

  const starting = useRef(false);
  /** Saves a new dungeon and opens it. If it can't be saved, it opens all the same, and says so. */
  async function start(dungeon: Dungeon) {
    // A second click while the first is saving would make two.
    if (starting.current) return;
    starting.current = true;
    const saved = Date.now();
    const last = await keep(entryOf(dungeon, saved), null).then(
      (kept) => (kept ? saved : null),
      () => null,
    );
    starting.current = false;
    made.current = { dungeon, last };
    window.location.hash = dungeonHash(dungeon.id);
  }

  if (route.page === 'dungeon') return <OpenDungeon key={count} id={route.id} given={given} onOpen={start} onReload={open} />;
  if (route.page === 'home') return <Home key={count} onStart={start} />;
  return (
    <Site>
      <p className="message">This address doesn’t open anything here. It may have been cut short.</p>
      <p>
        <a href="#">Your dungeons</a>
      </p>
    </Site>
  );
}
