/** Saving a dungeon as it's built: a moment after each change, one save at a time. */
import type { Dungeon } from '../../engine/dungeon';
import { writeDungeon } from '../../engine/read';
import { askToKeep, keep, type Entry } from '../../kit/library';

/**
 * How the saving's going. `elsewhere` is when another tab has saved the same dungeon since this one
 * opened it: this one then saves nothing more, rather than undo the other's work.
 */
export type Saving = 'saved' | 'saving' | 'failed' | 'elsewhere';

/** A dungeon as the library keeps it. */
export const entryOf = (dungeon: Dungeon, saved: number): Entry => ({ id: dungeon.id, title: dungeon.title.trim(), saved, data: writeDungeon(dungeon) });

export interface Saver {
  /** Saves a dungeon in a moment, or the next one if it changes again before then. */
  change(dungeon: Dungeon): void;
  /** Saves whatever's waiting now. */
  now(): Promise<void>;
}

/** `last` is when the dungeon was last saved, or null if it never has been. */
export function createSaver(last: number | null, say: (saving: Saving) => void, wait = 400): Saver {
  let waiting: Dungeon | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let writing: Promise<void> | null = null;
  let elsewhere = false;

  async function write() {
    while (waiting && !elsewhere) {
      const dungeon: Dungeon = waiting;
      waiting = null;
      // Always later than the last, whatever the clock does.
      const saved = Math.max(Date.now(), (last ?? 0) + 1);
      try {
        if (await keep(entryOf(dungeon, saved), last)) {
          if (last === null) void askToKeep();
          last = saved;
          if (!waiting) say('saved');
        } else {
          elsewhere = true;
          say('elsewhere');
        }
      } catch {
        // The next change tries again, or the game master can.
        waiting ??= dungeon;
        say('failed');
        return;
      }
    }
  }

  function now(): Promise<void> {
    clearTimeout(timer);
    writing ??= write().finally(() => (writing = null));
    return writing;
  }

  return {
    change(dungeon) {
      waiting = dungeon;
      if (elsewhere) return;
      say('saving');
      clearTimeout(timer);
      timer = setTimeout(now, wait);
    },
    now,
  };
}
