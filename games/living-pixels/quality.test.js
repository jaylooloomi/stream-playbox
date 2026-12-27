import { expect, it } from "vitest";
import { qualityMonitor } from "./quality.js";

it("restores the smooth cap only on a stable night boundary and backs off on relapse", () => {
  const sample = qualityMonitor();
  function run(seconds, fps) {
    for (let i = 0; i < seconds * fps; i++) sample(1 / fps);
  }
  run(5, 20);
  run(24, 60);
  expect(sample(0, true)).toBe(2);
  run(4, 45);
  run(12, 60);
  expect(sample(0, true)).toBe(2);
  run(22, 60);
  expect(sample(0)).toBe(2);
  expect(sample(0, true)).toBe(1);
  run(4, 40);
  run(36, 60);
  expect(sample(0, true)).toBe(2);
  run(28, 60);
  expect(sample(0, true)).toBe(1);
  run(130, 60);
  expect(sample(0, true)).toBe(1);
});

it("recognizes sustained 20-30 fps even when no frame exceeds 50 ms", () => {
  const sample = qualityMonitor();
  for (let i = 0; i < 50; i++) sample(i % 2 ? 0.05 : 1 / 30);
  expect(sample(0)).toBe(1);
  for (let i = 0; i < 125; i++) sample(1 / 60);
  expect(sample(0)).toBe(1);
  for (let i = 0; i < 180; i++) sample(1 / 40);
  expect(sample(0)).toBe(2);
});

it("keeps detail through a short stall, a pause and normal refresh jitter", () => {
  const sample = qualityMonitor();
  sample(1);
  for (let i = 0; i < 400; i++) {
    sample(0);
    expect(sample(i % 3 ? 1 / 60 : 1 / 30)).toBe(0);
  }
});
