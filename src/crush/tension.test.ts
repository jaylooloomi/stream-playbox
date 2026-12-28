import { describe, expect, it, vi } from 'vitest';
import * as T from 'three';
import { createProp, recipes } from './props';
import { sample } from './import';
import { profiles, stroke, timing } from './motion';
import { Feed, axis, axle, channel, cut, tooth } from './feed';
import { foldX } from './surface';

vi.mock('./sound', () => ({ impact: vi.fn() }));

describe('material-specific pressure cycles', () => {
  const heroes = recipes.filter((r) => r[4]);
  it('keeps the five effects on existing objects', () => {
    expect(heroes.map((r) => r[4]).sort()).toEqual(
      Object.keys(profiles).sort(),
    );
    expect(recipes.length).toBe(50);
  });
  for (const [name, kind, , , hero] of heroes)
    it(name + ' reaches four stages in order, releases and resets', () => {
      for (const seed of [0, 0.5, 0.999]) {
        const h = 2.2;
        const { contact, resist, limit, critical, end } = timing(
          h,
          kind,
          seed,
          hero,
        );
        const at = (time: number) => stroke(time, h, kind, seed, hero);
        const frames = [contact, resist, limit, critical].map(at);
        expect(frames.map((f) => f.phase)).toEqual([0, 1, 2, 3]);
        expect(at(critical - 0.01).load).toBeGreaterThan(at(limit).load);
        expect(at(critical - 0.01).broken).toBe(false);
        expect(at(end).load).toBeLessThan(at(critical - 0.01).load * 0.25);
        expect(at(end).broken).toBe(!['phone', 'can'].includes(hero!));
        expect(at(end + 2.5).gap).toBeCloseTo(3.35);
        expect(at(end + 2.5).complete).toBe(true);
        for (let t = 0; t < end; t += 1 / 60) {
          const f = at(t);
          if (
            f.gap < 0 ||
            f.gap > 3.351 ||
            f.load < 0 ||
            f.load > 1 ||
            !Number.isFinite(f.compression)
          )
            throw Error('invalid stroke');
        }
      }
    });
  it('leaves the phone straight when screen damage starts', () => {
    expect(foldX(0.5, profiles.phone[4] * 0.26)).toBe(0);
    expect(foldX(0.5, profiles.phone[4] * 0.9)).toBeGreaterThan(0.2);
    expect(foldX(0, 0.7)).toBeCloseTo(0);
  });
});

describe('twin rotor feed', () => {
  it('limits the incoming mesh to a tangent outside both shafts', () => {
    // The convex half planes also contain the edges between samples.
    expect((axis - 0.4) / Math.hypot(1, 0.8)).toBeGreaterThan(axle);
    for (let i = 0; i < 250; i++) {
      const y = cut + i / 100;
      expect(channel(y)).toBeLessThanOrEqual(0.4 + 0.8 * (y - cut) + 1e-9);
      expect(Math.hypot(y - cut, axis - channel(y))).toBeGreaterThanOrEqual(
        tooth,
      );
    }
  });
  it.each([0, 14, 32, 33, 39])(
    'pulls, hesitates and ejects every sample for recipe %i',
    (i) => {
      const g = createProp(i);
      const { height, points } = sample(g);
      const src = new Float32Array(g.attributes.position.array);
      const m = new T.Mesh(g);
      m.rotation.y = 0.13;
      const chips = new T.InstancedMesh(
        new T.DodecahedronGeometry(0.14),
        new T.MeshBasicMaterial(),
        729,
      );
      const feed = new Feed();
      const phases = new Set<string>();
      let complete = false;
      for (let tick = 0; tick < 480; tick++) {
        const state = feed.update(
          m,
          src,
          height,
          points,
          chips,
          recipes[i][1],
          0.57,
          true,
        );
        phases.add(state.phase);
        if (state.failed) throw Error('jam');
        if (state.complete) {
          complete = true;
          break;
        }
      }
      expect(complete).toBeTruthy();
      expect(phases).toEqual(new Set(['進料', '咬入', '拉扯', '卡頓', '吞入']));
      expect(feed.violations).toBe(0);
      expect(feed.ejected).toBe(points.length);
      feed.reset();
      expect(feed.count).toBe(0);
      expect(feed.released.every((t) => t === 0)).toBe(true);
    },
  );
});
