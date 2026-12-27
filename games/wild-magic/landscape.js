import * as T from "three";

// Keep one buffer per geometry and terrain tile across world changes.
// Capacity grows geometrically and the active count shrinks every reset.
export function landscape(scene, grassShapes, foliage, matte, treeDepth) {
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
    const tile = grass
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
  return { append, clear, flush };
}
