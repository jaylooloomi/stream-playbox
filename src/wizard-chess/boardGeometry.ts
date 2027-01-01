import * as T from 'three';

// Reuse one simplified surface per shared sculpt. Weld nearby positions but
// preserve the sculptor's original split normals at the edges of armour.
const cache = new WeakMap<T.BufferGeometry, T.BufferGeometry>();
export function boardGeometry(source: T.BufferGeometry) {
  const known = cache.get(source);
  if (known) return known;
  const attr = source.getAttribute('position');
  const positions = new Float32Array(attr.count * 3);
  const welded = new Uint32Array(attr.count);
  const cells = new Map<number, number>();
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      y = attr.getY(i),
      z = attr.getZ(i);
    const key =
      Math.round(x * 72) +
      512 * Math.round(y * 72) +
      262144 * Math.round(z * 72);
    const match = cells.get(key);
    if (match === undefined) {
      cells.set(key, i);
      welded[i] = i;
      positions[3 * i] = x;
      positions[3 * i + 1] = y;
      positions[3 * i + 2] = z;
    } else {
      welded[i] = match;
      for (let j = 0; j < 3; j++)
        positions[3 * i + j] = positions[3 * match + j];
    }
  }
  const index = source.index?.array,
    keep: number[] = [];
  for (let i = 0; i < (index?.length ?? attr.count); i += 3) {
    const a = index?.[i] ?? i,
      b = index?.[i + 1] ?? i + 1,
      c = index?.[i + 2] ?? i + 2;
    if (
      welded[a] !== welded[b] &&
      welded[b] !== welded[c] &&
      welded[a] !== welded[c]
    )
      keep.push(a, b, c);
  }
  const result = new T.BufferGeometry();
  result.setAttribute('position', new T.BufferAttribute(positions, 3));
  result.setAttribute('normal', source.getAttribute('normal'));
  result.setIndex(keep);
  cache.set(source, result);
  return result;
}
