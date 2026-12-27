import { expect, it } from "vitest";
import { stream, seedFrom, label, forecast, following } from "./seasons";
import { weather } from "./weather";
import { Scene, Vector3 } from "three";

it("round trips leading zeroes and rejects malformed codes", () => {
  for (const id of [0, 123, 999999]) expect(seedFrom(label(id))).toBe(id);
  for (const id of ["-00001", "00012", "0001234", "1e1234", null, "abcdef"])
    expect(seedFrom(id)).toBeNull();
});
it("visits every world before repeating", () => {
  let seed = 0;
  const seen = new Uint8Array(1000000);
  for (let i = 0; i < seen.length; i++) {
    if (seen[seed]) throw Error("repeated seed " + seed);
    seen[seed] = 1;
    seed = following(seed);
  }
  expect(seed).toBe(0);
});
it("isolates world generation from decorative draws", () => {
  const a = stream(123, 5),
    b = stream(123, 5),
    fx = stream(123, 4);
  for (let i = 0; i < 100; i++) {
    fx();
    expect(a()).toBe(b());
  }
});
it("cycles through all three weather spells and fades to clear skies", () => {
  for (const seed of [0, 123, 84502, 999999]) {
    const events = [1, 19, 37].map((s) => forecast(seed, s).index);
    expect(new Set(events).size).toBe(3);
    expect(forecast(seed, 17).intensity).toBe(0);
    expect(forecast(seed, 55)).toEqual(forecast(seed, 1));
  }
});
it("counts down to the actual spell window across a weather change", () => {
  for (const seed of [0, 123, 84502]) {
    const next = forecast(seed, 18.5);
    expect(forecast(seed, 0.49).canCast).toBe(false);
    expect(forecast(seed, 0.5).canCast).toBe(true);
    expect(forecast(seed, 14.25)).toMatchObject({
      canCast: true,
      secondsLeft: 1,
    });
    expect(forecast(seed, 14.26)).toMatchObject({
      canCast: false,
      secondsLeft: 5,
      upcoming: next.name,
    });
    expect(forecast(seed, 18)).toMatchObject({
      canCast: false,
      secondsLeft: 1,
      upcoming: next.name,
    });
    expect(next.canCast).toBe(true);
  }
});
it("does not let a late success hide the next playable spell", () => {
  const sky = weather(new Scene()),
    p = new Vector3();
  sky.reset(84502);
  const first = sky.update(14, p, false);
  expect(sky.text).toContain("1 秒");
  sky.activate(first.spell, p, 0);
  expect(sky.text).toContain(first.discovery);
  const next = sky.update(4.6, p, false);
  expect(sky.text).toContain(next.name + " ＋ " + "焰泉日星森夢"[next.spell]);
});
it("only grants the active weather discovery and retains it on reset", () => {
  const scene = new Scene(),
    sky = weather(scene),
    p = new Vector3();
  sky.reset(123);
  const first = sky.update(3, p, false);
  sky.activate((first.spell + 1) % 6, p, 0);
  expect(sky.entries().join("").includes(first.discovery)).toBe(false);
  sky.activate(first.spell, p, 0);
  sky.update(0.6, p, false);
  expect(sky.text).toContain(first.discovery);
  const count = scene.children.length;
  sky.reset(999);
  sky.update(1, p, false);
  expect(sky.entries().join("")).toContain(first.discovery);
  expect(scene.children.length).toBe(count);
});
it("previews all three effects without awarding discoveries and accepts an immediate manual follow-up", () => {
  const sky = weather(new Scene()),
    p = new Vector3();
  sky.reset(123);
  for (const dt of [3, 17.9, 17.9]) {
    const forecast = sky.update(dt, p, false);
    sky.activate(forecast.spell, p, 0, true);
    expect(sky.text).toContain("試試");
    expect(sky.entries()[forecast.index]).toContain("未發現");
    sky.update(0.1, p, false);
    sky.activate(forecast.spell, p, 0);
    expect(sky.entries()[forecast.index]).toContain(forecast.discovery);
  }
});
it("clears rain smoothly without restarting the shower when a viewer joins the spell", () => {
  const sky = weather(new Scene()),
    p = new Vector3();
  sky.reset(84502);
  expect(sky.update(2, p, false).intensity).toBe(1);
  sky.activate(2, p, 0, true);
  expect(sky.update(0.675, p, false).intensity).toBeCloseTo(0.5);
  expect(sky.update(1, p, false).intensity).toBe(0);
  sky.activate(2, p, 0);
  expect(sky.update(0.05, p, false).intensity).toBe(0);
  expect(sky.update(6, p, false).intensity).toBe(1);
});
it("removes stale prompts and never dims the next weather cycle", () => {
  const sky = weather(new Scene()),
    p = new Vector3();
  sky.reset(84502);
  sky.update(14, p, false);
  sky.activate(2, p, 0, true);
  expect(sky.text).toContain("試試");
  sky.update(1, p, false);
  expect(sky.text).not.toContain("試試");
  expect(sky.update(4, p, false).intensity).toBeCloseTo(0.5);
});
