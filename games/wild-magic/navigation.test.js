import { expect, it } from "vitest";
import * as T from "three";
import { pickDestination, routeLabel, towerRoutes } from "./navigation";
it("keeps both same-kind routes available when the farther tower is partially solved", () => {
  const sites = [25, 3].map((x, i) => ({
    kind: 0,
    step: 1 - i,
    tower: { p: new T.Vector3(x, 0, 0) },
  }));
  const read = () =>
    towerRoutes(new T.Vector3(), sites, (_, p) => [p]).filter((r) => r.goal);
  expect(read().map((r) => r.number)).toEqual([2, 1]);
  expect(read().find((r) => r.resume).goal).toBe(sites[0].tower.p);
  sites[1].step = 1;
  expect(read().every((r) => r.resume)).toBe(true);
  sites[0].step = 2;
  expect(read()[0]).toMatchObject({ number: 2, progress: "1/2", resume: true });
});
it("lists the shortest walk for each puzzle and skips solved towers", () => {
  const pos = new T.Vector3();
  const sites = [2, 5].map((x) => ({
    kind: 0,
    step: 0,
    tower: { p: new T.Vector3(x, 0, 0) },
  }));
  const route = (_, p) => (p.x === 2 ? [new T.Vector3(0, 0, 4), p] : [p]);
  const read = () => towerRoutes(pos, sites, route)[0];
  expect(read().goal).toBe(sites[1].tower.p);
  sites[1].step = 2;
  expect(read().progress).toBe("1/2");
  expect(read().goal).toBe(sites[0].tower.p);
  sites[0].step = 2;
  expect(read()).toMatchObject({ progress: "2/2", goal: null });
});
it("counts the doorway detour without adding flight height", () => {
  const p = new T.Vector3(0, 0, 4);
  const tower = { p };
  const chambers = [{ tower, kind: 1 }];
  const origin = new T.Vector3(0, 2, 0);
  const corner = new T.Vector3(3, 0, 0);
  expect(routeLabel(origin, [corner, p], [], chambers, [])).toBe(
    "回音塔 · 8 m",
  );
  expect(routeLabel(p, [p], [], chambers, [])).toBe("抵達回音塔");
  expect(routeLabel(origin, [p.clone()], [], chambers, [])).toBe("");
  expect(routeLabel(origin, [p], [{ p, i: 0 }], [], ["焰"])).toBe("焰壇 · 4 m");
});

const ray = new T.Raycaster(new T.Vector3(0, 2, 0), new T.Vector3(0, 0, -1));
function box(z) {
  const mesh = new T.Mesh(new T.BoxGeometry());
  mesh.position.set(0, 2, z);
  mesh.updateMatrixWorld();
  return mesh;
}
it("picks the nearer crystal or tower, ignoring hidden cutaway parts", () => {
  const floor = box(5);
  const shrine = {
    stone: box(-5),
    halo: box(4),
    steps: [],
    p: new T.Vector3(0, 0, -5),
  };
  const roof = new T.Group();
  roof.add(box(-3));
  const room = {
    panels: box(-8),
    roof,
    windows: box(-1),
    tower: { p: new T.Vector3(0, 0, -8) },
  };
  room.windows.visible = false;
  const pick = () => pickDestination(ray, floor, [shrine], [room]);
  expect(pick()).toBe(room.tower.p);
  roof.visible = false;
  expect(pick()).toBe(shrine.p);
  shrine.stone.visible = false;
  expect(pick()).toBe(room.tower.p);
  shrine.steps.push(box(-5));
  expect(pick()).toBe(shrine.p);
  roof.visible = true;
  expect(pick()).toBe(room.tower.p);
  roof.visible = false;
  shrine.steps.length = 0;
  room.panels.visible = false;
  expect(pick()).toBeUndefined();
});
it("retains the valley boundary for ground taps", () => {
  const goal = pickDestination(ray, box(-45), [], []);
  expect(goal.y).toBe(0);
  expect(goal.length()).toBeCloseTo(33);
});
