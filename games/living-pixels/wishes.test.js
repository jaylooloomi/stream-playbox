import { it, expect, vi, afterEach } from "vitest";
import * as T from "three";
import { requests, match, visitPoint, residentTarget } from "./wishes.js";
import { blank, change } from "./plan.js";
import { createNeighbors } from "./neighbors.js";

afterEach(() => vi.unstubAllGlobals());

it("requires neighboring plots in one row and accepts both orders", () => {
  for (let seed = 0; seed < 50; seed++) {
    const residents = requests(seed);
    expect(new Set(residents.map((p) => p.wish)).size).toBe(8);
    expect(requests(seed).map((p) => p.wish)).toEqual(
      residents.map((p) => p.wish),
    );
    for (const p of residents) {
      const [a, b] = p.pair,
        i = p.row * 3;
      const plan = change(change(blank, i, a), i + 2, b);
      expect(match(plan, p)).toBe(-1);
      expect(visitPoint(p, plan)).toBeNull();
      const ready = change(plan, i + 1, a);
      expect(match(ready, p)).toBe(i + 1);
      expect(match(change(plan, i + 1, b), p)).toBe(i);
      const { x, z } = visitPoint(p, ready);
      const seat = residentTarget(p, ready, 0);
      expect(Math.hypot(x - seat.x, z - seat.z)).toBeLessThan(2.65);
      expect(Math.abs(z)).toBeGreaterThan(2);
    }
  }
});

it("only manual visits earn floating lights and all eight survive a new night", () => {
  const store = new Map(),
    hint = {};
  vi.stubGlobal("localStorage", {
    getItem: (k) => store.get(k),
    setItem: (k, v) => store.set(k, v),
  });
  vi.stubGlobal("document", { getElementById: () => hint });
  const scene = new T.Scene(),
    town = createNeighbors(scene);
  const plan = requests(18)
    .map((p) => p.pair.join("") + "0")
    .join("");
  town.reset(18);
  const [people, lanterns] = scene.children;
  let t = 0;
  for (let i = 0; i < 8; i++) {
    const spot = town.request(i, plan).visit;
    for (let j = 0; j < 60; j++)
      town.update(plan, spot, (t += 0.1), 0.1, false, false, false);
    expect(lanterns.count).toBe(i * 7);
    town.update(plan, spot, (t += 0.1), 0.1, true, false, true);
    expect(lanterns.count).toBe(i * 7);
    town.update(plan, spot, (t += 0.1), 0.1, true, false, false);
    expect(lanterns.count).toBe((i + 1) * 7);
    expect(people.count).toBeLessThanOrEqual(people.instanceMatrix.count);
    expect(people.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  }
  town.reset(19);
  town.update(blank, { x: 0, z: 0 }, t, 0.1, false, false, false);
  expect(lanterns.count).toBe(56);
  expect(lanterns.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  expect(town.request(1, blank).friends).toBe(8);
});
