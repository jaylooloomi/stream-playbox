import { expect, it, vi } from 'vitest';
import { Director, Observation, sequence } from './predictions';
import { facets } from './fracture';
vi.mock('./sound', () => ({ landing: vi.fn() }));

it('uses the same seams and launch draws when replaying a seed', () => {
  const a = sequence(0.734);
  const b = sequence(0.734);
  expect(facets('glass', 2.2, a)).toEqual(facets('glass', 2.2, b));
  for (let i = 0; i < 50; i++) expect(a()).toBe(b());
});

it('observes a first crossing once even if a piece rolls back', () => {
  const obs = new Observation();
  obs.track(0, 1);
  obs.track(0, -1.86);
  obs.track(0, 2);
  obs.track(1, -1.9);
  obs.track(2, 2.1);
  expect([obs.left, obs.right]).toEqual([2, 1]);
  expect(obs.judge({ topic: 'spray', positive: true, title: '' })).toBe(false);
  expect(obs.judge({ topic: 'spray', positive: false, title: '' })).toBe(true);
});
it('measures the unloaded height and actual separation', () => {
  const obs = new Observation();
  const bounce = { topic: 'return', positive: true, title: '' } as const;
  obs.measure(0, 0.8);
  expect(obs.judge(bounce)).toBe(false);
  obs.measure(0, 0);
  expect(obs.lowest).toBe(20);
  expect(obs.judge(bounce)).toBe(true);
  const split = { topic: 'split', positive: true, title: '' } as const;
  expect(obs.judge(split)).toBe(false);
  obs.measure(224, 0);
  expect(obs.judge(split)).toBe(true);
});
it('avoids triples and covers all props per bag', () => {
  const director = new Director();
  const ids: number[] = [],
    topics: string[] = [];
  for (let i = 0; i < 500; i++) {
    const id = director.next(ids.at(-1) ?? 33, 50);
    ids.push(id);
    topics.push(director.ask(id % 2 === 0).topic);
    if (i >= 2) expect(new Set(topics.slice(-3)).size).toBeGreaterThan(1);
    if (i % 50 === 49) expect(new Set(ids.slice(-50)).size).toBe(50);
  }
});
