import { towers } from "./seals.js";

export function towerRoutes(position, chambers, route) {
  const rules = ["反轉順序", "記住亮光", "找出搭檔", "抓準時機", "找出缺字"];
  return towers.map((name, kind) => {
    const sites = chambers.filter((c) => c.kind === kind);
    const open = sites.filter((c) => c.step < 2);
    let goal = null,
      distance = Infinity;
    for (const { tower } of open) {
      const metres = routeDistance(position, route(position, tower.p));
      if (metres < distance) {
        distance = metres;
        goal = tower.p;
      }
    }
    return {
      title: name + "塔 · " + rules[kind],
      progress: sites.length - open.length + "/" + sites.length,
      goal,
      distance,
    };
  });
}

// The player's path can go around the entire tower to reach its door.
export function routeLabel(
  position,
  path,
  shrines,
  chambers,
  names,
  habitat = "",
) {
  const goal = path.at(-1);
  if (!goal) return "";
  const chamber = chambers.find((c) => c.tower.p === goal);
  const shrine = shrines.find((s) => s.p === goal);
  if (!chamber && !shrine && !habitat) return "";
  const title =
    habitat || (chamber ? towers[chamber.kind] + "塔" : names[shrine.i] + "壇");
  const metres = routeDistance(position, path);
  if (metres <= 0.35) return "抵達" + title;
  return title + " · " + Math.ceil(metres) + " m";
}

export function routeDistance(position, path) {
  let metres = 0;
  let from = position;
  for (const to of path) {
    metres += Math.hypot(to.x - from.x, to.z - from.z);
    from = to;
  }
  return metres;
}

// Use the actual cutaway geometry, so hidden roof sections never intercept taps.
export function pickDestination(ray, floor, shrines, chambers) {
  const ground = ray.intersectObject(floor, false)[0];
  let nearest = ground?.distance ?? Infinity;
  let goal = ground?.point.setY(0).clampLength(0, 33);
  function consider(mesh, destination) {
    if (!mesh.visible) return;
    const hit = ray.intersectObject(mesh, false)[0];
    if (hit && hit.distance < nearest) {
      nearest = hit.distance;
      goal = destination;
    }
  }
  for (const shrine of shrines) {
    consider(shrine.stone, shrine.p);
    consider(shrine.halo, shrine.p);
    for (const step of shrine.steps) consider(step, shrine.p);
  }
  for (const { tower, panels, windows, roof } of chambers) {
    consider(panels, tower.p);
    consider(windows, tower.p);
    if (roof.visible)
      for (const part of roof.children)
        if (part.isMesh) consider(part, tower.p);
  }
  return goal;
}
