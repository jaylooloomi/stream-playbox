import { tr } from "./lang.js";
import {
  towers as titles,
  towerPuzzles,
  attempt,
  describe,
  phase,
} from "./seals.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { tiledRoof, wallPaint, weathered } from "./craft.js";
import * as T from "three";
const { sin, cos, PI, hypot } = Math;
const V = T.Vector3;
const polar = (a, r) => new V(sin(a) * r, 0, cos(a) * r);
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
const closest = new V();
function project(a, b, p) {
  const x = b.x - a.x,
    z = b.z - a.z;
  const t = T.MathUtils.clamp(
    ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1),
    0,
    1,
  );
  return closest.set(a.x + t * x, 0, a.z + t * z);
}

export function villageLayout() {
  const towers = Array.from({ length: 10 }, (_, i) => {
    const a = (i * PI) / 5,
      p = polar(a, 26),
      door = polar(a, 21);
    const edge = (k) => polar(a + PI + (k * PI) / 10, 3).add(p);
    const walls = Array.from({ length: 18 }, (_, j) => [
      edge(j + 1),
      edge(j + 2),
    ]);
    return { a, p, door, walls };
  });
  const radius = 0.51,
    clearance = radius - 1e-6;
  // Adjacent points on this ring leave 3.95*cos(π/8) metres to the
  // centre, enough to clear the 3 m wall and the player's radius.
  const waypoints = towers.flatMap(({ a, door, p }) => [
    door,
    p,
    ...Array.from({ length: 7 }, (_, i) =>
      polar(a + ((i - 3) * PI) / 4, 3.95).add(p),
    ),
  ]);
  function clear(a, b) {
    for (const tower of towers) {
      if (dist(project(a, b, tower.p), tower.p) > 3.55) continue;
      for (const [c, d] of tower.walls) {
        if (
          dist(project(a, b, c), c) < clearance ||
          dist(project(a, b, d), d) < clearance ||
          dist(project(c, d, a), a) < clearance ||
          dist(project(c, d, b), b) < clearance
        )
          return false;
        const side = (u, v, w) =>
          (v.x - u.x) * (w.z - u.z) - (v.z - u.z) * (w.x - u.x);
        if (
          side(a, b, c) * side(a, b, d) < 0 &&
          side(c, d, a) * side(c, d, b) < 0
        )
          return false;
      }
    }
    return true;
  }
  const edges = waypoints.map((a) =>
    waypoints.filter((b) => a !== b && clear(a, b)),
  );
  function route(start, end) {
    // Preserve identity for moving targets. Only adjust a click inside a wall.
    if (!clear(end, end)) {
      end = end.clone();
      for (let i = 0; i < 6 && !clear(end, end); i++)
        collide(end, radius + 0.03);
    }
    if (clear(start, end)) return [end];
    // A* measures the distance walked, including the final approach through the doorway.
    const open = new Set([start]),
      costs = new Map([[start, 0]]),
      parent = new Map();
    const estimate = (p) => costs.get(p) + dist(p, end);
    while (open.size) {
      const current = [...open].reduce((a, b) =>
        estimate(a) < estimate(b) ? a : b,
      );
      if (current === end) {
        const result = [];
        for (let p = end; p !== start; p = parent.get(p)) result.unshift(p);
        return result;
      }
      open.delete(current);
      const candidates =
        current === start
          ? waypoints.filter((p) => clear(start, p))
          : [...edges[waypoints.indexOf(current)]];
      if (clear(current, end)) candidates.push(end);
      for (const next of candidates) {
        const score = costs.get(current) + dist(current, next);
        if (score >= (costs.get(next) ?? Infinity)) continue;
        costs.set(next, score);
        parent.set(next, current);
        open.add(next);
      }
    }
    return [end];
  }
  function collide(p, padding = radius) {
    for (const tower of towers) {
      if (dist(p, tower.p) > 3.7) continue;
      for (const [a, b] of tower.walls) {
        const q = project(a, b, p),
          r = dist(q, p);
        if (r < 1e-8) {
          // On the wall centreline favour the exterior side.
          const d = dist(p, tower.p);
          p.x += ((p.x - tower.p.x) * padding) / d;
          p.z += ((p.z - tower.p.z) * padding) / d;
        } else if (r < padding) {
          p.x += (p.x - q.x) * (padding / r - 1);
          p.z += (p.z - q.z) * (padding / r - 1);
        }
      }
    }
  }
  return { towers, route, collide, clear };
}

