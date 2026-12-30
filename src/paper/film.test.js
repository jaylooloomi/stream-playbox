import { expect, test } from 'vitest';
import { shot } from './scenery';
import { atmosphere, cameraPose, lens } from './film';

test('all 400 prints select weather and a bounded two-way camera move', () => {
  const shots = new Set();
  for (let book = 1; book <= 20; book++) {
    for (let page = 0; page < 20; page++) {
      const plan = shot(book, page);
      const framing = lens(plan[6]);
      shots.add(framing);
      const air = atmosphere(plan);
      if (plan.includes('rain')) expect(air).toBe('rain');
      if (plan[0] === 'room') expect(['flight','garden','stars']).not.toContain(air);
      for (const sign of [-1,1]) {
        const a = cameraPose(framing, .3, sign);
        const b = cameraPose(framing, .7, sign);
        expect(Math.max(Math.abs(a[0]),Math.abs(b[0]))).toBeLessThan(3);
        expect(a[2]).toBeGreaterThan(0);
        if (framing === 'track' || framing === 'handoff') expect(a[0]*b[0]).toBeLessThan(0);
        for (const u of [0,1])
          expect(cameraPose(framing,u,sign).every(x=>Math.abs(x)<1e-8)).toBe(true);
      }
    }
  }
  expect(shots.size).toBe(4);
});
