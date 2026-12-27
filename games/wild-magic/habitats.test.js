import { it, expect } from "vitest";
import * as T from "three";
import { habitats, recipes, sceneryOrder } from "./habitats";
import { following, stream } from "./seasons";
import { villageLayout } from "./village";
import { routeDistance } from "./navigation";

it("cycles through all six-site permutations and changes the opener between rounds", () => {
  const orders = new Set();
  for (let seed = 0; seed < 720; seed++) {
    const order = sceneryOrder(seed);
    orders.add(order.join(""));
    expect([...order].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(sceneryOrder(following(seed))[0]).not.toBe(order[0]);
  }
  expect(orders.size).toBe(720);
});

it("skips planted sites and reuses the same order after undo and reset", () => {
  const { garden } = setup();
  garden.clear(123);
  const [first, second] = sceneryOrder(123);
  expect(garden.missingScenery).toBe(first);
  const p = new T.Vector3();
  garden.cast(names.indexOf(recipes[first][0]), p, 0, names);
  garden.cast(first, p, 1, names);
  expect(garden.missingScenery).toBe(second);
  garden.undo(2);
  expect(garden.missingScenery).toBe(first);
  garden.clear(123);
  expect(garden.missingScenery).toBe(first);
});
const names = [..."焰泉日星森夢"];
it("backs up player edits without treating automatic scenery or guest visits as edits", () => {
  const { garden } = setup();
  const p = new T.Vector3();
  const random = stream(23);
  garden.cast(3, p, 0, names, random, false);
  garden.cast(1, p, 1, names, random, false);
  expect(garden.hasEdits).toBe(false);
  garden.cast(4, p, 2, names, random);
  garden.cast(0, p, 3, names, random);
  expect(garden.hasEdits).toBe(true);
  const saved = garden.fragment();
  garden.undo(4);
  expect(garden.hasEdits).toBe(false);
  garden.redo(5);
  expect(garden.hasEdits).toBe(true);
  garden.clear();
  garden.importLayout(saved);
  expect(garden.hasEdits).toBe(false);
  garden.clear();
  garden.importLayout(saved, true);
  expect(garden.hasEdits).toBe(true);
  expect(garden.sites(0, p)[0].visiting).toBe(false);
  expect(garden.fragment()).toBe(saved);
});
it("round trips eight planted sites without crediting the visitor or accepting partial data", () => {
  const host = setup(),
    visitor = setup();
  const random = stream(342);
  for (let i = 0; i < 8; i++) {
    const p = new T.Vector3(-24 + i * 6.2, 0, 1);
    const id = i % 6;
    host.garden.cast(names.indexOf(recipes[id][0]), p, i * 2, names);
    host.garden.cast(id, p, i * 2 + 1, names, random);
    expect(host.garden.scenery.count).toBe(Math.min(i + 1, 6));
  }
  const hash = host.garden.fragment();
  expect(hash.length).toBe(105);
  for (const invalid of [
    hash + "AAAAAAAAAAAA",
    hash.slice(0, -1),
    hash.slice(0, -12) + "____________",
    hash.slice(0, -12) + hash.slice(9, 21),
  ]) {
    expect(visitor.garden.importLayout(invalid)).toBe(false);
    expect(visitor.scene.children).toHaveLength(0);
  }
  expect(visitor.garden.importLayout(hash)).toBe(true);
  expect(visitor.garden.scenery.count).toBe(0);
  expect(visitor.garden.fragment()).toBe(hash);
  expect(visitor.garden.full).toBe(true);
  expect(visitor.garden.clearing(visitor.garden.newestSite, [])).toBeNull();
  expect(visitor.garden.undoTitle).toBe("");
  expect(visitor.garden.entries(names)[0]).toContain("來訪地景");
  expect(visitor.garden.lakeCount.value).toBe(3);
  expect(visitor.garden.entries(names)[0]).not.toContain("術起手");
  expect(visitor.garden.practiceRecipe(visitor.garden.newestSite)).toBeNull();
  for (let i = 0; i < 8; i++) {
    const point = visitor.scene.children[i].position;
    for (const t of [i * 2, i * 2 + 1])
      expect(visitor.garden.update(t, point, names)).toContain(i + 1 + "/8");
    const [first, title] = recipes[i % 6];
    expect(visitor.garden.practiceRecipe(point)).toEqual({ first, title });
  }
  const finalPoint = visitor.garden.newestSite;
  expect(visitor.garden.update(17.9, finalPoint, names)).toContain("探訪完成");
  expect(visitor.garden.update(18, finalPoint, names)).toContain("圖鑑 0/6");
  expect(visitor.garden.entries(names)[0]).toContain("森 術起手");
  expect(visitor.garden.fragment()).toBe(hash);
  const nextGuest = setup().garden;
  expect(nextGuest.importLayout(hash)).toBe(true);
  expect(nextGuest.update(0, new T.Vector3(0, 0, 20), names)).toContain(
    "探訪 0/8",
  );
  visitor.scene.children.forEach((group, i) => {
    expect(group.children[0].instanceMatrix.array).toEqual(
      host.scene.children[i].children[0].instanceMatrix.array,
    );
  });
});
it("finds build space clear of scenery and shrine triggers from the forest edge", () => {
  const { garden } = setup();
  const p = new T.Vector3(0, 0, 33);
  garden.cast(3, p, 0, names);
  garden.cast(1, p, 1, names);
  const shrine = { p: new T.Vector3(0, 0, 20) };
  const spot = garden.clearing(p, [shrine]);
  expect(spot.length()).toBeLessThanOrEqual(20);
  expect(spot.distanceTo(shrine.p)).toBeGreaterThanOrEqual(4);
  expect(spot.distanceTo(p)).toBeGreaterThanOrEqual(7);
  expect(garden.clearing(spot, [shrine])).toBeNull();
});
it("finishes a full garden without losing its oldest unique site", () => {
  const { garden } = setup();
  const p = new T.Vector3();
  for (const [i, id] of [0, 1, 2, 3, 4, 1, 2, 3].entries()) {
    p.x = -21 + i * 6;
    garden.cast(names.indexOf(recipes[id][0]), p, i * 2, names);
    garden.cast(id, p, i * 2 + 1, names);
  }
  const original = garden.fragment();
  expect(garden.scenery.count).toBe(5);
  expect(garden.spareTitle).toBe("冰晶湖 #1");
  const spot = garden.clearing(p, [], true);
  garden.cast(2, spot, 16, names);
  expect(garden.update(17, spot, names)).toContain("將取代冰晶湖 #1");
  garden.cast(5, spot, 18, names);
  expect(garden.scenery.count).toBe(6);
  expect(garden.sites(1, p).map((s) => s.number)).toEqual([2]);
  expect(garden.sites(0, p)).toHaveLength(1);
  garden.undo(19);
  expect(garden.fragment()).toBe(original);
  garden.redo(20);
  expect(garden.scenery.count).toBe(6);
});
it("previews local replacements before evicting a duplicate full-map site", () => {
  const { garden } = setup();
  const p = new T.Vector3();
  for (let i = 0; i < 8; i++) {
    p.x = -21 + i * 6;
    garden.cast(3, p, i * 2, names);
    garden.cast(1, p, i * 2 + 1, names, stream(123));
  }
  p.set(21, 0, 6);
  garden.cast(4, p, 16, names);
  expect(garden.update(17, p, names)).toContain("地景已滿 · 將取代冰晶湖 #1");
  p.z = 5.9;
  expect(garden.update(18, p, names)).toContain("將取代冰晶湖 #8");
  p.set(18, 0, 2);
  garden.cast(4, p, 19, names);
  expect(garden.update(20, p, names)).toContain("將取代附近 2 片地景");
  garden.cast(0, p, 21, names);
  expect(garden.sites(1, p).map((s) => s.number)).toEqual([6, 5, 4, 3, 2, 1]);
  expect(garden.update(22, p, names)).not.toContain("將取代");
  expect(garden.undo(23)).toBe(true);
  expect(garden.lakeCount.value).toBe(8);
  expect(garden.sites(1, p).map((s) => s.number)).toEqual([
    7, 8, 6, 5, 4, 3, 2, 1,
  ]);
  expect(garden.undo(24)).toBe(false);
  expect(garden.redo(25)).toBe(true);
  expect(garden.lakeCount.value).toBe(6);
  expect(garden.redo(26)).toBe(false);
  expect(garden.undo(27)).toBe(true);
  expect(garden.lakeCount.value).toBe(8);
});
it("restores original surfaces and disposes detached scenery on reset", () => {
  const { garden, scene } = setup();
  const p = new T.Vector3();
  const grow = (id, t) => {
    garden.cast(names.indexOf(recipes[id][0]), p, t, names);
    garden.cast(id, p, t + 1, names, stream(123));
  };
  grow(3, 0);
  const island = scene.children[0];
  let disposed = 0;
  island.children[0].addEventListener("dispose", () => disposed++);
  grow(1, 2);
  expect(garden.surface(p)).toBe(1);
  expect(garden.undoTitle).toBe("冰晶湖");
  const lake = scene.children[0];
  expect(garden.markers[0].point).toBe(lake.position);
  let released = 0;
  lake.children[0].addEventListener("dispose", () => released++);
  expect(garden.undo(4)).toBe(true);
  expect(scene.children[0]).toBe(island);
  expect(garden.markers[0].point).toBe(island.position);
  expect(garden.surface(p)).toBe(3);
  expect(garden.lakeCount.value).toBe(1);
  expect(disposed).toBe(0);
  expect(garden.redoTitle).toBe("冰晶湖");
  expect(garden.redo(4.1)).toBe(true);
  expect(scene.children[0]).toBe(lake);
  expect(garden.markers[0].point).toBe(lake.position);
  expect(garden.surface(p)).toBe(1);
  expect(garden.undo(4.2)).toBe(true);
  expect(released).toBe(0);
  grow(1, 5);
  expect(released).toBe(1);
  expect(garden.redo(6)).toBe(false);
  garden.clear();
  expect(disposed).toBe(1);
  expect(garden.markers).toHaveLength(0);
  expect(garden.undo(7)).toBe(false);
});
it("restores foliage when lakes are replaced, evicted or reset", () => {
  const { garden } = setup();
  function grow(id, x, z) {
    const p = new T.Vector3(x, 0, z);
    garden.cast(names.indexOf(recipes[id][0]), p, 0, names);
    garden.cast(id, p, 1, names, stream(123));
  }
  for (let i = 0; i < 8; i++)
    grow(i % 2 ? 1 : 3, (i % 4) * 7, Math.floor(i / 4) * 7);
  expect(garden.lakeCount.value).toBe(8);
  grow(0, -7, 0);
  expect(garden.lakeCount.value).toBe(7);
  expect(garden.lakeCenters[0].toArray()).toEqual([7, 0]);
  grow(2, 7, 0);
  expect(garden.lakeCount.value).toBe(6);
  expect(garden.lakeCenters[0].toArray()).toEqual([14, 0]);
  garden.clear();
  expect(garden.lakeCount.value).toBe(0);
});
it("lists the reachable lake before a closer lake behind the tower", () => {
  const { garden } = setup();
  const { towers, route } = villageLayout();
  for (const z of [32, 16]) {
    const p = new T.Vector3(0, 0, z);
    garden.cast(3, p, 0, names);
    garden.cast(1, p, 1, names, stream(123));
  }
  const sites = garden.sites(1, towers[0].p, (a, b) =>
    routeDistance(a, route(a, b)),
  );
  expect(sites.map((site) => site.number)).toEqual([2, 1]);
  expect(sites.map((site) => Math.ceil(site.distance))).toEqual([10, 19]);
});
it("routes to the nearest surviving habitat and forgets transformed sites", () => {
  const { garden } = setup();
  function grow(id, x) {
    const p = new T.Vector3(x, 0, 0);
    garden.cast(names.indexOf(recipes[id][0]), p, 0, names);
    garden.cast(id, p, 1, names, stream(123));
  }
  grow(1, 2);
  grow(1, 21);
  const viewer = new T.Vector3(18, 1.9, 0);
  const sites = garden.sites(1, viewer);
  expect(sites.map((s) => [s.number, s.distance])).toEqual([
    [2, 3],
    [1, 16],
  ]);
  const near = sites[0].point;
  expect(near.x).toBe(21);
  expect(garden.titleAt(near)).toBe("冰晶湖 #2");
  grow(3, 20);
  expect(garden.titleAt(near)).toBe("");
  expect(garden.sites(1, viewer)[0].point.x).toBe(2);
  expect(garden.sites(1, viewer)[0].numbered).toBe(true);
  garden.clear();
  expect(garden.sites(1, viewer)).toEqual([]);
  grow(1, 0);
  expect(garden.sites(1, viewer)[0].number).toBe(1);
  expect(garden.sites(1, viewer)[0].numbered).toBe(false);
});
function setup() {
  const scene = new T.Scene();
  const garden = habitats(scene, {
    cone: new T.ConeGeometry(),
    tube: new T.CylinderGeometry(),
    ball: new T.IcosahedronGeometry(1, 1),
    distantBall: new T.IcosahedronGeometry(),
    gem: new T.OctahedronGeometry(),
  });
  return { garden, scene };
}
it("replays distinct motion for each recipe and freezes buffers on reduced motion", () => {
  const { garden, scene } = setup();
  const p = new T.Vector3();
  const samples = new Set();
  for (const [id, [first]] of recipes.entries()) {
    function play() {
      garden.clear();
      garden.cast(names.indexOf(first), p, 0, names);
      garden.cast(id, p, 1, names, stream(123));
      garden.update(3, p, names);
      return scene.children[0].children.at(-1).instanceMatrix;
    }
    const sample = play().array.slice();
    expect(sample.every(Number.isFinite)).toBe(true);
    samples.add(sample.join(","));
    const matrix = play();
    expect(matrix.array).toEqual(sample);
    garden.update(4, p, names);
    expect(matrix.array).not.toEqual(sample);
    garden.update(5, p, names, true);
    const version = matrix.version;
    garden.update(6, p, names, true);
    expect(matrix.version).toBe(version);
    garden.update(7, p, names);
    expect(matrix.version).toBeGreaterThan(version);
  }
  expect(samples.size).toBe(6);
});
it("resumes offscreen particles at the current phase without disabling terrain", () => {
  const { garden, scene } = setup();
  const p = new T.Vector3(0, 0, 14);
  const camera = new T.PerspectiveCamera(54, 1, 0.1, 100);
  garden.cast(1, p, 0, names);
  garden.cast(3, p, 1, names, stream(123));
  const group = scene.children[0];
  const matrix = group.children.at(-1).instanceMatrix;
  garden.update(3, p, names, false, camera);
  expect(group.visible).toBe(false);
  expect(matrix.version).toBe(0);
  expect(garden.surface(p)).toBe(3);
  camera.lookAt(p);
  garden.update(10, p, names, false, camera);
  expect(group.visible).toBe(true);
  expect(matrix.version).toBe(1);
  const returned = matrix.array.slice();
  garden.update(10, p, names);
  expect(matrix.array).toEqual(returned);
});
it("reduces distant flower detail without flickering or changing the flower layout", () => {
  const { garden, scene } = setup();
  const p = new T.Vector3();
  const camera = new T.PerspectiveCamera(54, 1, 0.1, 100);
  garden.cast(4, p, 0, names);
  garden.cast(0, p, 1, names, stream(123));
  const petals = scene.children[0].children.find((m) => m.count === 26);
  const transforms = petals.instanceMatrix.array.slice();
  const near = petals.geometry;
  const move = (z) => {
    camera.position.set(0, 1.5, z);
    garden.update(3, p, names, false, camera);
    return petals.geometry;
  };
  expect(move(14)).toBe(near);
  const far = move(16);
  expect(far.attributes.position.count).toBeLessThan(
    near.attributes.position.count / 3,
  );
  expect(move(14)).toBe(far);
  expect(move(12)).toBe(near);
  expect(petals.instanceMatrix.array).toEqual(transforms);
});
it("transforms a single site with all six recipes and keeps discoveries across rounds", () => {
  const { garden, scene } = setup(),
    p = new T.Vector3();
  recipes.forEach(([first, title], i) => {
    garden.cast(names.indexOf(first), p, 10 * i, names);
    garden.cast(i, p, 10 * i + 1, names);
    expect(garden.update(10 * i + 2, p, names)).toContain(title);
    expect(scene.children).toHaveLength(1);
  });
  garden.clear();
  expect(scene.children).toHaveLength(0);
  expect(garden.entries(names).join("")).not.toContain("尚未");
});
it("rejects expired or distant spells and limits active patches", () => {
  const { garden, scene } = setup(),
    p = new T.Vector3();
  garden.cast(3, p, 0, names);
  garden.cast(1, p, 6, names);
  garden.cast(3, new T.Vector3(6, 0, 0), 7, names);
  expect(scene.children).toHaveLength(0);
  for (let j = 1; j <= 14; j++) {
    p.x = j * 7;
    garden.cast(4, p, 10 * j, names);
    garden.cast(0, p, 10 * j + 1, names);
  }
  expect(scene.children).toHaveLength(8);
});
it("shows remaining time, permits a return to range, and ignores flight altitude", () => {
  const { garden } = setup(),
    p = new T.Vector3();
  garden.cast(4, p, 0, names);
  expect(garden.update(0.1, p, names)).toContain("5 秒");
  p.x = 4;
  expect(garden.castingWindow(2, p)).toMatchObject({
    center: { x: 0 },
    radius: 4,
    fraction: 0.6,
    inside: false,
  });
  expect(garden.update(2.1, p, names)).toContain("回到施法點");
  p.set(3.9, 1.9, 0);
  expect(garden.castingWindow(4, p).inside).toBe(true);
  expect(garden.update(4.1, p, names)).toContain("1 秒");
  garden.cast(0, p, 4.99, names);
  expect(garden.castingWindow(4.99, p)).toBeNull();
  expect(garden.surface(p)).toBe(0);
});
it("keeps a player's original position and deadline across unrelated shrines", () => {
  const { garden } = setup();
  const p = new T.Vector3();
  garden.cast(4, p, 0, names);
  p.x = 2;
  garden.cast(3, p, 1, names, Math.random, false);
  expect(garden.update(2, p, names)).toContain("森 → 焰　鳳凰花田 · 3 秒");
  p.x = 5;
  garden.cast(0, p, 3, names, Math.random, false);
  expect(garden.surface(p)).toBe(-1);
  expect(garden.castingWindow(3, p).inside).toBe(false);
  p.x = 3;
  garden.cast(0, p, 4, names, Math.random, false);
  expect(garden.surface(p)).toBe(0);
  expect(garden.castingWindow(4, p)).toBeNull();
});
it("lets the player replace a pending opener and lets shrines start after expiry", () => {
  const { garden } = setup();
  const p = new T.Vector3();
  garden.cast(4, p, 0, names);
  garden.cast(3, p, 1, names);
  expect(garden.update(2, p, names)).toContain("星 → 泉");
  garden.cast(4, p, 6, names, Math.random, false);
  expect(garden.update(6, p, names)).toContain("森 → 焰");
});
it("explains a manual expiry but keeps automatic shrine travel quiet", () => {
  const { garden } = setup(),
    p = new T.Vector3();
  garden.cast(4, p, 0, names);
  expect(garden.update(5, p, names)).toContain("時間到了");
  expect(garden.castingWindow(5, p)).toBeNull();
  garden.cast(0, p, 5, names);
  expect(garden.surface(p)).toBe(-1);
  // Start an independent spectator tour without an active manual spell.
  garden.clear();
  garden.cast(1, p, 6, names, Math.random, false);
  p.x = 8;
  expect(garden.castingWindow(7, p)).toBeNull();
  expect(garden.update(7, p, names)).not.toContain("回到施法點");
  expect(garden.update(11, p, names)).not.toContain("時間到了");
});

it("demonstrates tour recipes without touching the player's collection or work", () => {
  const { garden } = setup();
  const p = new T.Vector3();
  const shown = garden.demonstrate(4, p, 0, names);
  expect(shown.title).toBe("鳳凰花田");
  expect(garden.update(1, p, names)).toContain("先點「森」再點「焰」");
  expect(garden.suggestedSpell).toBe("森");
  expect(garden.update(8, p, names)).toContain("圖鑑 0/6");
  expect(garden.hasEdits).toBe(false);
  expect(garden.fragment()).toBe("");
  expect(garden.scenery.count).toBe(0);
  expect(garden.demonstrate(4, p, 9, names)).toBeNull();
  // The viewer repeats the recipe, then owns the replacement.
  garden.cast(4, p, 10, names);
  p.x = 20;
  expect(garden.demonstrate(3, p, 10.5, names)).toBeNull();
  p.x = 0;
  garden.cast(0, p, 11, names);
  expect(garden.takeCreated().note).toBe("新發現 1 / 6");
  expect(garden.scenery.count).toBe(1);
  p.x = 20;
  expect(garden.demonstrate(3, p, 20, names)).toBeNull();
});
