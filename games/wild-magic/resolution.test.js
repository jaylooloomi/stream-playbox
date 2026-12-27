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
