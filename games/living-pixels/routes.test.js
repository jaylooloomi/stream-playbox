import { describe, it, expect } from "vitest";
import { Vector3 } from "three";
import { nextSeed } from "./night.js";
import { sites, bridge, mission, waypoint, navigationHint, nearestLamp } from "./routes.js";

describe("harbor navigation", () => {
  it("offers every crossing in eight nights, even with player-selected endings", () => {
    for (let start = 0; start < 512; start++) {
      let seed = start;
      const routes = new Set();
      for (let i = 0; i < 8; i++) {
        const { from, to } = mission(seed);
        routes.add(from * 4 + to);
        seed = nextSeed(seed, i % 3);
        const next = mission(seed);
        if (next.from === from || next.to === to) throw Error("Repeated rescue stop");
      }
      expect(routes.size).toBe(8);
    }
    expect(mission(16)).toEqual({ from: 1, to: 3 });
    expect(mission(272)).toEqual({ from: 1, to: 2 });
  });
  it("tracks the tilted street view but keeps crossing controls vertical", () => {
    const start = { x: 0, z: 3 };
    const lamp = { x: 4, z: 5 };
    expect(navigationHint(start, lamp, "Lamp", 21)).toBe("Lamp ↘");
    expect(navigationHint(start, lamp, "Lamp", 12)).toBe("Lamp →");
    expect(navigationHint({ x: 14, z: 0 }, lamp, "Lamp", 12)).toMatch(/↓$/);
  });
  it("prefers a reachable lamp over a shorter line through water", () => {
    const opposite = { x: 7, z: 3 }, same = { x: 15, z: -3 };
    const pos = { x: 7, z: -3 };
    expect(nearestLamp(pos, [opposite, same])).toBe(same);
    same.on = true;
    expect(nearestLamp(pos, [opposite, same])).toBe(opposite);
  });
  it.each([21, 16.5, 12])("guides a keyboard player across the river at camera height %d", (height) => {
    for (const target of sites) {
      for (let x = -34; x <= 34; x += 2) {
        const pos = { x, z: -target.z };
        for (let i = 0; i < 300; i++) {
          if (Math.hypot(pos.x - target.x, pos.z - target.z) < 1.2) break;
          const hint = navigationHint(pos, target, target.name, height);
          const angle = "→↘↓↙←↖↑↗".indexOf(hint.at(-1)) * Math.PI / 4;
          pos.x += Math.cos(angle) * 0.4;
          pos.z += Math.sin(angle) * 0.4;
          if (Math.abs(pos.z) < 2 && Math.abs(pos.x - bridge(pos.x)) > 1.85)
            throw Error(JSON.stringify({ pos, target, hint }));
        }
        expect(Math.hypot(pos.x - target.x, pos.z - target.z)).toBeLessThan(1.2);
      }
    }
  });
  it("takes the bridge ahead instead of backtracking to the nearest one", () => {
    const pos = new Vector3(6, 0, -5);
    const goal = new Vector3(16, 0, 5);
    expect(waypoint(pos, goal)).toEqual(new Vector3(14, 0, -2));
    expect(waypoint(goal, pos)).toEqual(new Vector3(14, 0, 2));
  });
  it("snaps open water to a deck and distant clicks to the shore bounds", () => {
    const pos = new Vector3(14, 0, 0);
    expect(waypoint(pos, new Vector3(9, 0, 1))).toEqual(new Vector3(14, 0, 1));
    expect(waypoint(new Vector3(1, 0, 3), new Vector3(-80, 0, 20)))
      .toEqual(new Vector3(-34, 0, 7));
  });
  it("offers all eight cross-river rescues", () => {
    const pairs = new Set();
    for (let seed = 0; seed < 512; seed++) {
      const { from, to } = mission(seed);
      expect(sites[from].z * sites[to].z).toBeLessThan(0);
      pairs.add(from + "-" + to);
    }
    expect(pairs.size).toBe(8);
  });
  it("reaches landmarks and bridge decks at different frame rates without walking on water", () => {
    const points = [
      ...sites,
      { x: -4, z: -4 },
      { x: 7, z: 3 },
      { x: 0, z: 0 },
      { x: -28, z: 1 },
      { x: 28, z: 0 },
      { x: 6, z: -5 },
      { x: 16, z: 5 },
      { x: -7, z: 2 },
      { x: 7, z: -2 },
    ];
    for (const fps of [12.5, 30, 60])
      for (const a of points)
        for (const b of points) {
          const pos = new Vector3(a.x, 0, a.z),
            goal = new Vector3(b.x, 0, b.z);
          for (let i = 0; i < fps * 30 && pos.distanceTo(goal) > 0.001; i++) {
            const d = waypoint(pos, goal).sub(pos);
            const step = Math.min(d.length(), 4 / fps);
            pos.addScaledVector(d.normalize(), step);
            if (Math.abs(pos.z) < 2 && Math.abs(bridge(pos.x) - pos.x) > 1.85)
              throw new Error("off bridge");
          }
          expect(
            pos.distanceTo(goal),
            JSON.stringify({ fps, a, b }),
          ).toBeLessThan(0.001);
        }
  });
});
