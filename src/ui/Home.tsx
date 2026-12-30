import type { Dungeon } from '../engine/dungeon';
import { NewDungeon } from './NewDungeon';
import { Site } from './Site';
import { YourDungeons } from './YourDungeons';

/** The home page: what the site is for, a new dungeon, and the ones kept in this browser. */
export function Home({ onStart }: { onStart(dungeon: Dungeon): void }) {
  return (
    <Site>
      <p className="lede">
        Dungeons for tabletop games. Generate a level or draw your own, in squares or hexes, then change whatever you like and write what’s in
        each room. It’s for the game master’s eyes only: your players never need to see it.
      </p>
      <NewDungeon onStart={onStart} />
      <YourDungeons />
    </Site>
  );
}
