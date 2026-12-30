/** The rules on a page, which load while it's being read. */
import { useEffect, useState } from 'react';
import { RULES, type Rules } from '../engine/dungeon';
import type { Ruleset } from '../engine/rules';
import { supplies, type Supplies } from '../rules';

interface Loading<T> {
  /** What was asked for last, or before that until it's here. */
  ready: T | null;
  /** Whether it couldn't be fetched. */
  failed: boolean;
  retry(): void;
}

/** Something to fetch, again whenever its key changes. */
function useLoading<T>(key: string, load: () => Promise<T>): Loading<T> {
  const [ready, setReady] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    load().then(
      (ready) => current && setReady(ready),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [key, tries]);
  return { ready, failed, retry: () => setTries((tries) => tries + 1) };
}

/** The rules and what goes with them once they're here, and whether they couldn't be fetched, with a way to try again. */
export function useSupplies(rules: Rules, money = ''): Loading<Supplies> {
  const { ready, ...rest } = useLoading(`${rules} ${money}`, () => supplies(rules, money));
  // Another set's are no use while these are on their way.
  return { ready: ready?.rules.id === rules ? ready : null, ...rest };
}

/** Every edition but the one a dungeon's for, to tell what's from those, or none until it's `wanted`. */
export function useOthers(rules: Rules, wanted: boolean): Loading<readonly Ruleset[]> {
  const ids = wanted ? RULES.filter((each) => each !== rules && each !== 'other') : [];
  const { ready, ...rest } = useLoading(ids.join(' '), () => Promise.all(ids.map((id) => supplies(id).then(({ rules }) => rules))));
  return { ready: ready?.map(({ id }) => id).join(' ') === ids.join(' ') ? ready : null, ...rest };
}
