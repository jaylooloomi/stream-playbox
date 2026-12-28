import type { BufferGeometry } from 'three';

// Equivalent to computeVertexNormals for the dense, indexed XYZ buffers in
// our prop templates. Accumulate area-weighted normals at shared vertices.
export function updateNormals(g: BufferGeometry) {
  const index = g.index?.array;
  const { position, normal } = g.attributes;
  const p = position.array;
  const n = normal?.array;
  if (
    !index ||
    !(p instanceof Float32Array) ||
    !(n instanceof Float32Array) ||
    position.itemSize !== 3 ||
    normal.itemSize !== 3
  ) {
    g.computeVertexNormals();
    return;
  }
  n.fill(0);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3;
    const x = p[c] - p[b],
      y = p[c + 1] - p[b + 1],
      z = p[c + 2] - p[b + 2];
    const u = p[a] - p[b],
      v = p[a + 1] - p[b + 1],
      w = p[a + 2] - p[b + 2];
    const nx = y * w - z * v,
      ny = z * u - x * w,
      nz = x * v - y * u;
    for (let j = i; j < i + 3; j++) {
      const k = index[j] * 3;
      n[k] += nx;
      n[k + 1] += ny;
      n[k + 2] += nz;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i],
      y = n[i + 1],
      z = n[i + 2];
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    n[i] *= scale;
    n[i + 1] *= scale;
    n[i + 2] *= scale;
  }
  normal.needsUpdate = true;
}
