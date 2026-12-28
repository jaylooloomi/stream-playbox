import { tr } from "./lang.js";
import { discoveries } from "./discoveries.js";
import { moveMote } from "./motes.js";
import { butterflyWing } from "./wing.js";
import { bloom } from "./bloom.js";
import * as T from "three";
import { stream } from "./seasons.js";

// Each pair is reversible. The second element determines the habitat.
export const recipes = [
  ["森", "鳳凰花田"],
  ["星", "冰晶湖"],
  ["夢", "金蝶花海"],
  ["泉", "浮星群島"],
  ["焰", "火楓林"],
  ["日", "月光菇圈"],
];
const duration = 5,
  radius = 4;
const patchLimit = 8;

// Mixed-radix selection covers all 6! orders. following() flips seed parity,
// so consecutive empty valleys always start on different recipes.
export function sceneryOrder(seed) {
  const remaining = recipes.map((_, id) => id);
  const order = [];
  while (remaining.length) {
    const index = seed % remaining.length;
    seed = Math.floor(seed / remaining.length);
    order.push(remaining.splice(index, 1)[0]);
  }
  return order;
}
const hues = [0xff572d, 0x59edff, 0xffca32, 0xad96ff, 0xe55a27, 0xff88e9];
export function decodeLayout(hash) {
  if (!/^#garden1=(?:[A-Za-z0-9_-]{12}){1,8}$/.test(hash)) return null;
  const raw = atob(hash.slice(9).replaceAll("-", "+").replaceAll("_", "/"));
  const data = new DataView(
    Uint8Array.from(raw, (c) => c.charCodeAt(0)).buffer,
  );
  const sites = [];
  for (let i = 0; i < data.byteLength; i += 9) {
    const id = data.getUint8(i);
    const pos = new T.Vector3(
      data.getInt16(i + 1) / 100,
      0,
      data.getInt16(i + 3) / 100,
    );
    if (
      id >= recipes.length ||
      pos.length() > 33.01 ||
      sites.some((s) => s.pos.distanceTo(pos) < 5.985)
    )
      return null;
    sites.push({ id, pos, seed: data.getUint32(i + 5) });
  }
  return sites;
}
export function habitats(scene, shapes) {
  const lakeCenters = Array.from({ length: patchLimit }, () => new T.Vector2());
  const lakeCount = { value: 0 };
  const markers = [];
  let scenery;
  let order = sceneryOrder(0);
  function syncSites() {
    scenery = undefined;
    markers.length = 0;
    const previous = lakeCount.value;
    lakeCount.value = 0;
    for (const { id, group } of patches) {
      markers.push({
        point: group.position,
        color: "#" + hues[id].toString(16).padStart(6, "0"),
      });
      if (id === 1 || id === 3)
        lakeCenters[lakeCount.value++].set(group.position.x, group.position.z);
    }
    if (previous || lakeCount.value)
      shapes.updateLakes?.(lakeCenters.slice(0, lakeCount.value));
  }
  const wing = butterflyWing();
  const flowers = new Map();
  const patches = [],
    serials = recipes.map(() => 0),
    found = discoveries("wild-magic.discoveries.v1", recipes.length),
    view = new T.Frustum(),
    projection = new T.Matrix4(),
    dummy = new T.Object3D();
  let last = null,
    suggestedSpell = null,
    suggestingDiscovery = false,
    visitCelebrationUntil = 0,
    notice = "",
    until = 0;
  let created = null;
  let demonstrated = -1;
  let previous = null;
  let undone = false;
  function dispose(group) {
    for (const m of group.children) {
      m.dispose();
      m.material.dispose();
    }
  }
  function forgetPrevious() {
    if (!previous) return;
    for (const patch of previous) {
      if (!patches.includes(patch)) dispose(patch.group);
    }
    previous = null;
    undone = false;
  }
  function swapLayout(time) {
    const restore = previous;
    previous = patches.slice();
    for (const patch of patches)
      if (!restore.includes(patch)) scene.remove(patch.group);
    for (const patch of restore)
      if (!patches.includes(patch)) scene.add(patch.group);
    patches.splice(0, patches.length, ...restore);
    syncSites();
    last = null;
    undone = !undone;
    notice = undone ? tr("已復原地景") : tr("已重做地景");
    until = time + 3;
    return true;
  }
  function remove(index = 0) {
    const { group } = patches.splice(index, 1)[0];
    scene.remove(group);
    if (!previous) dispose(group);
  }
  function overlaps(patch, pos) {
    return patch.group.position.distanceToSquared(pos) < 36;
  }
  function patchName(patch) {
    const suffix = serials[patch.id] > 1 ? " #" + patch.number : "";
    return tr(recipes[patch.id][1]) + suffix;
  }
  // Eight slots for six kinds guarantees a duplicate. Keep the last
  // personally planted example even if a visitor also supplied that kind.
  function spareIndex() {
    return patches.findIndex((p) =>
      patches.some(
        (other) =>
          other !== p && other.id === p.id && (!p.authored || other.authored),
      ),
    );
  }
  function replacementHint(pos) {
    let count = 0,
      first;
    for (const patch of patches) {
      if (!overlaps(patch, pos)) continue;
      first ??= patch;
      count++;
    }
    if (count > 1) return tr`將取代附近 ${count} 片地景`;
    if (first) return tr`將取代${patchName(first)}`;
    if (patches.length >= patchLimit)
      return tr`地景已滿 · 將取代${patchName(patches[spareIndex()])}`;
    return "";
  }
  function create(id, pos, time, seed, importing = false) {
    const random = stream(seed);
    if (!importing) {
      for (let j = patches.length - 1; j >= 0; j--) {
        if (overlaps(patches[j], pos)) remove(j);
      }
    }
    if (patches.length >= patchLimit) remove(spareIndex());
    const group = new T.Group(),
      layers = new Map();
    group.position.set(pos.x, 0, pos.z);
    scene.add(group);
    function add(
      shape,
      color,
      x,
      y,
      z,
      w,
      h,
      d = w,
      tilt = 0,
      yaw = 0,
      glow = false,
    ) {
      const key = shape + glow;
      if (!layers.has(key)) layers.set(key, { shape, glow, items: [] });
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, yaw, tilt, "YXZ");
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      layers.get(key).items.push([dummy.matrix.clone(), new T.Color(color)]);
    }
    const hue = hues[id];
    const lake = id === 1 || id === 3;
    if (lake) {
      add("surface", 0xffffff, 0, 0.035, 0, 3.6, 0.08);
      for (let i = 0; i < 40; i++)
        add(
          "ball",
          0x8994a2,
          3.6 * Math.cos(i),
          0.1,
          3.6 * Math.sin(i),
          0.38,
          0.23,
        );
    }
    let phase;
    for (let k = 0; k < (id === 4 ? 7 : 26); k++) {
      const a = k * 2.4,
        r = 1.4 + random() * 2,
        x = r * Math.cos(a),
        z = r * Math.sin(a),
        h = 0.45 + random() * 0.64;
      if (k === 0) phase = r * Math.PI;
      switch (id) {
        case 0:
        case 2:
          add("bloom", 0xffffff, x, 0, z, 1, h, 1, 0, a);
          break;
        case 1:
          add(
            "gem",
            0x56dfef,
            x,
            h * 0.82,
            z,
            0.27,
            h,
            0.27,
            ((k % 3) - 1) * 0.24,
            a,
          );
          add("gem", 0xe5ffff, x, h * 1.62, z, 0.08, 0.18, 0.08, 0, 0, true);
          break;
        case 3:
          add("cone", 0x645287, x, h, z, 0.37, 0.68, 0.37, Math.PI);
          add("tube", 0x8bd485, x, h + 0.35, z, 0.37, 0.08);
          add("gem", 0xffed97, x, h + 0.68, z, 0.09, 0.18, 0.09, 0, 0, true);
          break;
        case 4:
          add("tube", 0x6b352a, x, h, z, 0.12, h * 2);
          for (let j = 0; j < 6; j++)
            add(
              "ball",
              j % 2 ? hue : 0xff9e28,
              x + 0.48 * Math.cos(j),
              2 * h + j * 0.14,
              z + 0.48 * Math.sin(j),
              0.7,
              0.44,
            );
          break;
        case 5:
          add("tube", 0xffedde, x, h / 2, z, 0.11, h);
          add("ball", hue, x, h, z, 0.4, 0.26);
          for (let j = 0; j < 4; j++)
            add(
              "ball",
              0xfffbde,
              x + 0.22 * Math.sin(j * 1.57),
              h + 0.21,
              z + 0.22 * Math.cos(j * 1.57),
              0.055,
              0.04,
              0.055,
              0,
              0,
              true,
            );
      }
    }
    for (const { shape, glow, items } of layers.values()) {
      if (shape === "bloom" && !flowers.has(id))
        flowers.set(id, [bloom(id === 0, false), bloom(id === 0, true)]);
      const m = new T.InstancedMesh(
        shape === "bloom"
          ? flowers.get(id)[0]
          : shape === "surface"
            ? shapes.tube
            : shapes[shape],
        glow
          ? new T.MeshBasicMaterial()
          : new T.MeshStandardMaterial({
              flatShading: true,
              map: shape === "surface" ? (shapes.surfaces?.[id] ?? null) : null,
              vertexColors: shape === "bloom",
            }),
        items.length,
      );
      if (id === 4 && shape === "ball") {
        m.material.onBeforeCompile = (shader) => {
          shader.uniforms.walker = { value: pos };
          shader.vertexShader =
            "uniform vec3 walker;\n" +
            shader.vertexShader.replace(
              "#include <project_vertex>",
              `
            vec3 center = (modelMatrix * instanceMatrix[3]).xyz;
            vec3 line = cameraPosition - walker - vec3(0.,1.2,0.);
            vec3 offset = center - walker - vec3(0.,1.2,0.);
            float along = clamp(dot(offset,line)/max(dot(line,line),0.01),0.,1.);
            transformed *= mix(.12,1.,smoothstep(.62,1.55,length(offset-along*line)));
            #include <project_vertex>`,
            );
        };
      }
      items.forEach(([mat, c], i) => {
        m.setMatrixAt(i, mat);
        m.setColorAt(i, c);
      });
      group.add(m);
    }
    const motes = new T.InstancedMesh(
      id === 2 ? wing : [0, 1, 3].includes(id) ? shapes.gem : shapes.ball,
      id === 2
        ? new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
        : new T.MeshBasicMaterial({
            color: [0xffb344, 0xe7ffff, 0xffeb65, 0xffed97, 0xff7732, 0xffb7fa][
              id
            ],
          }),
      24,
    );
    motes.frustumCulled = false;
    group.add(motes);
    // Cover the full leaf drift, canopy and emergence animation, not just the
    // initial instance positions. The group never moves after placement.
    const bounds = new T.Sphere(group.position.clone().setY(1.5), 5.5);
    // Use simplified blooms and pebbles for small, distant instances.
    // Keep the outline of maple crowns, lakeside rocks and mushroom caps.
    const details = group.children.filter(
      (mesh) =>
        mesh.geometry === flowers.get(id)?.[0] ||
        (mesh.geometry === shapes.ball && mesh.material.isMeshBasicMaterial),
    );
    patches.push({
      seed,
      visiting: importing,
      visited: false,
      number: ++serials[id],
      group,
      motes,
      time,
      id,
      phase,
      bounds,
      details,
      distant: false,
    });
    syncSites();
  }
  function inRange(pos) {
    // A floating island changes altitude without moving the caster on the map.
    return Math.hypot(last.pos.x - pos.x, last.pos.z - pos.z) < radius;
  }
  function remaining(time) {
    return last ? Math.max(0, duration - (time - last.time)) : 0;
  }
  return {
    lakeCenters,
    lakeCount,
    markers,
    get hasEdits() {
      return patches.some((p) => p.authored);
    },
    get scenery() {
      if (!scenery) {
        const planted = new Set(
          patches.filter((p) => p.authored).map((p) => p.id),
        );
        scenery = {
          count: planted.size,
          missing: order.find((id) => !planted.has(id)) ?? -1,
          label: tr`六景同堂 ${planted.size}/${recipes.length}`,
        };
      }
      return scenery;
    },
    get missingKinds() {
      return order.filter(
        (id) => !patches.some((p) => p.authored && p.id === id),
      );
    },
    get missingScenery() {
      return this.scenery.missing;
    },
    needsSpace(pos) {
      return (
        this.missingScenery !== -1 &&
        patches.some((p) => p.authored && overlaps(p, pos))
      );
    },
    get full() {
      return patches.length >= patchLimit;
    },
    get spareTitle() {
      return this.full ? patchName(patches[spareIndex()]) : "";
    },
    practiceRecipe(pos) {
      const id = this.surface(pos);
      if (
        id < 0 ||
        !(found.has(id) || patches.some((p) => p.id === id && p.visited))
      )
        return null;
      const [first, title] = recipes[id];
      return { first, title };
    },
    clearing(pos, shrines, allowReplacement = false) {
      if (
        (this.full && !allowReplacement) ||
        !patches.some((p) => overlaps(p, pos))
      )
        return null;
      // Search the open meadow inside the tower ring. Leave room for the
      // stopping tolerance and for small movements during the second spell.
      const point = new T.Vector3();
      const inward = Math.atan2(-pos.x, -pos.z);
      for (let radius = 2; radius <= 54; radius++) {
        for (let i = 0; i < 32; i++) {
          const angle = inward + (i * Math.PI) / 16;
          point.set(
            pos.x + radius * Math.sin(angle),
            0,
            pos.z + radius * Math.cos(angle),
          );
          if (
            point.lengthSq() > 20 * 20 ||
            shrines.some((s) => s.p.distanceToSquared(point) < 4 * 4) ||
            patches.some(
              (p) => p.group.position.distanceToSquared(point) < 7 * 7,
            )
          )
            continue;
          return point;
        }
      }
      return null;
    },
    get newestSite() {
      return patches.at(-1)?.group.position;
    },
    // Nine bytes per site: type, centimetre coordinates and planting seed.
    fragment() {
      const shared = patches.filter((p) => !p.demo);
      if (!shared.length) return "";
      const bytes = new Uint8Array(shared.length * 9);
      const data = new DataView(bytes.buffer);
      shared.forEach(({ id, group, seed }, i) => {
        const offset = i * 9;
        data.setUint8(offset, id);
        data.setInt16(offset + 1, Math.round(group.position.x * 100));
        data.setInt16(offset + 3, Math.round(group.position.z * 100));
        data.setUint32(offset + 5, seed);
      });
      return (
        "#garden1=" +
        btoa(String.fromCharCode(...bytes))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
      );
    },
    importLayout(hash, local = false) {
      const sites = decodeLayout(hash);
      if (patches.length || !sites) return false;
      for (const site of sites) {
        create(site.id, site.pos, 0, site.seed, true);
        if (local) {
          patches.at(-1).visiting = false;
          patches.at(-1).authored = true;
        }
      }
      return true;
    },
    get undoTitle() {
      return previous && !undone ? patchName(patches.at(-1)) : "";
    },
    get redoTitle() {
      if (!undone) return "";
      const { id, number } = previous.at(-1);
      return tr(recipes[id][1]) + (number > 1 ? " #" + number : "");
    },
    undo(time) {
      if (!previous || undone) return false;
      serials[patches.at(-1).id]--;
      return swapLayout(time);
    },
    redo(time) {
      if (!undone) return false;
      serials[previous.at(-1).id]++;
      return swapLayout(time);
    },
    opener(id, time) {
      if (remaining(time) > 0) return null;
      return recipes[id][0];
    },
    castingWindow(time, pos) {
      const seconds = remaining(time);
      if (!last?.manual || !seconds) return null;
      return {
        center: last.pos,
        radius,
        fraction: seconds / duration,
        next: last.next,
        inside: inRange(pos),
      };
    },
    cast(id, pos, time, names, random = Math.random, manual = true) {
      demonstrated = -1;
      const pending = remaining(time) > 0;
      if (pending && inRange(pos) && names[last.id] === recipes[id][0]) {
        forgetPrevious();
        if (manual || last.manual) previous = patches.slice();
        create(id, pos, time, Math.floor(random() * 4294967296));
        patches.at(-1).authored = manual || last.manual;
        const fresh = found.add(id);
        if (patches.at(-1).authored)
          created = {
            title: tr(recipes[id][1]),
            recipe: tr(recipes[id][0]) + " ✦ " + tr(names[id]),
            color: hues[id],
            complete: this.missingScenery === -1,
            note:
              this.missingScenery === -1
                ? tr("六景同堂 ✦ 全部完成")
                : fresh
                  ? tr`新發現 ${found.size} / ${recipes.length}`
                  : this.scenery.label,
          };
        notice = (fresh ? tr("新發現 ✧ ") : "✧ ") + tr(recipes[id][1]);
        until = time + 3;
        last = null;
        return true;
      } else if (manual || !pending || !last.manual) {
        // Crossing a shrine may finish a recipe, but cannot replace a player's opener.
        const next = recipes.findIndex(([first]) => first === names[id]);
        last = { id, next, time, pos: pos.clone(), manual };
        until = 0;
      }
      return false;
    },
    // The tour may decorate an untouched valley, never one with player or
    // visitor scenery, a pending spell, or an available undo.
    demonstrate(first, pos, time, names, random = Math.random) {
      const id = recipes.findIndex(([name]) => name === names[first]);
      if (
        previous ||
        last?.manual ||
        this.full ||
        patches.some((p) => !p.demo || overlaps(p, pos))
      )
        return null;
      create(id, pos, time, Math.floor(random() * 4294967296));
      patches.at(-1).demo = true;
      last = null;
      demonstrated = id;
      notice =
        tr`換你試試 · 先點「${tr(names[first])}」再點「${tr(names[id])}」`;
      until = time + 7;
      return {
        id,
        title: tr(recipes[id][1]),
        recipe: tr(names[first]) + " ✦ " + tr(names[id]),
        color: hues[id],
        note: tr("巡遊魔法"),
      };
    },
    takeCreated() {
      const result = created;
      created = null;
      return result;
    },
    inviting(time) {
      return demonstrated >= 0 && time < until;
    },
    get suggestedSpell() {
      return suggestedSpell;
    },
    get suggestingDiscovery() {
      return suggestingDiscovery;
    },
    update(time, pos, names, reduced = false, camera) {
      suggestedSpell = null;
      suggestingDiscovery = false;
      let visits = 0,
        arrived = false,
        shared = 0;
      for (const patch of patches) {
        if (!patch.visiting) continue;
        shared++;
        const center = patch.group.position;
        if (
          !patch.visited &&
          Math.hypot(pos.x - center.x, pos.z - center.z) <= 1.5
        ) {
          patch.visited = true;
          arrived = true;
        }
        if (patch.visited) visits++;
      }
      if (arrived && visits === shared && shared > 1)
        visitCelebrationUntil = time + 4;
      if (camera && patches.length) {
        camera.updateMatrixWorld();
        view.setFromProjectionMatrix(
          projection.multiplyMatrices(
            camera.projectionMatrix,
            camera.matrixWorldInverse,
          ),
        );
      }
      for (const patch of patches) {
        const { group, motes, id } = patch,
          age = time - patch.time;
        group.visible = !camera || view.intersectsSphere(patch.bounds);
        if (!group.visible) continue;
        if (shapes.distantBall && patch.details.length) {
          // Separate thresholds prevent flicker as the touring camera bobs.
          const distant =
            !!camera &&
            camera.position.distanceToSquared(patch.bounds.center) >
              (patch.distant ? 13 ** 2 : 15 ** 2);
          if (patch.distant !== distant) {
            patch.distant = distant;
            for (const mesh of patch.details) {
              const pair = flowers.get(id);
              mesh.geometry =
                pair && !mesh.material.isMeshBasicMaterial
                  ? pair[Number(distant)]
                  : distant
                    ? shapes.distantBall
                    : shapes.ball;
            }
          }
        }
        group.scale.y =
          Math.min(1, age * 1.6) +
          0.08 * Math.sin(age * 7) * Math.exp(-age * 2);
        group.scale.y = Math.max(0.001, group.scale.y);
        if (reduced) group.scale.y = 1;
        if (reduced && patch.frozen) continue;
        patch.frozen = reduced;
        for (let j = 0; j < motes.count; j++) {
          moveMote(dummy, id, j, reduced ? 0 : age, patch.phase);
          dummy.updateMatrix();
          motes.setMatrixAt(j, dummy.matrix);
        }
        motes.instanceMatrix.needsUpdate = true;
      }
      if (this.inviting(time)) suggestedSpell = recipes[demonstrated][0];
      const seconds = remaining(time);
      if (
        last &&
        last.manual &&
        seconds === 0 &&
        time - last.time < duration + 1.6
      ) {
        suggestedSpell = names[last.id];
        return tr`時間到了 · 再施放「${tr(suggestedSpell)}」起手`;
      }
      const near = seconds > 0 && inRange(pos);
      if (seconds > 0 && last.manual && !near)
        return tr`回到施法點｜點雷達橘圈 ${Math.ceil(seconds)}秒`;
      const next = near ? last.next : -1;
      if (shared > 1 && !near && time >= until) {
        if (visits < shared)
          return tr`探訪 ${visits}/${shared} · 點圖鑑選下一站`;
        if (time < visitCelebrationUntil)
          return tr`✦ 探訪完成 ${visits}/${shared} · 點開圖鑑`;
      }
      const collected = found.size === recipes.length;
      const missing =
        collected || this.missingScenery === -1
          ? this.missingScenery
          : recipes.findIndex(
              (_, i) =>
                !found.has(i) && !patches.some((p) => p.authored && p.id === i),
            );
      const nextMissing = missing === -1 ? this.missingScenery : missing;
      if (
        time >= until &&
        !near &&
        nextMissing !== -1 &&
        !(shared && collected)
      ) {
        suggestingDiscovery = true;
        suggestedSpell = recipes[nextMissing][0];
      }
      if (time >= until && !near) {
        if (this.missingScenery === -1)
          return this.scenery.label + " ✦ " + tr("點圖鑑留念");
        if (collected && suggestedSpell)
          return (
            this.scenery.label + " · " + tr`試試 ${tr(suggestedSpell)} 術起手`
          );
      }
      const hint =
        time < until
          ? notice
          : near
            ? tr(names[last.id]) +
              " → " +
              tr(names[next]) +
              "　" +
              tr(recipes[next][1]) +
              (last.manual ? " · " + tr`${Math.ceil(seconds)} 秒` : "")
            : collected
              ? tr("全圖鑑完成 ✧")
              : found.size
                ? tr`試試 ${tr(suggestedSpell)} 術起手`
                : tr`點「${tr(suggestedSpell)}」施放第一道魔法`;
      const warning = near && last.manual && replacementHint(pos);
      return warning
        ? hint + "\n" + warning
        : tr`圖鑑 ${found.size}/6` + "　" + hint;
    },
    sites(id, pos, measure = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)) {
      return patches
        .filter((patch) => patch.id === id)
        .map(({ group: { position: point }, number, visiting, visited }) => ({
          point,
          visiting,
          visited,
          number,
          numbered: serials[id] > 1,
          distance: measure(pos, point),
        }))
        .sort((a, b) => a.distance - b.distance);
    },
    titleAt(point) {
      const patch = patches.find(({ group }) => group.position === point);
      if (!patch) return "";
      return patchName(patch);
    },
    surface(pos) {
      for (let j = patches.length - 1; j >= 0; j--) {
        const { group, id } = patches[j];
        if (
          Math.hypot(pos.x - group.position.x, pos.z - group.position.z) <= 3.6
        )
          return id;
      }
      return -1;
    },
    refreshDiscoveries: found.refresh,
    entries(names) {
      return recipes.map(([first, title], i) =>
        found.has(i)
          ? tr(first) +
            " → " +
            tr(names[i]) +
            "　" +
            tr(title) +
            (i === 1 ? " · " + tr("滑行") : i === 3 ? " · " + tr("浮空") : "")
          : patches.some((p) => p.id === i)
            ? tr(title) +
              " · " +
              (patches.some((p) => p.id === i && !p.demo)
                ? tr("來訪地景")
                : tr("巡遊地景")) +
              (patches.some((p) => p.id === i && (p.visited || p.demo))
                ? " · " + tr`${tr(first)} 術起手`
                : "")
            : tr(first) + " → ？　" + tr("尚未發現"),
      );
    },
    clear(seed = 0) {
      order = sceneryOrder(seed);
      demonstrated = -1;
      visitCelebrationUntil = 0;
      forgetPrevious();
      while (patches.length) remove();
      syncSites();
      serials.fill(0);
      last = null;
      until = 0;
    },
  };
}
