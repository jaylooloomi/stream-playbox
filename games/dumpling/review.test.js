import { it, expect } from "vitest";
import {
  summarize,
  completePiece,
  advice,
  practiceCode,
  shuffleCode,
  readStamps,
  recipeId,
} from "./review.js";
import { orderFor } from "./order.js";

it("changes the opening flavor without losing a shareable four-piece order", () => {
  for (const original of ["R100761", "123456"]) {
    let last;
    for (const roll of [0, 0, 0.999999, 0.999999]) {
      const code = shuffleCode(original, last, () => roll);
      expect(code).toMatch(/^R[0-9]{6}$/);
      const order = orderFor(code);
      expect(order.some(item => item.rolled)).toBe(true);
      expect(order[0].flavor).not.toBe(orderFor(original)[0].flavor);
      if (last) expect(order[0].flavor).not.toBe(orderFor(last)[0].flavor);
      last = code;
    }
  }
});

it("serves all six flavors in two plates with a new flavor first", () => {
  for (const original of [null, "R100761", "123456"]) {
    let last = original;
    for (let i = 0; i < 100; i++) {
      const code = shuffleCode(original, last, () => i / 100);
      const flavors = orderFor(code).map(item => item.flavor);
      if (last) {
        const previous = orderFor(last).map(item => item.flavor);
        expect(previous).not.toContain(flavors[0]);
        expect(new Set([...previous, ...flavors]).size).toBe(6);
      }
      last = code;
    }
  }
});

it("awards exactly one stamp for each distinct perfect dumpling", () => {
  const order = orderFor("123456");
  const attempts = [100, 100, 100, 70, 20, 70, 70, 70, 70, 100, 100, 100].map(
    (points) => ({ points }),
  );
  const stamps = new Set();
  const play = () => summarize(order.map((item, index) =>
    completePiece(item, attempts.slice(index * 3, index * 3 + 3), stamps),
  ));
  const first = play();
  expect(first.weakest).toBe(1);
  expect(first.rows.map((row) => row.score)).toEqual([300, 160, 210, 300]);
  expect(first.added).toBe(2);
  const again = play();
  expect(again.added).toBe(0);
  expect(stamps).toEqual(
    new Set([recipeId(order[0]), recipeId(order[3])]),
  );
});
it("awards a perfect first piece immediately and counts only fresh stamps", () => {
  const item = orderFor("R123456")[0];
  const stamps = new Set();
  const steps = Array.from({ length: 3 }, () => ({ points: 100 }));
  expect(completePiece(item, steps.slice(1), stamps).fresh).toBe(false);
  expect(stamps.size).toBe(0);
  const first = completePiece(item, steps, stamps);
  expect(stamps.has(recipeId(item))).toBe(true);
  const repeat = completePiece(item, steps, stamps);
  expect(repeat.fresh).toBe(false);
  expect(summarize([first, repeat]).added).toBe(1);
});
it("puts every selected recipe first in a replayable order", () => {
  for (let id = 0; id < 18; id++) {
    const code = practiceCode(id, () => 0.23);
    expect(code).toMatch(/^R?\d{6}$/);
    expect(recipeId(orderFor(code)[0])).toBe(id);
  }
});
it("ignores invalid or duplicated stamps", () => {
  expect(readStamps("broken")).toEqual(new Set());
  expect(readStamps("[0,2,2,18,-3,4.3,null]")).toEqual(new Set([0, 2]));
});
it("gives directional advice for the least accurate gesture", () => {
  const steps = [
    { points: 70 },
    { points: 20, gesture: true, delta: -0.3 },
    { points: 100 },
  ];
  expect(advice(steps)).toContain("滑遠");
  steps[1].delta = 0.3;
  expect(advice(steps)).toContain("少滑");
});

it("distinguishes rolling distance from hold duration on release", () => {
  const last = { points: 20, delta: -0.2, gesture: true };
  const steps = [{ points: 100 }, { points: 100 }, last];
  expect(advice(steps)).toContain("多按");
  last.rolled = true;
  expect(advice(steps)).toContain("多搓");
  last.delta = 0.2;
  expect(advice(steps)).toContain("早點放開");
});
