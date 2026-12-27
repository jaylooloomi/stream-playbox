import { expect, it } from "vitest";
import { Scene } from "three";
import { createWeather } from "./weather.js";

it("restores the same weather after other nights without uploading every frame", () => {
  const scene = new Scene();
  const weather = createWeather(scene);
  const [cloud] = scene.children;
  const positions = cloud.geometry.attributes.position;
  const uniforms = cloud.material.uniforms;
  weather.reset(19, 0);
  const original = positions.array.slice();
  const initial = positions.version;
  weather.update(3, 0, 0, false, false);
  expect(positions.version).toBe(initial);
  weather.reset(16, 10);
  expect(positions.array).not.toEqual(original);
  weather.reset(19, 22);
  weather.update(25, 0, 0, false, false);
  expect(positions.array).toEqual(original);
  expect(uniforms.age.value).toBe(3);
  expect(uniforms.climate.value).toBe(3);
  weather.update(27, 26, 0xffb532, true, true);
  expect(cloud.visible).toBe(false);
  weather.update(28, 26, 0xffb532, true, false);
  expect(cloud.visible).toBe(true);
  expect(uniforms.finale.value).toBe(2);
  expect(uniforms.tone.value.getHex()).toBe(0xffb532);
});
