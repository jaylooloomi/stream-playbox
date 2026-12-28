import * as T from "three";

// Keep one buffer per geometry and terrain tile across world changes.
// Capacity grows geometrically and the active count shrinks every reset.
export function landscape(
  scene,
  grassShapes,
  foliage,
  matte,
  treeDepth,
  canopy,
  distantCanopy,
) {
  const batches = new Map(),
    color = new T.Color();
  function clear() {
    for (const tiles of batches.values())
      for (const mesh of tiles.values()) {
        mesh.count = 0;
        mesh.visible = false;
      }
  }
  function append(g, tint, matrix) {
    if (!batches.has(g)) batches.set(g, new Map());
    const tiles = batches.get(g);
    const grass = grassShapes.has(g);
    const e = matrix.elements;
    // Trees form a ring around the valley. Sector bounds let Three.js skip
    // the far side behind the camera without splitting sparse terrain props.
    const tile =
      g === canopy
        ? (12 + Math.round((Math.atan2(e[12], e[14]) * 6) / Math.PI)) % 12
        : grass
          ? Math.floor(e[12] / 14) * 20 + Math.floor(e[14] / 14)
          : 0;
    let mesh = tiles.get(tile);
    if (!mesh || mesh.count === mesh.instanceMatrix.count) {
      const old = mesh;
      mesh = new T.InstancedMesh(
        g,
        grass ? foliage : matte,
        old ? old.count * 2 : 32,
      );
      mesh.count = 0;
      mesh.castShadow = !grass;
      if (!grass && treeDepth) mesh.customDepthMaterial = treeDepth;
      mesh.receiveShadow = true;
      if (old) {
        mesh.instanceMatrix.array.set(old.instanceMatrix.array);
        mesh.setColorAt(0, color);
        mesh.instanceColor.array.set(old.instanceColor.array);
        mesh.count = old.count;
        scene.remove(old);
        old.dispose();
      }
      tiles.set(tile, mesh);
      scene.add(mesh);
    }
    if (!mesh.count) {
      mesh.visible = true;
      mesh.boundingSphere = null;
    }
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.setColorAt(mesh.count, color.set(tint));
    mesh.count++;
  }
  function flush() {
    for (const tiles of batches.values())
      for (const mesh of tiles.values()) {
        if (!mesh.count) continue;
        for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, mesh.count * attr.itemSize);
          attr.needsUpdate = true;
        }
      }
  }
  // Ground plants are rooted at y=0. Only rewrite changed tiles when the
  // footprint of a lake changes, never in the per-frame foliage shader.
  function updateLakes(centers) {
    for (const shape of grassShapes) {
      const tiles = batches.get(shape);
      if (!tiles) continue;
      for (const mesh of tiles.values()) {
        const attr = mesh.instanceMatrix,
          data = attr.array;
        let changed = false;
        for (let i = 12; i < mesh.count * 16; i += 16) {
          let y = 0;
          for (const center of centers) {
            const dx = data[i] - center.x,
              dz = data[i + 2] - center.y;
            if (dx * dx + dz * dz < 3.7 ** 2) {
              y = -2;
              break;
            }
          }
          if (data[i + 1] !== y) {
            data[i + 1] = y;
            changed = true;
          }
        }
        if (changed) {
          mesh.boundingSphere = null;
          attr.needsUpdate = true;
        }
      }
    }
  }
  function updateDetail(camera, low, near, far, threshold, margin) {
    const tiles = batches.get(near);
    if (!tiles || !far) return;
    for (const mesh of tiles.values()) {
      if (!mesh.visible) continue;
      if (!mesh.boundingSphere) {
        mesh.geometry = near;
        mesh.computeBoundingSphere();
        mesh.boundingSphere.radius += margin; // Allow for wind displacement.
      }
      // Keep a three-metre buffer so camera bob does not toggle the model.
      const limit = mesh.geometry === near ? threshold : threshold - 3;
      mesh.geometry =
        low && mesh.boundingSphere.distanceToPoint(camera) > limit ? far : near;
    }
  }
  function updateCanopy(camera, low) {
    updateDetail(camera, low, canopy, distantCanopy, 15, 0.5);
  }
  function updateMeadow(camera, low, variants) {
    for (const [near, far] of variants)
      updateDetail(camera, low, near, far, 12, 0.3);
  }
  return { append, clear, flush, updateLakes, updateCanopy, updateMeadow };
}
