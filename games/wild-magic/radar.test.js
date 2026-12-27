import { it, expect } from "vitest";
import { radarTarget, radarBearing, radarAlternate } from "./radar";

it("pairs only nearby fixed landmarks and habitats, excluding live cues", () => {
  const lake = { x: 0, z: 0 };
  const shrine = { x: 4, z: 0 };
  const tower = { x: -4.01, z: 0 };
  const sites = [lake, shrine, tower];
  expect(radarAlternate(shrine, sites, 1)).toBe(lake);
  expect(radarAlternate(lake, sites, 1)).toBe(shrine);
  expect(radarAlternate(tower, sites, 1)).toBeNull();
  expect(radarAlternate({ ...shrine }, sites, 1)).toBeNull();
  expect(radarAlternate(shrine, sites, 0)).toBeNull();
});

it("matches the eight radar sectors and their spoken directions", () => {
  const directions = [
    "前方",
    "右前方",
    "右方",
    "右後方",
    "後方",
    "左後方",
    "左方",
    "左前方",
  ];
  directions.forEach((name, i) => {
    for (const offset of [-0.38, 0, 0.38]) {
      const angle = (i * Math.PI) / 4 + offset;
      expect(radarBearing(Math.sin(angle), -Math.cos(angle))).toEqual([
        "↑↗→↘↓↙←↖"[i],
        name,
      ]);
    }
  });
});

it("keeps tower and shrine selection aligned after a camera turn", () => {
  const tower = { x: 0, z: 26 };
  const garden = { ...tower };
  expect(radarTarget(60, 102.9, 0, [garden, tower])).toBe(tower);
  const shrine = { x: 0, z: 14 };
  const sites = [tower, shrine];
  for (const angle of [0, Math.PI / 2, -2.7, 8]) {
    const tap = (r) =>
      radarTarget(
        60 - r * Math.sin(angle),
        60 + r * Math.cos(angle),
        angle,
        sites,
      );
    expect(tap(43)).toBe(tower);
    expect(tap(23)).toBe(shrine);
    expect(tap(0)).toBeNull();
  }
});
