import { it, expect } from "vitest";
import { themeFor, readMix } from "./radio";
it("keeps valid silence settings and rejects malformed preferences independently", () => {
  const defaults = {
    song: -1,
    music: 38,
    lake: 12,
    muted: false,
    stopped: false,
  };
  for (const raw of [null, "null", "{", "false", "[]"])
    expect(readMix(raw)).toEqual(defaults);
  expect(
    readMix(
      JSON.stringify({
        song: 5,
        music: 0,
        lake: -1,
        muted: true,
        stopped: "yes",
      }),
    ),
  ).toEqual({ ...defaults, music: 0, muted: true });
  const valid = { song: 4, music: 100, lake: 0, muted: true, stopped: true };
  expect(readMix(JSON.stringify(valid))).toEqual(valid);
});
it("selects the five themes and gives challenge music priority over weather", () => {
  expect(themeFor(0, "forest", false)).toBe(0);
  expect(themeFor(0, "spiral", false)).toBe(1);
  expect(themeFor(2, "spiral", false)).toBe(2);
  expect(themeFor(1, "wave", false)).toBe(3);
  for (const sky of [0, 1, 2]) expect(themeFor(sky, "spiral", true)).toBe(4);
});
