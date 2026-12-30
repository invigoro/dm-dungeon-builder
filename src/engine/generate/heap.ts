/** A queue that gives back whatever has the least cost first. */
export interface Heap {
  readonly size: number;
  push(cost: number, item: number): void;
  /** The item with the least cost, taken out. Only when there is one. */
  pop(): number;
}

export function createHeap(): Heap {
  const costs: number[] = [];
  const items: number[] = [];
  const swap = (one: number, other: number) => {
    [costs[one], costs[other]] = [costs[other], costs[one]];
    [items[one], items[other]] = [items[other], items[one]];
  };
  return {
    get size() {
      return items.length;
    },
    push(cost, item) {
      let at = items.push(item) - 1;
      costs.push(cost);
      while (at > 0) {
        const above = (at - 1) >> 1;
        if (costs[above] <= costs[at]) break;
        swap(above, at);
        at = above;
      }
    },
    pop() {
      swap(0, items.length - 1);
      const item = items.pop()!;
      costs.pop();
      for (let at = 0; ; ) {
        const [left, right] = [at * 2 + 1, at * 2 + 2];
        let least = at;
        if (left < items.length && costs[left] < costs[least]) least = left;
        if (right < items.length && costs[right] < costs[least]) least = right;
        if (least === at) return item;
        swap(least, at);
        at = least;
      }
    },
  };
}
