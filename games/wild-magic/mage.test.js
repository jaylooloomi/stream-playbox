import { it, expect } from "vitest";
import { footPose, advanceStride } from "./mage";
it.each([3, 6, 8])(
  "plants each boot during ground contact at speed %i",
  (speed) => {
    const distance = Math.max(1.15, speed / 3.1);
    for (let i = 0; i < 100; i++) {
      const phase = i / 100;
      const { hip, knee, ankle } = footPose(phase, speed, 1);
      const z = -0.285 * (Math.sin(hip) + Math.sin(hip + knee));
      const y = 0.514 - 0.285 * (Math.cos(hip) + Math.cos(hip + knee));
      expect(hip + knee + ankle).toBeCloseTo(0);
      expect(y).toBeGreaterThan(-0.000001);
      if (phase * distance <= 0.45) {
        expect(y).toBeCloseTo(0, 6);
        expect(z + phase * distance).toBeCloseTo(0.225, 6);
      }
    }
  },
);
it("keeps both feet still while gliding", () => {
  const start = footPose(0.1, 8, 0),
    end = footPose(0.9, 8, 0);
  expect(start.forward).toBeCloseTo(0, 6);
  for (const key of Object.keys(start))
    expect(start[key]).toBeCloseTo(end[key], 6);
});
it.each([30, 60, 120])(
  "keeps near-ground motion below 0.1 m/s and alternates audible contacts at %i FPS",
  (fps) => {
    for (const speed of [3, 6, 8]) {
      let stride = 0,
        previous,
        drift = 0,
        samples = 0;
      const events = [];
      for (let i = 0; i < fps * 2; i++) {
        const step = advanceStride(stride, 1 / fps, speed, false);
        stride = step.stride;
        if (step.foot) events.push(step.foot);
        const { hip, knee, forward } = footPose(stride, speed, 1);
        const z = -0.285 * (Math.sin(hip) + Math.sin(hip + knee));
        const y = 0.514 - 0.285 * (Math.cos(hip) + Math.cos(hip + knee));
        expect(z).toBeCloseTo(forward, 6);
        if (previous && previous.y < 0.03 && y < 0.03) {
          drift += Math.abs((z - previous.z) * fps + speed);
          samples++;
        }
        previous = { y, z };
      }
      expect(samples).toBeGreaterThan(0);
      expect(drift / samples).toBeLessThan(0.1);
      expect(events.length).toBe(Math.floor(4 * Math.min(3.1, speed / 1.15)));
      expect(events.every((side, i) => side === (i % 2 ? -1 : 1))).toBe(true);
    }
  },
);
it("suppresses contacts while gliding and at rest", () => {
  expect(advanceStride(0.49, 0.05, 8, true).foot).toBe(0);
  expect(advanceStride(0.49, 0.05, 0, false).foot).toBe(0);
});
