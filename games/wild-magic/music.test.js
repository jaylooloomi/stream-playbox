import { it, expect } from "vitest";
import { soundtrack, tracks } from "./music";
import { statSync } from "node:fs";
import { resolve } from "node:path";
const roam = {
  auto: true,
  idle: 0,
  time: 0,
  night: false,
  chasing: false,
  inside: false,
};
it("opens with the selected main theme and rotates during unattended tours", () => {
  expect(
    [-0.01, 0, 59, 60, 120, 180, 240].map((time) =>
      soundtrack({ ...roam, time }),
    ),
  ).toEqual(["bloom", "bloom", "bloom", "meadow", "bloom", "mist", "bloom"]);
});
it("selects a quiet bed after resting and prioritizes active scenes", () => {
  const quest = { ...roam, auto: false };
  expect(soundtrack(quest)).toBe("meadow");
  expect(soundtrack({ ...quest, idle: 12 })).toBe("mist");
  expect(soundtrack({ ...quest, night: true, nightAge: 1 })).toBe("stars");
  expect(soundtrack({ ...quest, night: true, nightAge: 16 })).toBe("mist");
  expect(soundtrack({ ...quest, chasing: true, night: true })).toBe("fox");
  expect(soundtrack({ ...quest, chasing: true, inside: true })).toBe("tower");
});
it("ships the five scene tracks and the ambient track", () => {
  expect(Object.keys(tracks)).toHaveLength(6);
  for (const id of Object.keys(tracks))
    expect(
      statSync(
        resolve(__dirname, "../../public/wild-magic/music/" + id + ".mp3"),
      ).size,
    ).toBeGreaterThan(0);
});
