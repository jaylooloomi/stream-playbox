import { expect, it } from "vitest";
import { qualityMonitor } from "./quality.js";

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
