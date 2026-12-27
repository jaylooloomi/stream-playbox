import { it, expect } from "vitest";
import { starRound, starRecap } from "./star";
it("distinguishes close misses from catches and skipped inputs", () => {
  expect([null, -0.04, 0, 0.04, 0.8].map(starRecap)).toEqual([
    "未出手",
    "早 <0.1 秒",
    "✦ 接住",
    "晚 <0.1 秒",
    "晚 0.8 秒",
  ]);
});
it("reports the distance to the scoring edge and accepts both boundaries", () => {
  for (const side of [-1, 1]) {
    const s = starRound(123);
    s.begin(2, 10);
    const edge = 10 + (s.peek(10).center + side * 0.13) * 4.4;
    expect(s.peek(edge).ready).toBe(true);
    const press = edge + side * 0.25;
    expect(s.peek(press).timingError).toBeCloseTo(side * 0.25);
    expect(s.catchStar(press)).toBe(false);
    expect(s.peek(press).result).toContain(side < 0 ? "再等" : "提早");
  }
});
it("explains skipped cues to invitees without registering a spectator score", () => {
  const viewer = starRound(123);
  const invited = starRound(123, true);
  for (const s of [viewer, invited]) s.begin(2, 10);
  expect(viewer.peek(14.5).visible).toBe(false);
  expect(invited.peek(14.5)).toMatchObject({
    active: false,
    visible: true,
    result: "錯過了 · 第 4 壇再接",
  });
  expect(invited.catchStar(14.5)).toBeNull();
  expect(invited.peek(16).visible).toBe(false);
  invited.begin(6, 30);
  expect(invited.peek(34).result).toContain("飛過金框");
  expect(invited.completed(36)).toBeNull();
});
it("distinguishes a late tap from an unanswered cue for returning players", () => {
  const s = starRound(123);
  s.begin(2, 0);
  expect(s.catchStar(4)).toBe(false);
  expect(s.peek(4.6).result).toContain("慢了一點");
  s.begin(4, 10);
  expect(s.peek(14).result).toContain("第 6 壇");
});
it("allows exactly one attempt at each even shrine", () => {
  const s = starRound(123);
  for (let i = 1; i <= 6; i++) {
    const t = i * 10;
    s.begin(i, t);
    if (i % 2) {
      expect(s.peek(t).visible).toBe(false);
      continue;
    }
    const hit = t + s.peek(t).center * (i === 2 ? 4.4 : 3.6);
    expect(s.catchStar(hit)).toBe(true);
    expect(s.catchStar(hit)).toBeNull();
    expect(s.peek(hit).stars).toBe(i / 2);
  }
  expect(s.peek(62.3).result).toContain("三星");
});
it("survives a skipped window, timeout, and a premature click", () => {
  const s = starRound();
  s.begin(4, 10);
  expect(s.peek(11).active).toBe(true);
  expect(s.catchStar(14)).toBeNull();
  s.begin(6, 20);
  expect(s.catchStar(20.1)).toBe(false);
  expect(s.peek(20.2).result).toContain("太早");
  expect(s.peek(22).visible).toBe(false);
});
it("gives newcomers time and varies the last two windows by seed", () => {
  const zones = (seed) => {
    const s = starRound(seed);
    return [2, 4, 6].map((count) => {
      s.begin(count, count * 10);
      return s.peek(count * 10).center;
    });
  };
  expect(zones(123)).toEqual(zones(123));
  expect(zones(123)).not.toEqual(zones(124));
  expect(zones(123)[1]).toBeLessThan(zones(123)[2]);
  const s = starRound();
  s.begin(2, 0);
  expect(s.peek(2).ready).toBe(true);
  expect(s.peek(3).ready).toBe(true);
});
it("retains a completed played score, including zero, but never scores a spectator", () => {
  const viewer = starRound(123);
  viewer.begin(6, 50);
  expect(viewer.completed(60)).toBeNull();
  const player = starRound(0);
  player.begin(2, 10);
  player.catchStar(10.1);
  expect(player.completed(20)).toBeNull();
  player.begin(6, 50);
  expect(player.completed(51)).toBeNull();
  expect(player.completed(54)).toEqual({
    seed: 0,
    stars: 0,
    timings: [expect.closeTo(-1.792), null, null],
  });
});
it("preserves all three timing windows and feedback during a fast traversal", () => {
  const s = starRound(6659, true);
  s.begin(2, 0);
  s.begin(4, 2);
  s.begin(4, 2.1);
  s.begin(6, 2.2);
  expect(s.catchStar(2.5)).toBe(true);
  s.advance(3.8);
  expect(s.peek(3.8).result).toContain("接住了");
  s.advance(4);
  expect(s.peek(4)).toMatchObject({ attempts: 2, progress: 0 });
  s.advance(7.8);
  expect(s.peek(7.8).result).toContain("下一顆");
  expect(s.completed(7.8)).toBeNull();
  s.advance(9.1);
  expect(s.peek(9.1)).toMatchObject({ attempts: 3, progress: 0 });
  expect(s.catchStar(11.3)).toBe(true);
  expect(s.completed(11.3)).toEqual({
    seed: 6659,
    stars: 2,
    timings: [0, null, 0],
  });
});
it("reports the actual score even during the final reveal", () => {
  const player = starRound(123);
  player.begin(6, 50);
  player.catchStar(50 + 3.6 * player.peek(50).center);
  expect(player.completed(52.5)).toEqual({
    seed: 123,
    stars: 1,
    timings: [null, null, 0],
  });
});
