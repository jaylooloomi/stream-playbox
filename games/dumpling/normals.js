import { BufferAttribute } from "three";

// Same arithmetic as BufferGeometry.computeVertexNormals for indexed meshes,
// on the arrays directly. The wrapper and both gloves are rebuilt every frame,
// where Three's per-vertex accessors took over half of all script time.
export function vertexNormals(geometry) {
  const { position } = geometry.attributes;
  let { normal } = geometry.attributes;
  if (!normal) {
    normal = new BufferAttribute(new Float32Array(position.count * 3), 3);
    geometry.setAttribute("normal", normal);
  }
  const p = position.array, n = normal.array, index = geometry.index.array;
  n.fill(0);
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2];
    const bx = p[b], by = p[b + 1], bz = p[b + 2];
    const ux = p[c] - bx, uy = p[c + 1] - by, uz = p[c + 2] - bz;
    const vx = p[a] - bx, vy = p[a + 1] - by, vz = p[a + 2] - bz;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z;
    n[b] += x; n[b + 1] += y; n[b + 2] += z;
    n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i], y = n[i + 1], z = n[i + 2];
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    n[i] = x * scale; n[i + 1] = y * scale; n[i + 2] = z * scale;
  }
  normal.needsUpdate = true;
}
