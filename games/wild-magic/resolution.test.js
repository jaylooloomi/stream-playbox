import { beforeEach, afterEach, vi, it, expect } from "vitest";
import { resolutionController } from "./resolution";
beforeEach(() => {
  vi.stubGlobal("innerWidth", 1920);
  vi.stubGlobal("innerHeight", 1080);
  vi.stubGlobal("devicePixelRatio", 1);
});
afterEach(() => vi.unstubAllGlobals());
function run(native = false) {
  let ratio;
  const renderer = {
    setPixelRatio(n) {
      ratio = n;
    },
    getPixelRatio() {
      return ratio;
    },
  };
  const control = resolutionController(renderer, native);
  control.reset();
  function sample(ms, n) {
    for (let i = 0; i < n; i++) control.frame(ms);
  }
  return { control, sample, ratio: () => ratio };
}
it("needs sustained overload before dropping detail and waits for sustained recovery", () => {
  const { control, sample, ratio } = run();
  sample(60, 50);
  const base = ratio();
  expect(control.low).toBe(false);
  sample(60, 25);
  expect(control.low).toBe(true);
  expect(ratio()).toBeLessThan(base);
  sample(20, 225);
  expect(control.low).toBe(true);
  sample(20, 75);
  expect(control.low).toBe(false);
  expect(ratio()).toBe(base);
  sample(16, 940);
  expect(ratio()).toBeGreaterThan(base);
  sample(16, 8000);
  expect(ratio()).toBe(1);
});
it("backs off repeated failed upgrades and forgets failures after stable play", () => {
  const { control, sample } = run();
  sample(60, 75);
  for (const windows of [4, 8, 16, 32, 32]) {
    sample(20, 75 * (windows - 1));
    expect(control.low).toBe(true);
    sample(20, 75);
    expect(control.low).toBe(false);
    sample(60, 50);
    expect(control.low).toBe(true);
  }
  sample(20, 75 * (32 + 10));
  sample(60, 50);
  expect(control.low).toBe(true);
  sample(20, 300);
  expect(control.low).toBe(false);
});
it("responds to sustained 30 FPS on a small viewport without flickering around 40 FPS", () => {
  vi.stubGlobal("innerWidth", 960);
  vi.stubGlobal("innerHeight", 540);
  const { control, sample, ratio } = run();
  sample(33, 46);
  expect(control.low).toBe(false);
  sample(16, 95);
  sample(33, 46);
  expect(control.low).toBe(false);
  sample(33, 46);
  expect(control.low).toBe(true);
  expect(ratio() * 960).toBeCloseTo(800);
  sample(22, 69 * 6);
  expect(control.low).toBe(true);
  sample(16, 94 * 4);
  expect(control.low).toBe(false);
  expect(ratio()).toBe(1);
});
it("caps the overloaded buffer on 4K displays and resets on resize", () => {
  vi.stubGlobal("innerWidth", 3840);
  vi.stubGlobal("innerHeight", 2160);
  const { control, sample, ratio } = run();
  expect(ratio() * 3840).toBe(1920);
  expect(run(true).ratio()).toBe(1);
  sample(60, 100);
  expect(control.low).toBe(true);
  expect(ratio() * 3840).toBe(960);
  sample(20, 300);
  expect(ratio() * 3840).toBe(1280);
  vi.stubGlobal("innerWidth", 960);
  vi.stubGlobal("innerHeight", 540);
  control.reset();
  expect(ratio()).toBe(1);
  sample(60, 100);
  expect(ratio() * 960).toBeCloseTo(800);
});
it("does not lower quality for suspension gaps, a single hiccup or native mode", () => {
  const { control, sample, ratio } = run();
  sample(2000, 6);
  sample(300, 1);
  sample(16, 300);
  expect(control.low).toBe(false);
  expect(ratio()).toBe(1);
  const fixed = run(true);
  fixed.sample(70, 500);
  expect(fixed.ratio()).toBe(1);
  expect(fixed.control.low).toBe(false);
});
