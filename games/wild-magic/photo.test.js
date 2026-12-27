import { expect, it } from "vitest";
import { capturePhoto } from "./photo";

function setup(width, height, initial) {
  let scale = initial;
  const draws = [];
  const renderer = {
    getSize: (size) => size.set(width, height),
    getPixelRatio: () => scale,
    setPixelRatio: (next) => (scale = next),
    render: () => draws.push(scale),
    domElement: { toBlob: (save) => save(scale) },
  };
  return { renderer, draws };
}
it.each([
  [1920, 1080, 0.5, 1],
  [3840, 2160, 1, 1],
  [960, 540, 1, 2],
  [1000, 1000, 1, 1.44],
])(
  "captures %i × %i without changing live quality",
  async (w, h, ratio, target) => {
    const { renderer, draws } = setup(w, h, ratio);
    const snapshot = capturePhoto(renderer);
    expect(renderer.getPixelRatio()).toBe(ratio);
    expect(await snapshot).toBeCloseTo(target);
    expect(draws.at(-1)).toBe(ratio);
    expect(draws.length).toBe(target === ratio ? 1 : 2);
  },
);
it("redraws the paused view even when capture throws", async () => {
  const { renderer, draws } = setup(960, 540, 1);
  renderer.domElement.toBlob = () => {
    throw new Error("capture failed");
  };
  await expect(capturePhoto(renderer)).rejects.toThrow("capture failed");
  expect(draws).toEqual([2, 1]);
});

it("omits route markers and restores them even without supersampling", async () => {
  const { renderer } = setup(1920, 1080, 1);
  const navigation = { visible: true };
  const frames = [];
  renderer.render = () => frames.push(navigation.visible);
  await capturePhoto(renderer, null, null, null, navigation);
  expect(frames).toEqual([false, true]);
});
