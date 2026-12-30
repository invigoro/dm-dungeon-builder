import type { Dungeon } from '../engine/dungeon';
import { LootTables } from './LootTables';
import { NewDungeon } from './NewDungeon';
import { Site } from './Site';
import { useSupplies } from './useSupplies';
import { YourDungeons } from './YourDungeons';

/** The home page: what the site is for, a new dungeon, and the ones kept in this browser. */
export function Home({ onStart }: { onStart(dungeon: Dungeon): void }) {
  const { ready } = useSupplies('dnd-2014');
  return (
    <Site>
      <p className="lede">
        Dungeons for tabletop games. Generate a level or draw your own, in squares or hexes, fill it with encounters, traps and loot, then change
        whatever you like. It’s for the game master’s eyes only: your players never need to see it.
      </p>
      <NewDungeon onStart={onStart} />
      <YourDungeons />
      <section>
        <h2>Your loot tables</h2>
        <LootTables rules={ready?.rules ?? null} />
      </section>
    </Site>
  );
}
