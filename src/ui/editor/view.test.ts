import { describe, expect, it } from 'vitest';
import { centred, clearOf, CLOSEST, FARTHEST, fit, held, markSize, pan, toMap, zoom } from './view';

const MAP = { width: 1200, height: 800 };
const BOX = { width: 600, height: 500 };

describe('the view', () => {
  it('fits the whole map in the middle of the window', () => {
    const view = fit(MAP, BOX, 0);
    expect(view.scale).toBe(0.5);
    expect(toMap(view, { x: 300, y: 250 })).toEqual({ x: 600, y: 400 });
    expect(fit(MAP, { width: 0, height: 0 })).toEqual({ x: 0, y: 0, scale: 1 });
  });

  it('moves the map with the pointer', () => {
    const view = { x: 100, y: 100, scale: 2 };
    expect(toMap(pan(view, 30, -10), { x: 80, y: 40 })).toEqual(toMap(view, { x: 50, y: 50 }));
  });

  it('zooms about the pointer, within limits', () => {
    const view = { x: 100, y: 50, scale: 0.5 };
    const at = { x: 220, y: 90 };
    for (const by of [2, 0.5, 1000, 0.0001]) {
      const next = zoom(view, at, by);
      expect(toMap(next, at).x).toBeCloseTo(toMap(view, at).x);
      expect(toMap(next, at).y).toBeCloseTo(toMap(view, at).y);
      expect(next.scale).toBeGreaterThanOrEqual(FARTHEST);
      expect(next.scale).toBeLessThanOrEqual(CLOSEST);
    }
  });

  it('never loses the map off the side', () => {
    for (const far of [-1e6, 1e6]) {
      const view = held({ x: far, y: far, scale: 0.5 }, MAP, BOX);
      const [from, to] = [toMap(view, { x: 0, y: 0 }), toMap(view, { x: BOX.width, y: BOX.height })];
      expect(from.x).toBeLessThan(MAP.width);
      expect(from.y).toBeLessThan(MAP.height);
      expect(to.x).toBeGreaterThan(0);
      expect(to.y).toBeGreaterThan(0);
    }
    const inside = { x: 10, y: 10, scale: 1 };
    expect(held(inside, MAP, BOX)).toEqual(inside);
  });

  it('goes to a point, close enough to see it', () => {
    const view = centred({ x: 0, y: 0, scale: 0.1 }, { x: 900, y: 300 }, BOX);
    expect(view.scale).toBe(0.5);
    expect(toMap(view, { x: 300, y: 250 })).toEqual({ x: 900, y: 300 });
    expect(centred({ x: 0, y: 0, scale: 2 }, { x: 0, y: 0 }, BOX).scale).toBe(2);
  });

  it('keeps a room’s number clear of a pin beside it, however small the map', () => {
    const [number, pin] = [{ x: 100, y: 60 }, { x: 100, y: 100 }];
    expect(clearOf(number, null, 64)).toEqual(number);
    expect(clearOf(number, pin, markSize(1))).toEqual(number);
    const pushed = clearOf(number, pin, markSize(0.3));
    expect(pushed.x).toBe(100);
    expect(pushed.y).toBeLessThan(60);
    // In a room that's all pins, it's on one of them, and goes below.
    expect(clearOf(pin, pin, 40)).toEqual({ x: 100, y: 170 });
  });
});
