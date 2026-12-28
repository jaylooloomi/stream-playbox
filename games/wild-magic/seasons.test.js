import { expect, it } from "vitest";
import { stream, seedFrom, label, forecast, following } from "./seasons";
import { weather } from "./weather";
import { Scene, Vector3, PerspectiveCamera } from "three";

it("restores rain and ripple candidates before culling after a camera reversal", () => {
  const scene = new Scene(),
    sky = weather(scene),
    pos = new Vector3();
  const cam = new PerspectiveCamera(54, 1, 0.1, 100);
  cam.position.y = 3;
  sky.reset(84502);
  const layers = scene.children.filter((m) => [1200, 120].includes(m.count));
  expect(layers).toHaveLength(2);
  sky.update(2, pos, false);
  const original = layers.map((m) => m.instanceMatrix.array.slice());
  for (const side of [-1, 1, -1]) {
    cam.lookAt(0, 0, side * 7);
    sky.update(0, pos, false);
    layers.forEach((m, i) =>
      expect(m.instanceMatrix.array).toEqual(original[i]),
    );
    sky.cullPrecipitation(cam);
    layers.forEach((m, i) => {
      expect(m.count).toBeGreaterThan(0);
      expect(m.count).toBeLessThan(m.instanceMatrix.count);
      const submitted = new Set();
      for (let j = 0; j < m.count; j++)
        submitted.add(m.instanceMatrix.array[j * 16 + 12]);
      for (let j = 12; j < original[i].length; j += 16) {
        const center = new Vector3().fromArray(original[i], j).project(cam);
        if (
          Math.max(
            Math.abs(center.x),
            Math.abs(center.y),
            Math.abs(center.z),
          ) <= 1
        )
          expect(submitted.has(original[i][j])).toBe(true);
      }
    });
  }
});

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
  expect(sky.text).toContain(next.name + "中 · 點「" + "焰泉日星森夢"[next.spell]);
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
it("turns meadow wind smoothly during clear intervals and replays inside towers", () => {
  const sky = weather(new Scene()),
    p = new Vector3();
  sky.reset(84502);
  sky.update(15, p, false);
  const start = sky.wind.clone();
  for (let i = 0; i < 301; i++) {
    const { x, y } = sky.wind;
    sky.update(0.01, p, true);
    expect(Math.hypot(x - sky.wind.x, y - sky.wind.y)).toBeLessThan(0.013);
  }
  const end = sky.wind.clone();
  expect(start.x * end.x + start.y * end.y).toBeCloseTo(Math.cos(2.4));
  sky.reset(84502);
  sky.update(18.01, p, false);
  expect(sky.wind.clone().sub(end).length()).toBeLessThan(1e-8);
});
it("aligns rain streaks with gusts and keeps impact rings fixed across frame rates", () => {
  const scene = new Scene(),
    sky = weather(scene),
    p = new Vector3();
  const drops = scene.children.find(
    (m) => m.isInstancedMesh && m.count === 1200,
  );
  const rings = scene.children.find(
    (m) => m.isInstancedMesh && m.count === 120,
  );
  const matrix = (m, i) => m.instanceMatrix.array.slice(i * 16, i * 16 + 16);
  const position = (m) => new Vector3().fromArray(m, 12);
  sky.reset(84502);
  sky.update(2, p, false);
  const i = Array.from({ length: 120 }, (_, i) => i).find((i) => {
    const v = position(matrix(drops, i));
    return v.y > 2 && v.y < 7 && Math.abs(v.x) < 9 && Math.abs(v.z) < 9;
  });
  const rain = matrix(drops, i),
    ring = matrix(rings, i);
  const horizontal = Math.hypot(rain[4], rain[6]);
  expect(-rain[4] / horizontal).toBeCloseTo(sky.wind.x, 5);
  expect(-rain[6] / horizontal).toBeCloseTo(sky.wind.y, 5);
  sky.update(0.01, p, false);
  const direction = position(matrix(drops, i)).sub(position(rain)).normalize();
  expect(
    direction.dot(new Vector3().fromArray(rain, 4).normalize()),
  ).toBeLessThan(-0.9999);
  expect(position(matrix(rings, i)).distanceTo(position(ring))).toBeLessThan(
    0.0001,
  );
  expect(matrix(rings, i)[0]).toBeGreaterThan(ring[0]);
  const replay = matrix(drops, i);
  sky.reset(84502);
  sky.update(2.01, p, false);
  expect(matrix(drops, i)).toEqual(replay);
  sky.update(54, p, false);
  const later = matrix(drops, i);
  expect(Math.hypot(later[4] - rain[4], later[6] - rain[6])).toBeGreaterThan(
    0.005,
  );
});
