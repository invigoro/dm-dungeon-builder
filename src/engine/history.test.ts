import { describe, expect, it } from 'vitest';
import { begin, change, MOST_UNDO, redo, undo } from './history';

describe('history', () => {
  it('goes back and forward through each change', () => {
    let history = change(change(begin('a'), 'b'), 'c');
    history = undo(history);
    expect(history.present).toBe('b');
    history = undo(undo(history));
    expect(history.present).toBe('a');
    history = redo(redo(redo(history)));
    expect(history.present).toBe('c');
  });

  it('forgets what was undone once something else changes', () => {
    const history = change(undo(change(begin('a'), 'b')), 'c');
    expect(redo(history).present).toBe('c');
    expect(undo(history).present).toBe('a');
  });

  it('puts nothing down for a change that changed nothing', () => {
    const history = begin({ rooms: 0 });
    expect(change(history, history.present)).toBe(history);
  });

  it('undoes changes to the same thing together, until something else changes', () => {
    let history = change(begin(''), 'H', 'name');
    history = change(change(history, 'Ha', 'name'), 'Hall', 'name');
    history = change(history, 'Hall!', 'notes');
    history = change(history, 'Hall!!', 'name');
    expect((history = undo(history)).present).toBe('Hall!');
    expect((history = undo(history)).present).toBe('Hall');
    expect((history = undo(history)).present).toBe('');
    // Typing again after undoing starts a change of its own.
    history = change(redo(history), 'Hallway', 'name');
    expect(undo(history).present).toBe('Hall');
  });

  it('keeps only so many', () => {
    let history = begin(0);
    for (let i = 1; i <= MOST_UNDO + 50; i++) history = change(history, i);
    expect(history.past).toHaveLength(MOST_UNDO);
    expect(history.past[0]).toBe(50);
  });
});
