/** The rules on a page, which load while it's being read. */
import { useEffect, useState } from 'react';
import type { Rules } from '../engine/dungeon';
import { supplies, type Supplies } from '../rules';

/** The rules and what goes with them once they're here, and whether they couldn't be fetched, with a way to try again. */
export function useSupplies(rules: Rules, money = ''): { ready: Supplies | null; failed: boolean; retry(): void } {
  const [ready, setReady] = useState<Supplies | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    supplies(rules, money).then(
      (ready) => current && setReady(ready),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [rules, money, tries]);
  // Another set's are no use while these are on their way.
  return { ready: ready?.rules.id === rules ? ready : null, failed, retry: () => setTries((tries) => tries + 1) };
}
