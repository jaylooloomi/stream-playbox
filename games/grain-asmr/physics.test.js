import { beforeAll, expect, it } from "vitest";
import {
  makeTray,
  initPhysics,
  scoreGrain,
  separateSticks,
  settle,
  stepTray,
} from "./physics.js";

beforeAll(initPhysics);
it.each([-1, 1])(
  "slides trapped corn on its own side of the tip (%i)",
  (side) => {
    const tray = makeTray();
    try {
      const size = [0.13, 0.11, 0.08];
      const body = tray.add(1, size, [-0.16, side * 0.04, 0.08], 0);
      const tip = tray.tips[0];
      tip.setTranslation({ x: -0.16, y: 0, z: 0.12 }, true);
      tip.setRotation(
        { x: -Math.sin(0.17), y: 0, z: 0, w: Math.cos(0.17) },
        true,
      );
      tray.world.propagateModifiedBodyPositionsToColliders();
      const overlap = () =>
        tip.collider(0).contactCollider(body.collider(0), 0);
      expect(overlap().distance).toBeLessThan(0);
      separateSticks(tray, [{ body, size }], {
        x: 0,
        y: 0,
        z: 0.12,
        gap: 0.16,
      });
      expect(overlap()).toBeNull();
      expect(body.translation().y * side).toBeGreaterThan(0);
      expect(body.translation().z).toBeGreaterThan(0.079);
    } finally {
      tray.world.free();
    }
  },
);
it.each([
  [0, [0.112, 0.039, 0.036]],
  [1, [0.117, 0.096, 0.071]],
])("pushes kind %i into a second grain through contact", (kind, size) => {
  const { world, tips, add } = makeTray();
  try {
    const a = add(kind, size, [0, 0, 0.12], 0);
    const b = add(kind, size, [0.29, 0, 0.12], 0);
    const tip = tips[0];
    tip.setTranslation({ x: -0.5, y: 0, z: 0.054 }, true);
    for (let i = 0; i < 45; i++) world.step();
    expect(b.translation().x).toBeCloseTo(0.29, 2);
    for (let i = 1; i <= 35; i++) {
      tip.setNextKinematicTranslation({ x: -0.5 + i * 0.016, y: 0, z: 0.054 });
      world.step();
    }
    expect(a.translation().x).toBeGreaterThan(0.13);
    expect(b.translation().x).toBeGreaterThan(0.34);
    for (let i = 0; i < 90; i++) world.step();
    expect(b.translation().z).toBeGreaterThan(0.025);
    expect(b.translation().z).toBeLessThan(0.15);
  } finally {
    world.free();
  }
});
it("scores only grains inside the two target zones", () => {
  expect(scoreGrain(0, -1, -1)).toBe(2);
  expect(scoreGrain(1, 1, -1)).toBe(2);
  expect(scoreGrain(1, -1, -1)).toBe(-1);
  expect(scoreGrain(0, 1, -1)).toBe(-1);
  expect(scoreGrain(1, 0, -1)).toBe(0);
  expect(scoreGrain(0, -1, 1)).toBe(0);
});

it('lets a resting pile go still, then wakes a grain that is pushed', () => {
  const tray = makeTray();
  try {
    const particles = Array.from({ length: 60 }, (_, i) => ({
      body: tray.add(
        0,
        [0.112, 0.039, 0.036],
        [((i % 10) - 4.5) * 0.28, 1 + Math.floor(i / 10) * 0.28, 0.1 + (i % 3) * 0.1],
        i * 1.7,
      ),
    }));
    const run = (steps) => {
      for (let i = 0; i < steps; i++) {
        stepTray(tray);
        settle(tray, particles);
      }
    };
    const where = () => particles.map((p) => ({ ...p.body.translation() }));
    run(270);
    const before = where();
    run(900);
    const drift = where().map((q, i) => Math.hypot(q.x - before[i].x, q.y - before[i].y));
    expect(Math.max(...drift)).toBeLessThan(0.03);
    // Stillness must never cost support: nothing may sink into the table.
    expect(Math.min(...where().map((q) => q.z))).toBeGreaterThan(0.03);

    const b = particles[0].body.translation();
    const x = b.x;
    const tip = tray.tips[0];
    tip.setTranslation({ x: x - 0.3, y: b.y, z: 0.054 }, true);
    for (let i = 1; i <= 30; i++) {
      tip.setNextKinematicTranslation({ x: x - 0.3 + i * 0.016, y: b.y, z: 0.054 });
      run(1);
    }
    expect(particles[0].body.translation().x).toBeGreaterThan(x + 0.05);
  } finally {
    tray.world.free();
  }
});
