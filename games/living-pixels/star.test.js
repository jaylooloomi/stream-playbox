import { it, expect, vi } from "vitest";
import * as T from "three";
import { shootingStar } from "./star.js";
function fixture() {
  const scene = new T.Scene(),
    button = { style: { setProperty() {} }, classList: { toggle() {} } },
    audio = { play: vi.fn() };
  const star = shootingStar(scene, button, audio);
  star.reset(16, 0);
  return { scene, star, button, audio };
}
it("preserves the remaining catch window while a panel hides the star", () => {
  const { star, button, audio } = fixture();
  const p = new T.Vector3();
  star.update(5, p, false, false);
  const x = button.style.transform;
  expect(x).toContain("translate3d");
  star.update(5, p, false, true);
  star.update(13, p, false, true);
  expect(button.hidden).toBe(true);
  star.update(13, p, false, false);
  expect(button.hidden).toBe(false);
  expect(button.style.transform).toBe(x);
  star.update(20, p, false, false);
  star.catchStar();
  expect(audio.play).not.toHaveBeenCalled();
});
it("accepts primary contact once and ignores secondary clicks", () => {
  const { star, button, audio } = fixture();
  star.update(5, new T.Vector3(), false, false);
  button.onpointerdown({button: 2});
  expect(star.caught).toBe(false);
  button.onpointerdown({button: 0});
  expect(star.caught).toBe(true);
  button.onclick();
  expect(audio.play).toHaveBeenCalledTimes(1);
});
it("lets a star go by without granting a catch in clean mode", () => {
  const { star, button, audio } = fixture();
  const p = new T.Vector3();
  star.update(5, p, false, false, true);
  expect(button.hidden).toBe(false);
  expect(button.disabled).toBe(true);
  star.catchStar();
  expect(audio.play).not.toHaveBeenCalled();
  star.update(14, p, false, false, true);
  expect(button.hidden).toBe(true);
});
it("gives a single nine-second reward, then resets without leftovers", () => {
  for (const reduced of [true, false]) {
    const { scene, star, button, audio } = fixture();
    const p = new T.Vector3();
    star.update(5, p, reduced, true);
    star.catchStar();
    expect(star.caught).toBe(false);
    star.update(5, p, reduced, false);
    button.onclick();
    star.catchStar();
    expect(audio.play).toHaveBeenCalledTimes(1);
    star.update(6, p, reduced, false);
    expect(scene.children[0].count).toBe(reduced ? 6 : 56);
    expect(scene.children[1].visible).toBe(true);
    star.update(14, p, reduced, false);
    expect(scene.children[0].count).toBe(0);
    expect(scene.children[1].visible).toBe(false);
    star.reset(77, 15);
    expect(star.caught).toBe(false);
  }
});
