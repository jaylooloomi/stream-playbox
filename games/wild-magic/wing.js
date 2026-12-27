import * as T from "three";

// One half of a butterfly in the XZ plane, hinged along the body at x=0.
export function butterflyWing() {
  const points = [],
    colors = [];
  function triangle(a, b, c, tint) {
    const color = new T.Color(tint);
    for (const [x, z] of [a, b, c]) {
      points.push(x, 0, z);
      colors.push(color.r, color.g, color.b);
    }
  }
  function lobe(root, rim, tint) {
    const inner = rim.map(([x, z]) => [x * 0.85, z * 0.85 + root[1] * 0.15]);
    for (let i = 1; i < rim.length; i++) {
      triangle(root, inner[i - 1], inner[i], i === 2 ? 0xfff8aa : tint);
      triangle(inner[i - 1], rim[i - 1], rim[i], 0x763124);
      triangle(inner[i - 1], rim[i], inner[i], 0x763124);
    }
  }
  lobe(
    [0, 0],
    [
      [0.03, 0.58],
      [0.66, 1],
      [1, 0.92],
      [0.96, 0.29],
      [0.68, -0.04],
      [0.03, -0.17],
    ],
    0xffd539,
  );
  lobe(
    [0, -0.17],
    [
      [0.68, -0.04],
      [0.76, -0.45],
      [0.49, -0.88],
      [0.14, -0.68],
      [0.03, -0.28],
    ],
    0xff962b,
  );
  triangle([0, -0.72], [0.085, 0.18], [0, 0.63], 0x54213a);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return geometry;
}
