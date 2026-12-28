import { tr } from "./lang.js";
import * as T from "three";

// Orbit the central meadow until the player answers the fox's call.
export function foxEncounter(
  scene,
  part,
  { ball, cone, gem, ring },
  colors,
  names,
  layout,
) {
  const fox = new T.Group();
  scene.add(fox);
  const fur = new T.MeshStandardMaterial({ color: 0xf57430 }),
    cream = new T.MeshStandardMaterial({ color: 0xffedcc }),
    black = new T.MeshStandardMaterial({ color: 0x302336 });
  const mark = new T.MeshBasicMaterial();
  const body = part(fox, ball, fur, 0, 0.56, 0, 0.34, 0.36, 0.63);
  part(fox, ball, cream, 0, 0.52, 0.38, 0.29, 0.33, 0.27);
  part(fox, ball, fur, 0, 0.95, 0.47, 0.47, 0.43, 0.39);
  part(fox, ball, cream, 0, 0.84, 0.78, 0.28, 0.18, 0.22);
  part(fox, ball, black, 0, 0.91, 0.98, 0.074, 0.05, 0.05);
  const legs = [];
  for (const side of [-1, 1]) {
    part(fox, cone, fur, 0.28 * side, 1.36, 0.46, 0.19, 0.53).rotation.z =
      -0.19 * side;
    part(fox, cone, black, 0.32 * side, 1.54, 0.46, 0.065, 0.18).rotation.z =
      -0.19 * side;
    part(fox, ball, black, 0.207 * side, 1, 0.813, 0.047, 0.069, 0.036);
    for (const end of [-1, 1])
      legs.push(
        part(fox, ball, black, side * 0.19, 0.26, 0.33 * end, 0.09, 0.26, 0.1),
      );
  }
  const tail = new T.Group();
  tail.position.set(0, 0.52, -0.38);
  fox.add(tail);
  part(tail, ball, fur, 0, 0.18, -0.42, 0.23, 0.24, 0.54).rotation.x = 0.48;
  part(tail, cone, cream, 0, 0.42, -0.87, 0.2, 0.48).rotation.x = -1.07;
  const badge = part(fox, gem, mark, 0, 2.03, 0, 0.2, 0.36, 0.2);
  const hoop = part(fox, ring, mark, 0, 0.025, 0, 1.14);
  hoop.rotation.x = Math.PI / 2;
  const point = fox.position;
  const retreat = new T.Vector3();
  let backing;
  let state, deadline, phase, sign, id, elapsed, waypoint;
  let offered;
  function clear() {
    state = "waiting";
    backing = false;
    waypoint = null;
    fox.visible = false;
    elapsed = 0;
  }
  clear();
  function distance(p) {
    return Math.hypot(point.x - p.x, point.z - p.z);
  }
  function canBond(p) {
    return state === "wild" && distance(p) <= 3;
  }
  function orbit() {
    point.set(10 * Math.sin(phase), 0, 10 * Math.cos(phase));
    fox.rotation.y = phase + (sign * Math.PI) / 2;
  }
  return {
    point,
    canBond,
    clear,
    get active() {
      return state === "wild";
    },
    get friend() {
      return state === "friend";
    },
    get element() {
      return id;
    },
    start(p, time, random = Math.random) {
      if (state !== "waiting") return;
      state = "wild";
      deadline = time + 20;
      offered = false;
      fox.visible = true;
      sign = random() < 0.5 ? -1 : 1;
      id = Math.floor(random() * 6);
      phase = Math.atan2(p.x, p.z) + sign * 0.95;
      mark.color.set(colors[id]);
      hoop.visible = true;
      orbit();
    },
    cast(spell, p) {
      if (!canBond(p) || spell !== id) return false;
      state = "friend";
      hoop.visible = false;
      return true;
    },
    update(p, time, dt) {
      if (state === "waiting") return "";
      if (state === "wild" && time >= deadline) {
        state = "gone";
        fox.visible = false;
      }
      if (state === "gone")
        return time < deadline + 3 ? tr("星狐已離開 · 下輪再遇") : "";
      const d = distance(p);
      let running = false;
      if (state === "wild") {
        running = !canBond(p);
        if (running) {
          phase += sign * dt * 0.32;
          orbit();
        } else fox.rotation.y = Math.atan2(p.x - point.x, p.z - point.z);
        // The first visible spell cue deserves a full response window,
        // including when the fox itself moved into range this frame.
        if (!offered && canBond(p)) {
          offered = true;
          deadline = Math.max(deadline, time + 3);
        }
      } else {
        // Keep the current detour until the next corner or a clear sightline.
        if (!layout || layout.clear(point, p)) waypoint = null;
        else if (!waypoint || distance(waypoint) < 0.001) {
          const next = layout.route(point, p)[0];
          waypoint = next && layout.clear(point, next) ? next : point;
        }
        if (waypoint || d >= 1.6) backing = false;
        if (!waypoint && !backing && d < 1.2) {
          const away =
            d > 0.01
              ? Math.atan2(point.x - p.x, point.z - p.z)
              : fox.rotation.y + Math.PI;
          for (const offset of [0, 1, -1, 2, -2, Math.PI]) {
            const a = away + offset;
            retreat.set(p.x + 1.65 * Math.sin(a), 0, p.z + 1.65 * Math.cos(a));
            if (
              retreat.length() > 33 ||
              (layout &&
                (!layout.clear(point, retreat) || !layout.clear(p, retreat)))
            )
              continue;
            backing = true;
            break;
          }
        }
        const goal = waypoint || (backing ? retreat : p);
        const remaining = distance(goal);
        const travel = remaining - (waypoint || backing ? 0 : 1.7);
        if (travel > 0.001) {
          running = true;
          if (!backing)
            fox.rotation.y = Math.atan2(goal.x - point.x, goal.z - point.z);
          const step = Math.min(travel, dt * (backing ? 4 : 12)) / remaining;
          point.x += (goal.x - point.x) * step;
          point.z += (goal.z - point.z) * step;
        } else backing = false;
        if (!waypoint && (!running || backing) && distance(p) > 0.01) {
          const delta =
            Math.atan2(p.x - point.x, p.z - point.z) - fox.rotation.y;
          fox.rotation.y +=
            Math.atan2(Math.sin(delta), Math.cos(delta)) *
            (1 - Math.exp(-10 * dt));
        }
      }
      elapsed += dt * (running ? 13 : 3);
      point.y = Math.abs(Math.sin(elapsed)) * (running ? 0.14 : 0.03);
      body.rotation.x = 0.08 * Math.sin(elapsed);
      tail.rotation.y = 0.32 * Math.cos(elapsed);
      legs.forEach(
        (leg, i) =>
          (leg.rotation.x =
            (i === 0 || i === 3 ? 1 : -1) *
            Math.sin(elapsed) *
            (running ? 0.68 : 0.04)),
      );
      badge.rotation.y = time * 2;
      badge.position.y = 1.98 + 0.09 * Math.sin(time * 4);
      if (state === "friend") return tr("星狐同行 · 奔跑加速");
      return (
        (canBond(p)
          ? tr`施放「${tr(names[id])}」結伴`
          : tr`追星狐 · ${Math.ceil(distance(p))} m`) +
        "　" +
        tr`${Math.ceil(deadline - time)} 秒`
      );
    },
  };
}
