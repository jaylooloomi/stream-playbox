import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 把不會動的零件依材質合併，大幅減少 draw call（陰影也會少畫一輪）。
 * skip 內的物件與看不見的物件保持原樣。回傳新幾何，交給呼叫端釋放。
 */
export function mergeStatic(root: THREE.Group, skip: readonly THREE.Object3D[] = []): THREE.BufferGeometry[] {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const groups = new Map<string, { mat: THREE.Material; cast: boolean; receive: boolean; meshes: THREE.Mesh[] }>();
  const visit = (o: THREE.Object3D): void => {
    if (!o.visible || skip.includes(o)) return;
    if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !Array.isArray(o.material)) {
      const m = o.material as THREE.Material;
      const names = Object.keys(o.geometry.attributes).sort().join();
      const key = `${m.uuid}|${o.castShadow}|${o.receiveShadow}|${names}`;
      const g = groups.get(key) ?? { mat: m, cast: o.castShadow, receive: o.receiveShadow, meshes: [] };
      g.meshes.push(o);
      groups.set(key, g);
    }
    o.children.forEach(visit);
  };
  visit(root);
  const made: THREE.BufferGeometry[] = [];
  for (const { mat, cast, receive, meshes } of groups.values()) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      const mx = inv.clone().multiply(m.matrixWorld);
      g.applyMatrix4(mx);
      // 鏡射的零件面向會反，要把三角形繞序翻回來
      if (mx.determinant() < 0) {
        for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) {
          for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) {
            const t = a.array[(i + 1) * a.itemSize + c];
            a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c];
            a.array[(i + 2) * a.itemSize + c] = t;
          }
        }
      }
      return g;
    });
    const geo = mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    if (!geo) continue;
    meshes.forEach((m) => m.removeFromParent());
    const out = new THREE.Mesh(geo, mat);
    out.castShadow = cast;
    out.receiveShadow = receive;
    root.add(out);
    made.push(geo);
  }
  return made;
}
