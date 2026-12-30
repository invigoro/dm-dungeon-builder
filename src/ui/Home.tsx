import { useEffect, useState } from 'react';
import type { Dungeon } from '../engine/dungeon';
import { readGame, readParty } from '../engine/read';
import { load, store } from '../kit/storage';
import { CreatureLists } from './CreatureLists';
import { LootTables } from './LootTables';
import { NewDungeon } from './NewDungeon';
import { Site } from './Site';
import { useSupplies } from './useSupplies';
import { YourDungeons } from './YourDungeons';

/** Where the party and the rules are remembered, as they're likely to be the same next time. */
const [GAME, PARTY] = ['game', 'party'];

/** The home page: what the site is for, a new dungeon, and the ones kept in this browser. */
export function Home({ onStart }: { onStart(dungeon: Dungeon): void }) {
  const [game, setGame] = useState(() => readGame(load(GAME)));
  const [party, setParty] = useState(() => readParty(load(PARTY)));
  useEffect(() => store(GAME, game), [game]);
  useEffect(() => store(PARTY, party), [party]);
  const { ready } = useSupplies(game.rules, game.money);
  return (
    <Site>
      <p className="lede">
        Dungeons for tabletop games. Generate a level or draw your own, in squares or hexes, fill it with encounters, traps and loot, then change
        whatever you like. It’s for the game master’s eyes only: your players never need to see it.
      </p>
      <NewDungeon game={game} onGame={setGame} party={party} onParty={setParty} onStart={onStart} />
      <YourDungeons />
      <section>
        <h2>Your creatures</h2>
        <CreatureLists rules={ready?.rules ?? null} party={party} />
      </section>
      <section>
        <h2>Your loot tables</h2>
        <LootTables rules={ready?.rules ?? null} />
      </section>
    </Site>
  );
}