// Bake identical stationary furnishings once and share them across all rooms.
function combine(parts, simplified) {
  const geometries = parts.map((mesh) => {
    const source = simplified?.get(mesh.geometry) ?? mesh.geometry;
    const g = source.index ? source.toNonIndexed() : source.clone();
    mesh.updateMatrix();
    g.applyMatrix4(mesh.matrix);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3)
      mesh.material.color.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    return g;
  });
  const mesh = new T.Mesh(
    mergeGeometries(geometries),
    new T.MeshStandardMaterial({ vertexColors: true }),
  );
  mesh.receiveShadow = true;
  return mesh;
}
const box = new T.BoxGeometry();
// The completed seal sits just above the carpet, below the spell decal.
function starInlay() {
  const points = [],
    colors = [];
  function face(a, b, c, color) {
    points.push(...a, ...b, ...c);
    const tint = new T.Color(color).toArray();
    colors.push(...tint, ...tint, ...tint);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    const point = (r, w = 0) => [
      r * sin(a) + w * cos(a),
      0,
      r * cos(a) - w * sin(a),
    ];
    const tip = point(i % 2 ? 1.38 : 1.76),
      root = point(0.32);
    face(root, point(0.71, -0.21), tip, 0xf2ae43);
    face(root, tip, point(0.71, 0.21), 0xffedab);
    const mark = point(1.82);
    face(mark, point(1.94, -0.08), point(2.06), 0xffedab);
    face(mark, point(2.06), point(1.94, 0.08), 0xffedab);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true }));
}
export function createVillage(
  scene,
  layout,
  { tube, cone, gem, ring, glow },
  part,
  colors,
  names,
) {
  const { towers } = layout;
  const chambers = [];
  const inlay = starInlay();
  const furnishings = [];
  const sphere = new T.SphereGeometry(1, 16, 10);
  // Keep the same instruments, colours and placement visible through the door.
  const simplified = new Map([
    [sphere, new T.SphereGeometry(1, 8, 5)],
    [ring, new T.TorusGeometry(1, 0.035, 3, 16)],
    [tube, new T.CylinderGeometry(1, 1, 1, 8)],
  ]);
  const palettes = [0x3589af, 0x8b5286, 0x408273, 0xa35935, 0x514f98];
  const beacon = new T.MeshBasicMaterial({ color: 0xfff2ad });
  const haze = new T.SpriteMaterial({
    map: glow,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const litGlass = new T.MeshBasicMaterial({ color: 0xffcf69 });
  const wallMaterial = new T.MeshStandardMaterial();
  wallMaterial.onBeforeCompile = (shader) => weathered(shader, wallPaint);
  const roofs = palettes.map(tiledRoof);
  const ornament = new T.MeshStandardMaterial({
    color: 0xe9af54,
    metalness: 0.42,
    roughness: 0.35,
  });
  for (const tower of towers) {
    const kind = chambers.length % 5;
    const room = new T.Group();
    scene.add(room);
    room.position.copy(tower.p);
    room.rotation.y = tower.a;
    const roof = new T.Group();
    room.add(roof);
    const panels = new T.InstancedMesh(box, wallMaterial, 18 * 7);
    const o = new T.Object3D();
    const pieces = [];
    for (let j = 0; j < 18; j++) {
      const a = PI + ((j + 1.5) * PI) / 10;
      const blocks = [];
      function block(r, y, w, h, d, color, glass = false, along = 0, tilt = 0) {
        o.position.set(
          r * sin(a) + along * cos(a),
          y,
          r * cos(a) - along * sin(a),
        );
        o.rotation.set(tilt, a + tilt, 0);
        o.scale.set(w, h, d);
        o.updateMatrix();
        blocks.push([o.matrix.clone(), new T.Color(color), glass]);
      }
      block(2.96, 2, 0.99, 4, 0.18, j % 2 ? 0xf2cea1 : 0xecc89c);
      block(2.96, 0.22, 1, 0.44, 0.36, 0x715669);
      block(2.96, 3.83, 1, 0.22, 0.36, 0x553c42);
      if (j % 3 === 1) {
        block(2.96, 1.91, 0.74, 1.62, 0.29, 0x54333c);
        block(2.96, 1.91, 0.58, 1.44, 0.32, 0xffcb57, true);
        block(2.96, 1.91, 0.08, 1.44, 0.36, 0x553c42);
        block(2.96, 1.91, 0.58, 0.09, 0.36, 0x553c42);
        // Window boxes share the wall draw and its 126-instance allowance.
        block(3.2, 1.02, 0.84, 0.17, 0.24, 0x7a4b39);
        block(3.21, 1.14, 0.76, 0.12, 0.2, 0x5c8f45);
        for (const [k, tint] of [
          0xffd35c, 0xff7d8c, 0xfff1dc, 0xff9a54,
        ].entries())
          block(
            3.23,
            1.24 + 0.035 * (k % 2),
            0.13,
            0.13,
            0.13,
            tint,
            false,
            (k - 1.5) * 0.2,
            0.72,
          );
      } else block(2.96, 2, 0.12, 3.9, 0.35, 0x674037);
      pieces.push({ a, blocks });
    }
    const windows = new T.InstancedMesh(box, litGlass, 6);
    windows.boundingSphere = new T.Sphere(new V(0, 2, 0), 4);
    room.add(panels, windows);
    panels.castShadow = true;
    panels.receiveShadow = true;
    // The cutaway changes instance count but never exceeds the tower envelope.
    panels.boundingSphere = new T.Sphere(new V(0, 2, 0), 4);
    const floor = part(room, tube, 0x915d46, 0, 0.02, 0, 3, 0.12);
    floor.receiveShadow = true;
    part(room, tube, palettes[kind], 0, 0.09, 0, 2.25, 0.045);
    part(room, ring, ornament, 0, 0.13, 0, 2.13).rotation.x = PI / 2;
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4;
      part(
        room,
        gem,
        ornament,
        1.86 * sin(a),
        0.14,
        1.86 * cos(a),
        0.12,
        0.04,
        0.26,
      ).rotation.y = a;
    }
    const cap = part(roof, cone, roofs[kind], 0, 5.45, 0, 3.6, 3.1);
    cap.castShadow = true;
    part(roof, tube, ornament, 0, 3.98, 0, 3.56, 0.15);
    part(roof, cone, 0x353559, 0, 7, 0, 1.18, 2.4);
    const spire = part(roof, gem, ornament, 0, 8.4, 0, 0.24, 0.6);
    const halo = new T.Sprite(haze);
    halo.position.copy(spire.position);
    roof.add(halo);
    const glyphs = [-1, 1].map((side) => {
      part(room, tube, 0x695373, side * 1.18, 0.49, 1.26, 0.37, 0.86);
      part(room, tube, ornament, side * 1.18, 0.92, 1.26, 0.43, 0.11);
      return part(
        room,
        gem,
        new T.MeshBasicMaterial(),
        side * 1.18,
        1.53,
        1.26,
        0.26,
        0.45,
      );
    });
    // Each chamber has a distinct instrument next to the crystal stands.
    const accent = palettes[kind];
    for (const side of [-1, 1]) {
      const x = side * 2.12;
      if (kind === 0) {
        part(room, tube, accent, x, 1.23, 0, 0.64, 0.08).rotation.z =
          Math.PI / 2;
        part(room, ring, ornament, x, 1.23, 0, 0.66).rotation.y = Math.PI / 2;
        part(room, tube, ornament, x, 0.39, 0, 0.075, 0.77);
      } else if (kind === 1) {
        for (let j = 0; j < 5; j++) {
          const h = 0.86 + j * 0.38;
          part(room, tube, ornament, x, h / 2, (j - 2) * 0.31, 0.115, h);
          part(room, tube, accent, x, h, (j - 2) * 0.31, 0.14, 0.08);
        }
      } else if (kind === 2) {
        part(room, tube, 0x623945, x, 0.49, 0, 0.34, 0.84);
        for (let j = 0; j < 7; j++) {
          const a = (j * Math.PI * 2) / 7;
          part(
            room,
            sphere,
            side > 0 ? 0x80c692 : 0xfca277,
            x + Math.cos(a) * 0.24,
            1.06,
            Math.sin(a) * 0.24,
            0.135,
            0.45,
            0.135,
          ).rotation.z = -Math.cos(a) * 0.8;
        }
      } else if (kind === 3) {
        part(room, cone, ornament, x, 0.6, 0, 0.42, 0.96);
        part(room, cone, ornament, x, 1.56, 0, 0.42, 0.96).rotation.z = Math.PI;
        for (const y of [0.13, 2.04])
          part(room, tube, 0x573433, x, y, 0, 0.53, 0.14);
        for (const z of [-0.48, 0.48])
          part(room, tube, ornament, x, 1.06, z, 0.038, 1.9);
      } else {
        part(room, tube, accent, x, 0.46, 0, 0.28, 0.88);
        part(room, sphere, 0x78a5ed, x, 1.47, 0, 0.39);
        for (const tilt of [-0.7, 0.7])
          part(room, ring, ornament, x, 1.47, 0, 0.65).rotation.x = tilt;
      }
    }
    const fixed = room.children.filter(
      (m) => m.isMesh && !m.isInstancedMesh && !glyphs.includes(m),
    );
    furnishings[kind] ??= {
      near: combine(fixed),
      far: combine(fixed, simplified).geometry,
    };
    room.remove(...fixed);
    const interior = furnishings[kind].near.clone();
    room.add(interior);
    const seal = inlay.clone();
    seal.visible = false;
    seal.position.y = 0.119;
    room.add(seal);
    chambers.push({
      seal,
      interior,
      kind,
      tower,
      panels,
      pieces,
      roof,
      glyphs,
      windows,
      spire,
      halo,
      mask: -1,
    });
  }
  let inside,
    shadowRevision = 0,
    score = 0,
    notice = "",
    until = 0;
  function reset(random) {
    shadowRevision++;
    score = 0;
    inside = null;
    until = 0;
    const puzzles = towerPuzzles(
      chambers.map((c) => c.kind),
      random,
    );
    chambers.forEach((chamber, i) => {
      Object.assign(chamber, puzzles[i]);
      chamber.seal.visible = false;
    });
  }
  function cast(id, time) {
    if (!inside || inside.step === 2) return false;
    const result = attempt(inside, id, time);
    if (result === "solved") {
      score++;
      notice =
        score === 3
          ? tr("三塔共鳴 · 星夜降臨")
          : score === 10
            ? tr("十塔全亮 ✧ 獲得十星冠")
            : tr("封印解除") + " ✧ " + score + " / " + (score < 3 ? 3 : 10);
      until = time + 2;
    }
    return result;
  }
  function update(pos, cam, time, waitingForStar = false) {
    const previous = inside;
    inside = null;
    for (const c of chambers) {
      const { tower, roof, pieces, panels } = c;
      const d = dist(pos, tower.p);
      if (d < 2.6) {
        inside = c;
        // Echo and clock timing starts only when the clue can be read.
        if (waitingForStar) c.epoch = time;
        if (previous !== c) {
          c.epoch = time;
          c.retry = 0;
          until = 0;
        }
      }
      const cut = d < 5 || dist(project(pos, cam, tower.p), tower.p) < 3.75;
      roof.visible = !cut;
      const { near, far } = furnishings[c.kind];
      const threshold = c.interior.geometry === far ? 17 : 21;
      c.interior.geometry =
        !cut && cam.distanceToSquared(tower.p) > threshold * threshold
          ? far
          : near.geometry;
      const yaw = Math.atan2(cam.x - tower.p.x, cam.z - tower.p.z) - tower.a;
      const mask = cut
        ? pieces.reduce(
            (m, { a }, i) => m | (d >= 5 || cos(a - yaw) > -0.14 ? 1 << i : 0),
            0,
          )
        : 0;
      const lit = c.step === 2;
      c.seal.visible = lit && cut;
      if (lit) c.halo.scale.setScalar(4.6 + 0.4 * sin(time * 2 + tower.a));
      if (mask !== c.mask || c.lit !== lit) {
        shadowRevision++;
        c.lit = lit;
        c.halo.visible = lit;
        c.spire.material = lit ? beacon : ornament;
        c.windows.visible = lit;
        let paneCount = 0;
        c.mask = mask;
        let n = 0;
        pieces.forEach(({ blocks }, j) => {
          if (mask & (1 << j)) return;
          for (const [mat, color, glass] of blocks) {
            if (lit && glass) {
              c.windows.setMatrixAt(paneCount++, mat);
              continue;
            }
            panels.setMatrixAt(n, mat);
            panels.setColorAt(n++, color);
          }
        });
        c.windows.count = paneCount;
        c.windows.instanceMatrix.needsUpdate = true;
        panels.count = n;
        panels.instanceMatrix.needsUpdate = true;
        if (panels.instanceColor) panels.instanceColor.needsUpdate = true;
      }
      c.glyphs.forEach((g, j) => {
        g.rotation.y = time;
        g.position.y = 1.53 + 0.1 * sin(time * 3 + j);
        const active = waitingForStar ? -1 : phase(c, time);
        const solved = c.step === 2;
        const index = c.kind === 0 ? 1 - j : j;
        const hidden =
          c.kind === 4 || (c.kind === 1 && (inside !== c || active !== j));
        const glowing = c.kind === 3 && inside === c && active === j;
        g.material.color.set(
          solved
            ? 0xffffff
            : hidden
              ? 0x756585
              : index < c.step
                ? 0xffffff
                : glowing
                  ? 0xffcd35
                  : colors[c.clues[j]],
        );
        g.scale.y =
          !solved &&
          inside === c &&
          (c.kind === 1 ? active === j : index === c.step)
            ? 0.56
            : 0.32;
        if (glowing) g.scale.y = 0.72;
      });
    }
    if (time < until) return notice;
    if (inside && inside.step < 2)
      return tr`${tr(titles[inside.kind])}塔` + "　" + inside.step + " / 2";
    if (score === 10) return tr("十塔全亮 · 回到谷地");
    return score >= 3
      ? tr("星夜降臨") + " ✧ " + score + " / 10"
      : tr("探索星塔") + "　" + score + " / 3";
  }
  return {
    reset,
    cast,
    update,
    victory(time) {
      if (!inside || inside.step !== 2 || time >= until) return "";
      const title = tr`${tr(titles[inside.kind])}塔已亮`;
      if (score === 10) return title + " ✦ " + tr("十塔全亮");
      if (score === 3) return title + " ✦ " + tr("星夜降臨");
      return (
        title +
        " · " +
        (score < 3
          ? tr`再亮 ${3 - score} 座迎星夜`
          : tr`再亮 ${10 - score} 座全亮`)
      );
    },
    clue(time) {
      return inside ? describe(inside, time, names) : "";
    },
    get night() {
      return score >= 3;
    },
    get crowned() {
      return score === chambers.length;
    },
    get shadowRevision() {
      return shadowRevision;
    },
    get inside() {
      return inside;
    },
    chambers,
  };
}
