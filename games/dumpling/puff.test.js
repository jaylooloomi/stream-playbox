import { expect, test } from "vitest";
import { bounce, flight } from "./puff.js";

test("flour leaves the dough, never sinks through the board and fades out", () => {
  let last = 0;
  for (let age = 0; age <= 0.75; age += 0.025) {
    const { out, up, fade } = flight({ out: 3, up: 2 }, age);
    expect(out).toBeGreaterThanOrEqual(last);
    expect(up).toBeGreaterThanOrEqual(0);
    expect(fade).toBeGreaterThanOrEqual(0);
    last = out;
  }
  expect(flight({ out: 3, up: 2 }, 0.75).fade).toBe(0);
});

test("the dough dips first, keeps its volume and comes to rest", () => {
  expect(bounce(0, 0.1).y).toBeCloseTo(0.9);
  for (const age of [0, 0.1, 0.3]) {
    const { y, side } = bounce(age, 0.1);
    expect(y * side * side).toBeCloseTo(1);
  }
  expect(bounce(0.75, 0.1).y).toBeCloseTo(1, 2);
});
