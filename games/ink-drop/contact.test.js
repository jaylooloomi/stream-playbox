import { describe, it, expect } from 'vitest';
import { createPair, tick } from './duel';
import { Review, copyPair } from './retry';
import { contact, contactKind } from './contact';
import { frameMonitor } from './stalls';

describe('impact and return', () => {
  it('distinguishes a zero-travel hard drop and the two pressure outcomes', () => {
    const profiles = [
      {},
      { hard: true },
      { lines: 1 },
      { lines: 3 },
      { lines: 2, blocked: 1 },
      { rise: 2 },
    ];
    expect(profiles.map(contactKind)).toEqual([
      'light',
      'hard',
      'single',
      'triple',
      'cancel',
      'rise',
    ]);
    expect(new Set(profiles.map((e) => contact(e, 0).hold)).size).toBe(6);
    for (const e of profiles) {
      const at = contact(e, 0);
      expect(contact(e, at.hold).squash).toBe(at.squash);
      expect(Math.abs(contact(e, at.duration).force)).toBe(0);
    }
  });
  it('keeps the original opponent path, swap, queued rows and RNG on multiple rewinds', () => {
    const pair = createPair(1, 38);
    expect(pair[0].swapNext()).toBe(true);
    pair[0].pending = 2;
    pair[1].pending = 1;
    const review = new Review();
    review.capture(pair, 54000);
    const start = review.current;
    const play = (boards) => {
      const log = [];
      for (let t = 53980; t >= 52000; t -= 20) {
        const e = tick(boards, t, [t === 53980, false]);
        if (e) log.push(e);
      }
      return [
        log,
        JSON.stringify(boards),
        boards.map((b) => b.random.fork()()),
      ];
    };
    const original = play(pair);
    expect(play(copyPair(start.boards))).toEqual(original);
    expect(play(copyPair(start.boards))).toEqual(original);
    expect(start.boards[0].swapped).toBe(true);
    expect(start.boards[0].pending).toBe(2);
  });
  it('records only gaps over a second and retains the ten seconds preceding the gap', () => {
    const records = [],
      monitor = frameMonitor((x) => records.push(x));
    for (let t = 0; t <= 100000; t += 20) monitor(t, 8, 186);
    monitor(101000, 8, 186);
    expect(records).toHaveLength(0);
    monitor(102025, 8, 186);
    expect(records[0]).toMatchObject({ seed: 186, round: 8, gapMs: 1025 });
    expect(records[0].beforeMs.at(-1)).toBe(1000);
    expect(records[0].beforeMs.reduce((a, b) => a + b)).toBe(10000);
  });
});
