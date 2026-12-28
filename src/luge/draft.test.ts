import { it, expect } from "vitest";
import { wake, draft, draftLabel } from "./draft";
import { routes } from "./race";
function fixture() {
  const cars = [0, 1].map((i) => ({
    i,
    x: 0,
    s: 63 + i * 6,
    v: 20,
    target: 0,
    next: 1,
    steering: 0,
    place: 0,
  }));
  const wakes = cars.map(wake);
  function run(count: number) {
    for (let j = 0; j < count; j++) draft(cars, wakes, routes(2));
  }
  return { cars, wakes, run };
}
it("requires a sustained tow, clear lateral space and a cooldown", () => {
  const { cars, wakes, run } = fixture();
  run(58);
  expect(wakes[0].ready).toBe(0);
  run(4);
  expect(wakes[0].ready).toBeGreaterThan(0);
  cars[0].x = 1.6;
  run(1);
  expect(cars[0].v).toBe(25);
  expect(wakes[0].cooldown).toBe(5);
  cars[0].x = 0;
  run(200);
  expect(wakes[0].charge).toBe(0);
});
it("does not tow across forks or after the front rider finishes", () => {
  const { cars, wakes, run } = fixture();
  cars[0].s = 170;
  cars[1].s = 174;
  cars[0].x = -0.5;
  cars[1].x = 0.5;
  run(100);
  expect(wakes[0].charge).toBe(0);
  cars[1].x = -0.5;
  cars[1].place = 1;
  run(100);
  expect(wakes[0].charge).toBe(0);
});
it("hides the cue when the leading car escapes and expires without a boost", () => {
  const { cars, wakes, run } = fixture();
  run(65);
  expect(draftLabel(wakes[0], true)).toContain("移出");
  cars[1].s += 20;
  run(1);
  expect(draftLabel(wakes[0], true)).toBe("");
  run(220);
  expect(wakes[0].ready).toBe(0);
  expect(cars[0].v).toBe(20);
});
