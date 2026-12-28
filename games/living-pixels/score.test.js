import { it, expect } from "vitest";
import { cue, tracks } from "./score.js";
import { statSync } from "node:fs";
it("routes exploration, snow, rescue, finale and workshop by priority", () => {
  const state = {};
  expect(cue(state)).toBe(0);
  for (const [key, id] of [
    ["snow", 4],
    ["rescue", 1],
    ["festival", 3],
    ["editing", 2],
  ]) {
    state[key] = true;
    expect(cue(state)).toBe(id);
  }
});
it("ships five cues and a river bed", () => {
  expect(tracks.length).toBe(6);
  tracks.forEach((_, i) =>
    expect(
      statSync("public/glyph-music/" + (i + 1) + ".mp3").size,
    ).toBeGreaterThan(600000),
  );
});
