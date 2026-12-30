import { Site } from './Site';

/** The home page: what the site is for. The dungeons to open, and to start, come with Phase 1. */
export function Home() {
  return (
    <Site>
      <p className="lede">
        Dungeons for tabletop games. Generate one or draw your own, then fill its rooms with encounters, traps, puzzles
        and loot. It’s for the game master’s eyes only: your players never need to see it.
      </p>
      <p className="message">There’s nothing to build with yet. This site is just getting started.</p>
    </Site>
  );
}
