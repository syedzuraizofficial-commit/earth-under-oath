import { describe, expect, it, vi } from 'vitest';
import { Transition } from '../src/game3d/gameplay/transition';

describe('Transition', () => {
  it('does nothing while idle', () => {
    const t = new Transition();
    expect(t.isActive()).toBe(false);
    expect(t.update(1)).toBe(0);
  });

  it('fades to black, makes the change once while it is dark, then fades back in', () => {
    const t = new Transition(0.5, 0.8);
    const change = vi.fn();
    expect(t.begin(change)).toBe(true);
    expect(t.isActive()).toBe(true);
    expect(t.update(0.25)).toBeCloseTo(0.5);
    expect(change).not.toHaveBeenCalled();
    expect(t.update(0.25)).toBe(1); // fully dark: the change happens now
    expect(change).toHaveBeenCalledTimes(1);
    expect(t.update(0.4)).toBeCloseTo(0.5);
    expect(t.update(0.5)).toBe(0);
    expect(t.isActive()).toBe(false);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('ignores a second begin() while one is running, and can be used again afterwards', () => {
    const t = new Transition(0.1, 0.1);
    const first = vi.fn();
    const second = vi.fn();
    t.begin(first);
    expect(t.begin(second)).toBe(false);
    for (let i = 0; i < 10; i++) t.update(0.05);
    expect(first).toHaveBeenCalledOnce();
    expect(second).not.toHaveBeenCalled();
    expect(t.begin(second)).toBe(true);
    for (let i = 0; i < 10; i++) t.update(0.05);
    expect(second).toHaveBeenCalledOnce();
  });

  it('never goes backwards or outside 0 to 1, even with odd frame times', () => {
    const t = new Transition(0.5, 0.8);
    t.begin(() => undefined);
    for (const dt of [0, 0.01, 5, -1, 0.3, 0.3, 0.3, 10]) {
      const v = t.update(dt);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(t.isActive()).toBe(false);
  });
});
