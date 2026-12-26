import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { TrackSurface } from "./track";
describe("reusable track mesh", () => {
  it("reuses attributes and hides stale fork triangles on the next race", () => {
    const track = new TrackSurface(2);
    const positions = track.geometry.getAttribute("position");
    const path = (s: number) => new Vector3(s, s / 10, -s);
    track.begin(path, () => 3);
    track.strip(4, 1, 3, 0, 0, 0xff1100);
    track.strip(4, -3, -1, 0, 0, 0x112233);
    track.finish();
    expect(positions.getX(0)).toBe(8);
    expect(positions.getX(6)).toBe(-2);
    expect(track.geometry.drawRange.count).toBe(12);
    track.begin(path, () => 0);
    track.strip(0, -5, 5, 0, 0, 0xffffff);
    track.finish();
    expect(track.geometry.getAttribute("position")).toBe(positions);
    expect(track.geometry.drawRange.count).toBe(6);
    expect(positions.getX(0)).toBe(-5);
    expect(track.geometry.getAttribute("uv").getX(0)).toBe(-1);
    expect(track.geometry.getAttribute("normal").getY(0)).toBeGreaterThan(0.99);
  });
  it("detects capacity overflow before writing a partial strip", () => {
    const track = new TrackSurface(1);
    track.begin(
      (s) => new Vector3(0, 0, -s),
      () => 0,
    );
    track.strip(1039, -1, 1, 0, 0, 0);
    expect(() => track.strip(0, -1, 1, 0, 0, 0)).toThrow(RangeError);
  });
});
