import * as T from "three";

// Local Y runs from the ground to the flower head. Each instance stretches
// the stem and rotates its leaves without consuming another world random draw.
export function bloom(flame, distant) {
  const positions = [],
    colors = [];
  function face(a, b, c, tint) {
    const rgb = new T.Color(tint).toArray();
    positions.push(...a, ...b, ...c);
    colors.push(...rgb, ...rgb, ...rgb);
  }
  const count = flame ? 6 : 8;
  const polar = (i, r, y, w = 0) => {
    const a = (i * 2 * Math.PI) / count;
    return [
      r * Math.sin(a) + w * Math.cos(a),
      y,
      r * Math.cos(a) - w * Math.sin(a),
    ];
  };
  for (let i = 0; i < count; i++) {
    const base = polar(i, 0.03, 1);
    const tip = polar(i, flame ? 0.39 : 0.4, flame ? 1.36 : 1.06);
    const tint = flame
      ? i % 2
        ? 0xef3017
        : 0xff5a17
      : i % 2
        ? 0xffcf34
        : 0xffa529;
    const edge = flame ? 0xff9826 : 0xffec73;
    const left = polar(i, 0.24, 1.05, -0.12),
      right = polar(i, 0.24, 1.05, 0.12);
    const rim = distant
      ? [base, left, tip, right]
      : [
          base,
          polar(i, 0.14, 0.98, -0.08),
          left,
          polar(i, 0.34, flame ? 1.2 : 1.09, flame ? -0.06 : -0.11),
          tip,
          polar(i, 0.34, flame ? 1.2 : 1.09, flame ? 0.06 : 0.11),
          right,
          polar(i, 0.14, 0.98, 0.08),
        ];
    const ridge = polar(i, 0.23, flame ? 1.18 : 1.12);
    const bottom = polar(i, 0.23, 0.92);
    for (let j = 0; j < rim.length; j++) {
      const a = rim[j],
        b = rim[(j + 1) % rim.length];
      face(
        ridge,
        a,
        b,
        j === rim.length / 2 - 1 || j === rim.length / 2 ? edge : tint,
      );
      if (!distant) face(bottom, b, a, tint);
    }
    face(
      [0, 1.25, 0],
      polar(i, 0.13, 1.05),
      polar(i + 1, 0.13, 1.05),
      i % 2 ? 0xfff6aa : 0xffdb52,
    );
    if (!distant && i % 3 === 0) {
      const root = polar(i, 0, 0.3);
      const end = polar(i, 0.29, 0.68);
      const l = polar(i, 0.15, 0.42, -0.08),
        r = polar(i, 0.15, 0.42, 0.08);
      face(root, end, l, 0x61af42);
      face(root, r, end, 0x35804b);
      face(root, l, end, 0x77ba4b);
      face(root, end, r, 0x53a642);
    }
  }
  const sides = distant ? 3 : 5;
  for (let i = 0; i < sides; i++) {
    const a = (i * count) / sides,
      b = ((i + 1) * count) / sides;
    const p = polar(a, 0.036, 0),
      q = polar(b, 0.036, 0);
    const u = polar(a, 0.026, 1.06),
      v = polar(b, 0.026, 1.06);
    face(p, q, u, 0x35804b);
    face(u, q, v, 0x35804b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
