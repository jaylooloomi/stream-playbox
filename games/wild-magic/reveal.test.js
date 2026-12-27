import { expect, it } from "vitest";
import { openingShot, revealShot } from "./reveal.js";

it("widens for a new habitat and always hands the camera back", () => {
  expect(revealShot(-10)).toBe(0);
  expect(revealShot(0)).toBe(0);
  expect(revealShot(1.2)).toBe(1);
  expect(revealShot(3.6)).toBe(0);
  let last = 0;
  for (let t = 0; t < 4; t += 1 / 60) {
    expect(Math.abs(revealShot(t) - last)).toBeLessThan(0.05);
    last = revealShot(t);
  }
});
it("lands the opening shot on the player's camera", () => {
  expect(openingShot(0)).toBe(1);
  expect(openingShot(4.6)).toBe(0);
  expect(openingShot(99)).toBe(0);
});
