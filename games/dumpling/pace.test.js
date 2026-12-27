import { expect, it } from "vitest";
import { challengeLink, comparePace, readPace, finalStep, replayHistory } from "./pace.js";

it("only promises reachable final-step results across all three timing grades", () => {
  expect(finalStep(240, 270)).toBe("任一檔都勝");
  expect(finalStep(240, 220)).toBe("20 平・70 勝");
  expect(finalStep(320, 270)).toBe("70 分勝出");
  expect(finalStep(290, 220)).toBe("70 平・100 勝");
  expect(finalStep(350, 270)).toBe("100 分勝出");
  expect(finalStep(320, 220)).toBe("100 分追平");
  expect(finalStep(1200, 220)).toBe("最高 320 分");
});

const base =
  "https://example.org/games/dumpling/?quality=low&clean=1#pace=222222222222";
const points = [20, 70, 100, 100, 70, 20, 70, 100, 20, 100, 70, 20];

it("compares each order with its last complete plate after reload", () => {
  let saved = "bad JSON";
  const storage = () => ({
    getItem: () => saved,
    setItem: (_, value) => { saved = value; },
  });
  const records = replayHistory(storage);
  records.finish("000001", points);
  records.finish("R000001", Array(12).fill(100));
  records.finish("000001", [20]);
  records.finish("R000001", Array(12).fill(99));
  const restored = replayHistory(storage);
  expect(restored.last("000001")).toEqual({ points, score: 760 });
  expect(restored.last("R000001").score).toBe(1200);
  expect(restored.recentCodes()).toEqual(["R000001", "000001"]);
  restored.finish("000001", points);
  expect(restored.recentCodes()).toEqual(["000001", "R000001"]);
  restored.finish("R000001", Array(12).fill(20));
  expect(replayHistory(storage).last("R000001").score).toBe(240);
});

it("keeps twelve recent orders even if session storage is denied", () => {
  const records = replayHistory(() => { throw new Error("denied"); });
  for (let i = 0; i < 12; i++) records.finish(String(100000 + i), points);
  records.finish("100000", points);
  records.finish("100012", points);
  expect(records.last("100000").points).toEqual(points);
  expect(records.last("100001")).toBeNull();
  expect(records.last("100012").points).toEqual(points);
  expect(records.recentCodes()).toHaveLength(12);
});

it("shares twelve step goals without the sender's display settings", () => {
  const link = new URL(challengeLink(base, "R123456", points));
  expect(link.search).toBe("?order=R123456");
  expect(readPace(link.hash)).toEqual(points);
  expect(challengeLink(base, "012345", null)).toBe(
    "https://example.org/games/dumpling/?order=012345",
  );
});

it("ignores incomplete or invalid targets without inventing scores", () => {
  for (const hash of [
    "",
    "#pace=000",
    "#pace=222222222223",
    "#pace=2222222222220",
  ])
    expect(readPace(hash)).toBeNull();
  for (const invalid of [points.slice(1), Array(12).fill(99)])
    expect(new URL(challengeLink(base, "012345", invalid)).hash).toBe("");
});

it("tracks a comeback against the same number of completed steps", () => {
  expect(comparePace(points, 0, 0)).toEqual({ delta: 0, total: 760, next: 20 });
  expect(comparePace(points, 2, 40).delta).toBe(-50);
  expect(comparePace(points, 6, 440).delta).toBe(60);
  expect(comparePace(points, 12, 760)).toEqual({
    delta: 0,
    total: 760,
    next: undefined,
  });
});
