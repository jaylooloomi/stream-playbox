import { describe, expect, it } from 'vitest';
import { lookHash, lookRandom, readLook } from './look';
import {
  bladeTilt,
  brushRadius,
  bubblePosition,
  layout,
  stickerDeck,
  nailWidth,
  pearlPosition,
  touchesNail,
  onSurface,
  pushFilm,
  swipeTilt,
} from './design';

describe('Peach Studio', () => {
  it('keeps the gold rim on the nail and rejects an outside drop', () => {
    expect(pearlPosition({ x: 0, y: 600 })).toBeUndefined();
    expect(pearlPosition({ x: 270, y: 600 })).toEqual({ x: 270, y: 600 });
    for (let y = 185; y < 1016; y += 5) {
      for (const side of [-1, 1]) {
        const spot = pearlPosition({ x: 300 + side * (nailWidth(y) - 1), y })!;
        for (let i = 0; i < 32; i++) {
          const a = (i * Math.PI) / 16;
          expect(
            onSurface(2, {
              x: spot.x + 32 * Math.cos(a),
              y: spot.y + 32 * Math.sin(a),
            }),
          ).toBe(true);
        }
      }
    }
  });
  it('replays the same shuffled deck without sharing player state', () => {
    const look = {
      version: 2 as const,
      mode: 2,
      style: 2,
      pack: 2,
      palette: 4,
      seed: 4294967295,
    };
    expect(lookHash(readLook('#look=10310-p')!)).toBe('#look=10310-p');
    expect(readLook('#look=30310-p')).toBeUndefined();
    const replay = readLook(lookHash(look))!;
    expect(replay).toEqual(look);
    expect(stickerDeck(look.pack, 13, lookRandom(look.seed))).toEqual(
      stickerDeck(replay.pack, 13, lookRandom(replay.seed)),
    );
    for (const bad of [
      '#look=12900-1',
      '#look=10000-zzzzzzz',
      '#look=10000-x?abc',
    ])
      expect(readLook(bad)).toBeUndefined();
  });
  it('keeps touch width stable and gives the pen a bounded pressure range', () => {
    for (const liner of [true, false]) {
      expect(brushRadius(liner)).toBe(liner ? 10 : 56);
      expect(brushRadius(liner, 2)).toBe(brushRadius(liner));
      expect(brushRadius(liner, -1)).toBeGreaterThan(0);
      expect(brushRadius(liner, 0)).toBeLessThan(brushRadius(liner, 0.25));
      expect(brushRadius(liner, 0.25)).toBeLessThan(brushRadius(liner, 1));
    }
  });
  it('deals distinct designs from one pack without back-to-back repeats', () => {
    for (const pack of [0, 1, 2, 3]) {
      const deck = stickerDeck(pack, 24);
      expect(deck).toHaveLength(24);
      expect(new Set(deck.slice(0, 8)).size).toBe(8);
      deck.forEach((kind, i) => {
        expect(Math.floor(kind / 8)).toBe(pack);
        expect(kind).not.toBe(deck[i - 1]);
      });
    }
  });
  it('matches the tapered gel surface and permits edge strokes', () => {
    expect(nailWidth(184)).toBe(0);
    expect(nailWidth(1016)).toBe(0);
    expect(nailWidth(400)).toBeLessThan(nailWidth(700));
    for (const y of [225, 430, 620, 770, 980]) {
      for (const side of [-1, 1]) {
        const edge = { x: 300 + side * (nailWidth(y) + 5), y };
        expect(onSurface(2, edge)).toBe(false);
        expect(touchesNail(edge, 10)).toBe(true);
      }
    }
    expect(touchesNail({ x: 300, y: 154 }, 56)).toBe(true);
    expect(touchesNail({ x: 300, y: 110 }, 56)).toBe(false);
  });
  it('matches continuous blade pressure on fast diagonal reversals', () => {
    // The target runs from -50 to +50 in 50 units of travel. It catches
    // the descending blade at 50/3, leaving 100/3 to move back up.
    expect(swipeTilt(0, 500, 550, 100, 500)).toBeCloseTo(50 / 3);
    expect(swipeTilt(0, 500, 550, 500, 100)).toBeCloseTo(-50 / 3);
    for (const start of [0, 500, 1190]) {
      for (const initial of start ? [-56, -20, 0, 42, 56] : [0]) {
        for (const [a, b] of [[0, 600], [520, 10], [460, 300], [90, 500], [0, 200]]) {
          const end = start + 48;
          const fast = swipeTilt(initial, start, end, a, b);
          let slow = initial;
          for (let i = 1; i <= 256; i++) {
            slow = swipeTilt(slow, start + 48 * (i - 1) / 256, start + 48 * i / 256,
              a + (b - a) * (i - 1) / 256, a + (b - a) * i / 256);
          }
          expect(fast).toBeCloseTo(slow, 7);
        }
      }
    }
  });
  it('allows uneven pressure without lifting either end of the blade', () => {
    let tilt = 0;
    for (let y = 0; y < 1250; y += 5) {
      const next = bladeTilt(tilt, y, y + 5, y % 200 < 100 ? 0 : 600);
      expect(Math.abs(next - tilt)).toBeLessThanOrEqual(5);
      expect(Math.abs(next)).toBeLessThanOrEqual(56);
      tilt = next;
    }
    expect(1250 - tilt).toBe(1250);
    expect(1250 + tilt).toBe(1250);
  });
  it('keeps untouched bubbles still, compresses on contact and vents to the nearest side', () => {
    for (const x of [90, 510]) {
      const bubble = { x, y: 460, r: 22 };
      expect(bubblePosition(bubble, 200, 25)).toMatchObject(bubble);
      const pushed = bubblePosition(bubble, 500, 0);
      expect(pushed.compression).toBe(1);
      expect(Math.abs(pushed.x - 300)).toBeGreaterThan(210);
      expect(bubblePosition(bubble, 760, -26).r).toBe(0);
    }
    expect(bubblePosition({ x: 300, y: 1130, r: 6 }, 1250, 0).r).toBe(0);
  });
  it('keeps all four compositions clear of the lens and inside the case', () => {
    // The wreath has one camera-side sticker, a central motif and ten satellites.
    expect([0, 1, 2, 3].map((i) => layout(i).length)).toEqual([13, 12, 7, 8]);
    for (const style of [0, 1, 2, 3])
      for (const { x, y, r } of layout(style)) {
        expect(Math.min(x, 600 - x, y, 1200 - y)).toBeGreaterThan(r);
        expect(x - r > 280 || y - r > 290).toBe(true);
      }
  });
  it('rejects desk and camera hits but accepts the screen under the lens position', () => {
    expect(onSurface(0, { x: 120, y: 120 })).toBe(false);
    expect(onSurface(1, { x: 120, y: 120 })).toBe(true);
    expect(onSurface(1, { x: -20, y: 800 })).toBe(false);
    expect(onSurface(2, { x: 60, y: 220 })).toBe(false);
    expect(onSurface(2, { x: 300, y: 600 })).toBe(true);
  });
  it('counts only the travelled portion between the rails at any sample rate', () => {
    for (const direction of [-1, 1]) {
      const sample = (t: number) => ({ x: 300 + direction * (1000 * t - 500), y: t * 500 });
      for (const steps of [1, 2, 7, 60]) {
        let front = 0;
        for (let i = 0; i < steps; i++)
          front = pushFilm(front, sample(i / steps), sample((i + 1) / steps));
        expect(front).toBeCloseTo(300);
      }
    }
    expect(pushFilm(0, { x: -5, y: 0 }, { x: -5, y: 200 })).toBe(0);
    expect(pushFilm(0, { x: 600, y: 0 }, { x: 600, y: 200 })).toBe(200);
  });
  it('moves only for downward strokes on glass and clamps at the edge', () => {
    const start = { x: 300, y: 350 };
    expect(pushFilm(0, start, start)).toBe(0);
    expect(pushFilm(110, start, { x: 300, y: 10 })).toBe(110);
    expect(pushFilm(110, start, { x: 640, y: 500 })).toBeCloseTo(110 + 150 * 300 / 340);
    expect(pushFilm(110, start, { x: 300, y: 500 })).toBe(260);
    expect(pushFilm(1200, start, { x: 300, y: 500 })).toBe(1250);
  });
});
