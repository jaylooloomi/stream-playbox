import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { peelAmount, protectiveLiner } from './liner';

const run = (liner: ReturnType<typeof protectiveLiner>, seconds: number) => {
  let freed = 0;
  for (let t = 0; t < seconds; t += 1 / 60) if (liner.step(1 / 60)) freed++;
  return freed;
};
describe('protective liner', () => {
  it('only peels away from the tab', () => {
    expect(peelAmount({ x: 500, y: 100 }, { x: 100, y: 900 })).toBeGreaterThan(0.5);
    expect(peelAmount({ x: 100, y: 900 }, { x: 500, y: 100 })).toBe(0);
  });
  it('springs back from a short tug and stays available', () => {
    const liner = protectiveLiner(new T.Group());
    liner.show();
    liner.grab();
    liner.drag(0.15);
    liner.release();
    expect(run(liner, 1)).toBe(0);
    expect(liner.amount).toBe(0);
    expect(liner.active).toBe(true);
  });
  it('accepts a full-width sideways pull', () => {
    const liner = protectiveLiner(new T.Group());
    liner.show();
    liner.grab();
    liner.drag(peelAmount({ x: 600, y: 300 }, { x: 60, y: 300 }));
    liner.release();
    expect(run(liner, 2)).toBe(1);
  });
  it('continues from the current fold and ignores grips once committed', () => {
    const liner = protectiveLiner(new T.Group());
    liner.show();
    liner.set(0.3);
    expect(liner.grab()).toBe(true);
    liner.drag(0.1);
    expect(liner.amount).toBeCloseTo(0.4);
    liner.release();
    liner.step(0.05);
    expect(liner.grab()).toBe(false);
    expect(run(liner, 2)).toBe(1);
  });
  it('comes free exactly once after a committed pull', () => {
    const liner = protectiveLiner(new T.Group());
    liner.show();
    liner.grab();
    liner.drag(0.4);
    liner.release();
    expect(run(liner, 2)).toBe(1);
    expect(liner.active).toBe(false);
  });
  it('returns to rest when a gesture is cancelled', () => {
    const liner = protectiveLiner(new T.Group());
    liner.show();
    liner.grab();
    liner.drag(0.8);
    liner.release(true);
    expect(run(liner, 1)).toBe(0);
    expect(liner.amount).toBe(0);
  });
});
