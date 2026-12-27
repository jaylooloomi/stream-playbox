import { expect, it } from "vitest";
import { RaceTiming } from "./timing";

it("excludes paused and hidden intervals without masking long frames", () => {
  const timing = new RaceTiming();
  timing.frame(20);
  expect(timing.summary()).toBe("等待取樣");
  timing.frame(40);
  timing.interrupt();
  timing.frame(10040);
  timing.frame(10220);
  expect(timing.summary()).toBe("10.0 FPS · P95 180.0 ms · 停頓 1");
});

it("uses the 95th percentile rank and counts only stalls over 150 ms", () => {
  const timing = new RaceTiming();
  for (let i = 0; i < 20; i++) timing.frame(i * 10);
  timing.frame(340);
  expect(timing.summary()).toBe("58.8 FPS · P95 10.0 ms · 停頓 0");
});
