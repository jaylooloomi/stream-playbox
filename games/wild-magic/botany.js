import * as T from "three";

// The fourth channel controls which parts inherit the instance tint.
// This lets stems, golden centres and differently coloured petals share a draw.
function plantGeometry(build) {
  const vertices = [],
    tints = [];
  function triangle(a, b, c) {
    for (const [x, y, z, color, tint] of [a, b, c]) {
      vertices.push(x, y, z);
      tints.push(...new T.Color(color).toArray(), tint);
    }
  }
  build(triangle);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("plantTint", new T.Float32BufferAttribute(tints, 4));
  g.computeVertexNormals();
  return g;
}

export function grassTuft(distant = false) {
  return plantGeometry((tri) => {
    for (let i = 0; i < (distant ? 2 : 5); i++) {
      const a = i * 2.4,
        x = Math.cos(a),
        z = Math.sin(a);
      const root = (s) => [
        0.06 * x + s * 0.035 * z,
        -0.035,
        0.06 * z - s * 0.035 * x,
        0x829660,
        1,
      ];
      const reach = i === 0 ? 0.08 : 0.16 + 0.028 * i;
      tri(root(1), root(-1), [
        reach * x,
        1 - 0.128 * i,
        reach * z,
        0xffffbc,
        1,
      ]);
    }
  });
}
export function wildflower(distant = false) {
  return plantGeometry((tri) => {
    const point = (a, r, h, c, t = 0) => [
      r * Math.cos(a),
      h,
      r * Math.sin(a),
      c,
      t,
    ];
    for (let i = 0; i < 2; i++) {
      const a = (i * Math.PI) / 2;
      const base = (s) => point(a + s * Math.PI, 0.013, -0.01, 0x39532a);
      const top = (s) => point(a + s * Math.PI, 0.009, 1, 0x98be44);
      if (distant) {
        tri(base(0), base(1), top(0));
        continue;
      }
      tri(base(0), base(1), top(0));
      tri(top(0), base(1), top(1));
      tri(
        point(a, 0.01, 0.26, 0x4b7837),
        point(a + 0.41, 0.1, 0.42, 0x80ad46),
        point(a, 0.16, 0.64, 0xbfd653),
      );
    }
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const heart = point(a, 0, 1.01, 0xffce76, 1);
      const edge = (s) => point(a + s * 0.59, 0.089, 1.065, 0xffffff, 1);
      const tip = point(a, 0.166, 1.14, 0xffffff, 1);
      if (distant) {
        tri(
          heart,
          point(a + 0.62, 0.145, 1.12, 0xffffff, 1),
          point(a - 0.62, 0.145, 1.12, 0xffffff, 1),
        );
        continue;
      }
      tri(heart, edge(1), tip);
      tri(heart, tip, edge(-1));
      tri(
        point(a, 0, 1.17, 0xffee79),
        point(a + 1.257, 0.059, 1.06, 0xffae29),
        point(a, 0.059, 1.06, 0xffae29),
      );
    }
  });
}
