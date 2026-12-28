import { expect, it } from 'vitest';
import { catFor, catJob, catPlays, CATS, formOf } from './rival';

const mean = (cat: (typeof CATS)[number]): number => Array.from({ length: 30 }, (_, i) => catPlays(cat, 500 + i * 7919, 9, 1)).reduce((a, b) => a + b) / 30;

it('the cat gets the same score every time on the same deal', () => {
  expect(catPlays(CATS[2], 42, 9, 1)).toBe(catPlays(CATS[2], 42, 9, 1));
});

it('stronger cats score clearly more, and better players meet stronger cats', () => {
  const scores = CATS.map(mean);
  for (let i = 1; i < scores.length; i++) expect(scores[i]).toBeGreaterThan(scores[i - 1] * 1.05);
  expect([0, 5000, 9000, 16000, 23000, 26000, 30000].map((b) => CATS.indexOf(catFor(b)))).toEqual([0, 1, 2, 3, 4, 5, 6]);
}, 30000);

it('one lucky round does not move the player up for good', () => {
  expect(formOf([])).toBe(0);
  expect(formOf([4000, 4200, 15000, 3900, 4100])).toBe(4100);
  expect(formOf([3500, 7000, 14500, 15700])).toBe(14500);
  expect(formOf([20000, 4000, 4000, 4000, 4000, 4000])).toBe(4000);
});

it('貓的分數每一秒都有紀錄，夾到手跳過的那格也要補上', () => {
  for (const cat of CATS) {
    for (let seed = 1; seed <= 12; seed++) {
      const job = catJob(cat, seed * 7919, 9, 1);
      let r = job.next();
      while (!r.done) r = job.next();
      const { score, track } = r.value;
      for (let t = 0; t < 60; t++) expect(track[t], `${cat.name} 第 ${seed} 題剩 ${t} 秒`).toBeGreaterThanOrEqual(track[t + 1]);
      expect(track[0]).toBeLessThanOrEqual(score);
      expect(track[15]).toBeGreaterThan(0);
    }
  }
});
