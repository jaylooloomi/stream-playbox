import { describe, expect, it } from "vitest";
import { makeRandom, nextSeed } from "./night.js";
import { createFestival } from "./festival.js";
import * as T from "three";

describe("Glyph Harbor", () => {
  it("replays a night independently of player planting and changes climate every night", () => {
    let seed = 12345;
    const climates = new Set();
    for (let i = 0; i < 500; i++) {
      const first = makeRandom(seed),
        replay = makeRandom(seed);
      expect(Array.from({ length: 20 }, first)).toEqual(
        Array.from({ length: 20 }, replay),
      );
      first();
      const next = nextSeed(seed);
      climates.add(next & 3);
      expect(next & 3).not.toBe(seed & 3);
      expect(next % 3).not.toBe(seed % 3);
      seed = next;
    }
    expect(climates.size).toBe(4);
  });
  it("respects the last planted finale and retains all weather/show combinations", () => {
    for (const initial of [0, 16, 1729, 0xffffffff]) {
      const combinations = new Set();
      const visited = new Set();
      const recent = [];
      let seed = initial;
      for (let i = 0; i < 1000; i++) {
        combinations.add(seed % 12);
        visited.add(seed);
        recent.push(seed % 3);
        if (recent.length > 4) recent.shift();
        if (recent.length === 4 && new Set(recent).size !== 3)
          throw Error(JSON.stringify({ seed, recent }));
        for (let ending = 0; ending < 3; ending++) {
          const next = nextSeed(seed, ending);
          if (next !== (next >>> 0) || next % 3 === ending || (next & 3) === (seed & 3))
            throw Error(JSON.stringify({ seed, ending, next }));
        }
        seed = nextSeed(seed);
      }
      expect(visited.size).toBe(1000);
      expect(combinations.size).toBe(12);
    }
  });
  it("keeps 25 planted trees and each finale inside one instance buffer", () => {
    const scene = new T.Scene(),
      draw = createFestival(scene);
    const trees = Array.from({ length: 25 }, () => new T.Group());
    const batch = scene.children[0];
    for (const kind of [0, 1, 2]) {
      trees.forEach((t) => (t.userData = { kind, born: 0 }));
      for (const win of [0, 1]) {
        draw(trees, 3, win, new T.Vector3(), kind);
        expect(batch.count).toBeGreaterThan(0);
        expect(batch.count).toBeLessThanOrEqual(batch.instanceMatrix.count);
        expect(batch.instanceMatrix.array.every(Number.isFinite)).toBe(true);
      }
    }
    draw([], 4, 0, new T.Vector3(), 0);
    expect(batch.count).toBe(0);
  });
});
