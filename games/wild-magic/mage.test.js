import { it, expect } from "vitest";
import { footPose } from "./mage";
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
