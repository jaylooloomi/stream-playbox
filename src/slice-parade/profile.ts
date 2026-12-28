import * as T from 'three';

// Local Y is the feed axis. Adjacent slices share exactly the same end profile.
export function profile(
  type: string,
  count: number,
  index: number,
  seed: number,
) {
  return section(type, index / count, (index + 1) / count, seed);
}

/** Any stretch of a food, from u0 (front) to u1 (back) of its whole length. */
export function section(
  type: string,
  u0: number,
  u1: number,
  seed: number,
  segments = 3,
) {
  const block = ['cake', 'salmon', 'cheese', 'jelly'].includes(type);
  const round = ['melon', 'citrus', 'kiwi', 'onion', 'dragon'].includes(type);
  const g = new T.CylinderGeometry(1, 1, 1, 48, segments);
  const { position: p, uv } = g.attributes;
  const side = g.groups[0].count;
  const indices = g.index!;
  const firstCap = indices.getX(side + 2);
  // CylinderGeometry duplicates the cap centres before the rim.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    // Exact at both rims, so neighbouring sections always meet.
    const u = y === 0.5 ? u0 : y === -0.5 ? u1 : u0 + (0.5 - y) * (u1 - u0);
    const a = Math.atan2(x, z);
    const taper = round
      ? Math.sqrt(1 - 0.86 * (2 * u - 1) ** 2)
      : type === 'bread' || type === 'veg' || type === 'meat'
        ? 1 - 0.45 * Math.pow(2 * u - 1, 6)
        : 1;
    const power = block ? 0.25 : type === 'bread' ? 0.74 : 1;
    const shape = (v: number) =>
      Math.sign(v) * Math.pow(Math.abs(v) < 1e-6 ? 0 : Math.abs(v), power);
    const ripple = block
      ? 1
      : 1 +
        0.018 * Math.sin(5 * a + seed + u * 3) +
        0.013 * Math.cos(9 * a + seed);
    const h =
      type === 'salmon'
        ? 0.48
        : type === 'bread' || type === 'cheese'
          ? 0.74
          : 1;
    const bend = type === 'veg' ? 0.24 * Math.sin(Math.PI * u) : 0;
    p.setXYZ(
      i,
      shape(x) * taper * h * ripple,
      y,
      shape(z) * taper * ripple + bend,
    );
    if (i < firstCap)
      uv.setXY(i, 1 - u, block ? 0.5 + 0.5 * shape(x) : uv.getX(i));
    else if (block) uv.setXY(i, 0.5 + shape(z) * 0.5, 0.5 + shape(x) * 0.5);
  }
  g.computeVertexNormals();
  g.computeBoundingBox();
  return g;
}
