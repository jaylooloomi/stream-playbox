import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
type P = [number, number, number];
type Node = T.Object3D;
type Mat = T.Material;
const V = T.Vector3,
  pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos;
const metal = (color: number, metalness = 0.12, roughness = 0.47) =>
  new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    side: T.DoubleSide,
  });
const pearl = metal(0xf3e3c9),
  cream = metal(0xd6bc99),
  ash = metal(0x907459),
  umber = metal(0x573c29),
  gold = metal(0xe2b574, 0.48, 0.29),
  bright = metal(0xffe3aa, 0.36, 0.31),
  navy = metal(0x161e34),
  ink = metal(0x111321),
  blue = metal(0x164b88, 0.32);
const light = new T.MeshBasicMaterial({ color: 0x6adaff });
const orb = new T.SphereGeometry(1, 16, 10),
  gem = new T.OctahedronGeometry(1);
function group(o: Node, x = 0, y = 0, z = 0, id = '') {
  const g = new T.Group();
  o.add(g);
  g.position.set(x, y, z);
  g.name = id;
  return g;
}
function mesh(o: Node, g: T.BufferGeometry, m: Mat) {
  const a = new T.Mesh(g, m);
  o.add(a);
  return a;
}
function bead(
  o: Node,
  m: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  g: T.BufferGeometry = orb,
) {
  const a = mesh(o, g, m);
  a.position.set(x, y, z);
  a.scale.set(w, h, d);
  return a;
}
function surface(
  o: Node,
  m: Mat,
  nu: number,
  nv: number,
  f: (u: number, v: number) => P,
) {
  const p = [],
    idx = [],
    uv = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv,
        k = j * (nu + 1) + i;
      p.push(...f(u, v));
      uv.push(u, v);
      if (i && j) idx.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(o, g, m);
}
function line(o: Node, m: Mat, r: number, ...points: P[]) {
  const c = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
  return mesh(
    o,
    new T.TubeGeometry(c, Math.max(6, points.length * 2), r, 5, false),
    m,
  );
}
function row(n: number, f: (t: number) => P) {
  return Array.from({ length: n + 1 }, (_, i) => f(i / n));
}
// Oval sections allow for a sloped lower lip and overlapping articulated plates.
type Section = [number, number, number, number?, number?];
function shell(o: Node, m: Mat, ...sections: Section[]) {
  surface(o, m, 24, sections.length - 1, (u, v) => {
    const [y, w, d, z = 0, drop = 0] =
      sections[Math.round(v * (sections.length - 1))];
    const a = 2 * pi * u;
    return [
      sin(a) * w,
      y - drop * Math.pow(Math.abs(cos(a)), 4),
      cos(a) * d + z,
    ];
  });
}
function lip(
  o: Node,
  m: Mat,
  y: number,
  w: number,
  d: number,
  z = 0,
  drop = 0,
  r = 0.004,
) {
  line(
    o,
    m,
    r,
    ...row(32, (u) => [
      w * sin(2 * pi * u),
      y - drop * cos(2 * pi * u) ** 4,
      z + d * cos(2 * pi * u),
    ]),
  );
}
function shape(o: Node, m: Mat, z: number, xy: number[], h = 0.006) {
  const s = new T.Shape();
  for (let i = 0; i < xy.length; i += 2)
    i ? s.lineTo(xy[i], xy[i + 1]) : s.moveTo(xy[i], xy[i + 1]);
  s.closePath();
  const a = mesh(
    o,
    new T.ExtrudeGeometry(s, {
      depth: h,
      bevelThickness: 0.0018,
      bevelSize: 0.0016,
      bevelSegments: 2,
    }),
    m,
  );
  a.position.z = z;
  return a;
}
function filigree(o: Node, x: number, y: number, z: number, size: number) {
  const g = group(o, x, y, z);
  for (let i = 0; i < 4; i++) {
    const petal = group(g);
    petal.rotation.z = (i * pi) / 2;
    line(
      petal,
      gold,
      0.002,
      ...row(12, (u) => [
        0.34 * size * sin(2 * pi * u),
        size * (0.62 + 0.37 * cos(2 * pi * u)),
        0,
      ]),
    );
  }
  bead(g, bright, 0, 0, 0, 0.22 * size);
}
function pin(o: Node, x: number, y: number, z: number, r: number) {
  bead(o, umber, x, y, z, r, r, r * 0.55);
  bead(o, gold, x, y, z + 0.002, r * 0.88, r * 0.88, r * 0.61);
  bead(o, blue, x, y, z + r * 0.45, r * 0.71, r * 0.71, r * 0.49, gem);
  bead(o, light, x - r * 0.16, y + r * 0.22, z + r * 0.79, r * 0.105);
}
function lancet(
  o: Node,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const g = group(o, x, y, z);
  const xy = [
    -w,
    -h,
    -w,
    0.31 * h,
    -w * 0.78,
    h * 0.61,
    0,
    h,
    w * 0.78,
    h * 0.61,
    w,
    0.31 * h,
    w,
    -h,
  ];
  shape(g, bright, 0, xy);
  shape(g, navy, 0.007, xy).scale.set(0.84, 0.91, 1);
  filigree(g, 0, h * 0.38, 0.018, w * 0.6);
  for (const s of [-1, 1])
    line(
      g,
      gold,
      0.002,
      [0, -h * 0.89, 0.016],
      [0, -0.12 * h, 0.016],
      [s * w * 0.39, h * 0.13, 0.016],
      [s * 0.81 * w, -0.13 * h, 0.016],
    );
}
// Tapered swept locks with a raised longitudinal ridge.
function lock(o: Node, m: Mat, width: number, pts: P[]) {
  const path = new T.CatmullRomCurve3(pts.map((p) => new V(...p)));
  const f = (u: number, v: number): P => {
    const p = path.getPoint(v),
      d = path.getTangent(v),
      r = width * (0.028 + Math.pow(sin(pi * v), 0.45)) * (1.27 - 0.64 * v);
    const a = u * 2 * pi;
    return [p.x + r * cos(a), p.y + r * d.z * sin(a), p.z - r * d.y * sin(a)];
  };
  surface(o, m, 10, 28, f);
  for (const u of [0.015, 0.49])
    line(
      o,
      m === ash ? cream : bright,
      0.0016,
      ...row(21, (v) => f(u, 0.045 + 0.88 * v)),
    );
}
function horse(o: Node) {
  const neck = group(o, 0, 0.984, -0.006);
  neck.rotation.y = 0.41;
  shell(
    neck,
    pearl,
    [-0.059, 0.126, 0.112],
    [0.013, 0.106, 0.099],
    [0.108, 0.071, 0.079, -0.028],
    [0.191, 0.065, 0.071, -0.011],
    [0.249, 0.045, 0.054, 0.019],
    [0.263, 0, 0, 0.025],
  );
  // The bridge of the nose runs forward from the poll, narrowing before the nostrils.
  const head = group(neck, 0, 0.213, 0.012);
  head.rotation.x = 0.552;
  const cross: Section[] = [
    [-0.093, 0, 0],
    [-0.077, 0.046, 0.049],
    [-0.046, 0.068, 0.078],
    [0.001, 0.079, 0.086],
    [0.042, 0.075, 0.081, -0.005],
    [0.091, 0.061, 0.062, -0.006],
    [0.155, 0.042, 0.044, 0.001],
    [0.195, 0.047, 0.042],
    [0.217, 0.041, 0.036],
    [0.23, 0.021, 0.021],
    [0.232, 0, 0],
  ];
  surface(head, pearl, 36, cross.length - 1, (u, v) => {
    const [z, w, h, y = 0] = cross[Math.round(v * (cross.length - 1))];
    return [-sin(u * pi * 2) * w, y + cos(u * pi * 2) * h, z];
  });
  bead(head, pearl, 0, -0.042, 0.022, 0.071, 0.06, 0.071);
  bead(head, cream, 0, -0.027, 0.174, 0.041, 0.024, 0.053);
  line(
    head,
    gold,
    0.004,
    [0, 0.084, -0.004],
    [0, 0.083, 0.036],
    [0, 0.059, 0.106],
    [0, 0.044, 0.159],
  );
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.043, 0.05, -0.022);
    ear.rotation.x = -0.81;
    ear.rotation.z = -s * 0.19;
    shell(
      ear,
      pearl,
      [0, 0.018, 0.021],
      [0.039, 0.02, 0.015],
      [0.086, 0.001, 0.001],
    );
    shape(ear, ash, 0.014, [-0.011, 0.017, 0.012, 0.017, 0, 0.073]);
    bead(
      head,
      umber,
      s * 0.042,
      -0.003,
      0.199,
      0.006,
      0.012,
      0.017,
    ).rotation.x = 0.32;
    line(
      head,
      ash,
      0.002,
      [s * 0.037, -0.021, 0.165],
      [s * 0.042, -0.022, 0.2],
      [s * 0.025, -0.019, 0.224],
      [0, -0.019, 0.228],
    );
    const eye = group(head, s * 0.067, 0.024, 0.059);
    eye.rotation.y = s * 1.14;
    eye.rotation.z = s * 0.17;
    bead(eye, umber, 0, 0, 0, 0.031, 0.014, 0.006);
    bead(eye, ink, 0, 0, 0.003, 0.024, 0.011, 0.008);
    bead(eye, light, 0, 0, 0.01, 0.016, 0.006, 0.004);
    line(
      head,
      gold,
      0.004,
      [s * 0.058, 0.049, -0.051],
      [s * 0.078, 0.036, 0.021],
      [s * 0.063, 0.04, 0.076],
      [s * 0.032, 0.036, 0.138],
      [s * 0.021, 0.032, 0.181],
    );
    line(
      head,
      bright,
      0.003,
      [s * 0.059, -0.033, -0.053],
      [s * 0.077, -0.029, 0.018],
      [s * 0.064, -0.011, 0.066],
      [s * 0.04, 0.001, 0.15],
    );
    for (let i = 0; i < 4; i++) {
      const q = 0.38 + 0.342 * i;
      line(
        neck,
        i % 2 ? gold : cream,
        0.0036,
        [s * 0.117 * sin(q), -0.027, 0.109 * cos(q)],
        [s * 0.101 * sin(q), 0.031, 0.096 * cos(q) - 0.005],
        [s * 0.074 * sin(q), 0.111, 0.082 * cos(q) - 0.028],
        [s * 0.07 * sin(q), 0.173, 0.076 * cos(q) - 0.018],
      );
    }
    line(
      neck,
      gold,
      0.006,
      [s * 0.061, 0.212, 0.045],
      [s * 0.072, 0.16, -0.006],
      [s * 0.073, 0.114, -0.049],
      [s * 0.106, 0.004, -0.046],
    );

    for (let i = 0; i < 7; i++) {
      const y = 0.279 - 0.017 * i,
        x = s * (0.009 + i * 0.008),
        z = -0.284 - 0.036 * i;
      lock(neck, [cream, pearl, ash, cream][i % 4], 0.024 + (i % 3) * 0.004, [
        [x * 0.52, y - 0.024, 0.021],
        [x, y + 0.038, -0.071],
        [x * 1.2, y + 0.027, -0.148],
        [x * 1.26, y - 0.036 - i * 0.016, -0.236],
        [x * 1.55, y - 0.053 - i * 0.023, z + 0.025],
        [
          x * 1.79,
          y - 0.021 - i * 0.043 + 0.029 * sin(i * 5),
          z - 0.029 + 0.029 * sin(i * 3.1),
        ],
      ]);
    }
  }
}
function cloak(o: Node) {
  const f = (u: number, t: number): P => {
    const a = u * 2 - 1,
      phase = a * 13 + t * 3.6;
    const wave = sin(phase) + 0.36 * sin(phase * 2);
    return [
      a * (0.18 + 0.238 * t) + 0.024 * wave * t - 0.012 * t * t,
      0.969 -
        0.874 * t +
        0.042 * t * sin(phase + 0.86) -
        0.024 * a * t +
        0.037 * t * (1 - t) * sin(13 * t),
      -0.122 -
        0.214 * t * t -
        0.179 * t +
        0.068 * a * a +
        0.079 * wave * (0.16 + t) -
        0.094 * sin(t * 9) * t,
    ];
  };
  surface(o, navy, 104, 36, f);
  for (const t of [0.919, 0.934, 0.98, 0.993])
    line(o, t > 0.99 ? bright : gold, 0.003, ...row(100, (u) => f(u, t)));
  for (const u of [0, 0.019, 0.981, 1])
    line(o, gold, 0.0035, ...row(28, (t) => f(u, t)));
  for (let i = 0; i < 18; i++) {
    const u = (i + 0.5) / 18;
    line(
      o,
      gold,
      0.0019,
      ...row(20, (k) =>
        f(u + 0.019 * sin(2 * pi * k), 0.957 + 0.018 * cos(2 * pi * k)),
      ),
    );
    if (i % 3 === 0)
      line(
        o,
        gold,
        0.002,
        ...row(20, (k) =>
          f(u + 0.023 * sin(2 * pi * k), 0.854 + 0.062 * cos(2 * pi * k)),
        ),
      );
  }
  for (const s of [-1, 1])
    line(
      o,
      bright,
      0.004,
      [0, 0.887, -0.145],
      [s * 0.061, 0.808, -0.179],
      [s * 0.109, 0.86, -0.14],
      [s * 0.186, 0.975, -0.06],
    );
}
function shield(o: Node) {
  line(
    o,
    ash,
    0.015,
    [0, -0.41, 0.219],
    [0, -0.4, 0.115],
    [0, -0.308, 0.115],
    [0, -0.288, 0.213],
  );
  const g = group(o, 0.022, -0.32, 0.217);
  g.rotation.y = -0.29;
  g.rotation.z = -0.226;
  g.rotation.x = 0.024;
  g.scale.set(0.93, 1.06, 1);
  const outline = [
    0, 0.322, -0.081, 0.244, -0.166, 0.193, -0.159, 0.054, -0.12, -0.121, 0,
    -0.386, 0.12, -0.121, 0.159, 0.054, 0.166, 0.193, 0.081, 0.244,
  ];
  for (const [i, m] of [ash, bright, cream, gold, pearl].entries()) {
    const f = [1, 0.992, 0.958, 0.906, 0.878][i];
    shape(g, m, i * 0.007, outline, i === 0 ? 0.018 : 0.009).scale.set(f, f, 1);
  }
  const panel = [
    0, 0.199, -0.073, 0.116, -0.1, 0.046, -0.077, -0.099, 0, -0.297, 0.077,
    -0.099, 0.1, 0.046, 0.073, 0.116,
  ];
  shape(g, ash, 0.038, panel);
  shape(g, bright, 0.043, panel).scale.set(0.936, 0.953, 1);
  shape(g, navy, 0.05, panel).scale.set(0.871, 0.92, 1);
  for (const s of [-1, 1]) {
    line(
      g,
      bright,
      0.008,
      [0, -0.274, 0.065],
      [s * 0.012, -0.074, 0.065],
      [s * 0.029, 0.035, 0.065],
      [s * 0.058, 0.048, 0.065],
      [s * 0.089, 0.016, 0.065],
    );
    line(
      g,
      gold,
      0.004,
      [0, 0.273, 0.047],
      [s * 0.074, 0.203, 0.047],
      [s * 0.134, 0.162, 0.047],
      [s * 0.123, 0.019, 0.047],
      [s * 0.089, -0.115, 0.047],
      [0, -0.325, 0.047],
    );
    for (let i = 0; i < 6; i++)
      bead(g, bright, s * (0.14 - 0.004 * i), 0.158 - i * 0.041, 0.045, 0.0043);
    line(
      g,
      bright,
      0.006,
      [s * 0.083, 0.081, 0.066],
      [s * 0.054, 0.058, 0.066],
      [s * 0.04, 0.079, 0.066],
      [s * 0.025, 0.114, 0.066],
      [0, 0.138, 0.066],
    );
  }
  line(
    g,
    bright,
    0.006,
    ...row(72, (t) => {
      const u = 2 * pi * t,
        r = 0.046 + 0.012 * cos(4 * u);
      return [r * sin(u), 0.091 + r * cos(u), 0.068];
    }),
  );
  pin(g, 0, 0.087, 0.074, 0.009);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const a = group(g, s * (0.106 - 0.01 * j), 0.063 - j * 0.061, 0.045);
      a.scale.setScalar(0.41);
      filigree(a, 0, 0, 0, 0.021);
    }
  }
  bead(g, gold, 0, 0.224, 0.047, 0.014, 0.029, 0.007, gem);
}
function sword(o: Node) {
  shell(o, ash, [-0.096, 0.014, 0.014], [0.114, 0.014, 0.014]);
  for (let j = 0; j < 12; j++)
    lip(o, gold, -0.084 + j * 0.016, 0.014, 0.014, 0, 0, 0.002);
  const blade = [
    -0.037, 0.096, 0.037, 0.096, 0.03, 0.467, 0, 0.609, -0.03, 0.467,
  ];
  shape(o, gold, -0.009, blade, 0.018);
  for (const s of [-1, 1]) {
    const side = group(o);
    side.rotation.y = s === 1 ? 0 : pi;
    shape(side, pearl, 0.01, blade, 0.003).scale.x = 0.84;
    line(
      side,
      gold,
      0.0025,
      [0, 0.112, 0.017],
      [0, 0.341, 0.019],
      [0, 0.54, 0.015],
    );
    line(
      side,
      gold,
      0.011,
      [0, 0.081, 0],
      [s * 0.037, 0.106, 0],
      [s * 0.071, 0.089, 0],
      [s * 0.099, 0.102, 0],
    );
    pin(side, 0, 0.101, 0.016, 0.019);
  }
  bead(o, gold, 0, -0.102, 0, 0.023, 0.037, 0.022, gem);
}
function armor(o: Node) {
  shell(
    o,
    cream,
    [0.59, 0.129, 0.088],
    [0.69, 0.111, 0.078],
    [0.79, 0.119, 0.083],
    [0.88, 0.168, 0.117],
    [0.932, 0.183, 0.096],
    [0.97, 0.113, 0.086],
    [0.983, 0.069, 0.068],
  );
  for (let i = 0; i < 3; i++)
    lip(
      o,
      i === 1 ? gold : bright,
      0.721 + 0.014 * i,
      0.121,
      0.09,
      0,
      0.031,
      0.006,
    );
  pin(o, 0, 0.708, 0.097, 0.026);
  for (const s of [-1, 1]) {
    line(
      o,
      bright,
      0.011,
      [0, 0.864, 0.122],
      [s * 0.068, 0.913, 0.105],
      [s * 0.131, 0.95, 0.079],
      [s * 0.189, 0.985, 0.006],
    );
    line(
      o,
      gold,
      0.007,
      [s * 0.044, 0.807, 0.107],
      [s * 0.083, 0.888, 0.108],
      [s * 0.137, 0.924, 0.072],
      [s * 0.184, 0.956, 0.042],
    );
    line(
      o,
      gold,
      0.006,
      [s * 0.044, 0.717, 0.082],
      [s * 0.097, 0.819, 0.066],
      [s * 0.152, 0.884, 0.056],
    );
    for (let j = 0; j < 5; j++)
      bead(
        o,
        bright,
        s * (0.067 + 0.017 * j),
        0.888 + 0.012 * j,
        0.109 - 0.01 * j,
        0.004,
      );
    const skirt = group(o, s * 0.116, 0.687, 0);
    skirt.rotation.z = s * 0.26;
    for (let j = 0; j < 3; j++) {
      const panel = group(skirt, 0, -0.05 * j, 0.01 * j);
      shell(
        panel,
        pearl,
        [-0.098, 0.073, 0.121, 0, 0.027],
        [-0.012, 0.058, 0.099],
        [0.014, 0.048, 0.071],
      );
      lip(panel, gold, -0.096, 0.073, 0.121, 0, 0.027, 0.005);
      lip(panel, bright, -0.086, 0.072, 0.119, 0, 0.027, 0.002);
    }
    const tassel = group(o, s * 0.088, 0.671, 0.117);
    tassel.rotation.z = s * 0.264;
    tassel.rotation.y = s * 0.364;
    shape(
      tassel,
      gold,
      0,
      [-0.044, 0, 0.044, 0, 0.058, -0.226, 0, -0.296, -0.058, -0.226],
    );
    shape(
      tassel,
      pearl,
      0.008,
      [-0.037, 0, 0.037, 0, 0.05, -0.222, 0, -0.282, -0.05, -0.222],
    );
    for (const k of [-1, 1])
      line(
        tassel,
        gold,
        0.002,
        [k * 0.027, -0.02, 0.018],
        [k * 0.036, -0.212, 0.018],
        [0, -0.26, 0.018],
      );
  }
  const tabard = [
    -0.069, 0.672, 0.069, 0.672, 0.085, 0.383, 0, 0.296, -0.085, 0.383,
  ];
  shape(o, gold, 0.129, tabard);
  shape(o, navy, 0.138, tabard).scale.x = 0.936;
  shape(o, bright, 0.148, [0, 0.331, -0.031, 0.399, 0, 0.44, 0.031, 0.399]);
  shape(o, navy, 0.156, [0, 0.351, -0.019, 0.398, 0, 0.427, 0.019, 0.398]);
  for (const s of [-1, 1]) {
    line(
      o,
      gold,
      0.003,
      [0, 0.329, 0.16],
      [s * 0.067, 0.388, 0.16],
      [s * 0.054, 0.665, 0.16],
    );
    for (let j = 0; j < 14; j++)
      bead(
        o,
        bright,
        s * (0.057 + j * 0.0006),
        0.639 - j * 0.017,
        0.159,
        0.0028,
      );
  }
  const chest = group(o, 0, 0.828, 0.118);
  shape(
    chest,
    gold,
    0,
    [
      -0.053, -0.063, -0.065, 0.051, 0, 0.093, 0.065, 0.051, 0.053, -0.063, 0,
      -0.104,
    ],
  );
  shape(
    chest,
    navy,
    0.008,
    [
      -0.046, -0.054, -0.054, 0.046, 0, 0.082, 0.054, 0.046, 0.046, -0.054, 0,
      -0.091,
    ],
  );
  lancet(chest, 0, 0, 0.016, 0.041, 0.079);
  pin(chest, 0, 0.09, 0.023, 0.015);
  lip(o, gold, 0.974, 0.13, 0.094, 0, 0.012, 0.007);
}
function limb(root: Node, body: Node, s: number) {
  const hip = group(root, s * 0.103, 0.486, 0, s < 0 ? 'hip0' : 'hip1');
  hip.rotation.z = s * 0.157;
  const knee = group(hip, 0, -0.216, 0, s < 0 ? 'knee0' : 'knee1');
  shell(
    hip,
    cream,
    [-0.242, 0.063, 0.067],
    [-0.109, 0.082, 0.078],
    [0.02, 0.083, 0.067],
  );
  shell(
    knee,
    pearl,
    [-0.21, 0.043, 0.054],
    [-0.169, 0.041, 0.052],
    [-0.067, 0.063, 0.069],
    [0.006, 0.057, 0.071],
  );
  line(
    knee,
    gold,
    0.004,
    [0, -0.188, 0.054],
    [0, -0.112, 0.068],
    [0, -0.03, 0.075],
  );
  for (let i = 0; i < 2; i++) {
    shell(
      knee,
      cream,
      [-0.04 + i * 0.044, 0.078, 0.086, 0, 0.046],
      [0.031 + i * 0.044, 0.065, 0.071],
    );
    lip(knee, gold, -0.044 + i * 0.044, 0.078, 0.086, 0, 0.046);
  }
  bead(knee, bright, 0, 0.004, 0.086, 0.014, 0.033, 0.008, gem);
  for (const k of [-1, 1]) {
    line(
      knee,
      gold,
      0.003,
      [k * 0.053, -0.035, 0.057],
      [k * 0.031, -0.103, 0.056],
      [k * 0.012, -0.178, 0.053],
    );
    line(
      knee,
      gold,
      0.003,
      [0, 0.028, 0.091],
      [k * 0.051, -0.006, 0.062],
      [0, -0.058, 0.09],
    );
  }
  const foot = group(knee, 0, -0.227, 0);
  foot.rotation.y = s * 0.29;
  foot.rotation.z = -s * 0.155;
  shell(
    foot,
    pearl,
    [-0.035, 0.058, 0.113, 0.047],
    [-0.016, 0.06, 0.115, 0.047],
    [0.011, 0.054, 0.089, 0.027],
    [0.064, 0.048, 0.055],
    [0.079, 0, 0],
  );
  lip(foot, gold, -0.024, 0.062, 0.115, 0.047);
  lip(foot, cream, 0.034, 0.055, 0.069, 0.016, 0, 0.006);
  for (const z of [0.077, 0.109, 0.131])
    line(
      foot,
      ash,
      0.002,
      [-0.05, -0.016, z],
      [0, 0.028 - (z - 0.077) * 0.44, z],
      [0.05, -0.016, z],
    );
  const arm = group(body, s * 0.182, 0.49, 0, s < 0 ? 'right' : 'left');
  arm.rotation.z = s * 0.278;
  shell(
    arm,
    ash,
    [-0.262, 0.04, 0.053, 0.043],
    [-0.163, 0.051, 0.054, 0.013],
    [-0.093, 0.062, 0.064],
    [0.021, 0.043, 0.044],
  );
  for (let j = 0; j < 3; j++) {
    const pad = group(arm, 0, -0.046 * j, 0);
    pad.rotation.z = -s * 0.27;
    const r = 0.108 - 0.012 * j;
    shell(
      pad,
      pearl,
      [-0.023, r, r, 0.001, 0.023],
      [0.02, r * 0.85, r * 0.927],
      [0.059, r * 0.56, r * 0.64],
      [0.079, 0, 0],
    );
    lip(pad, gold, -0.02, r, r, 0.001, 0.023, 0.006);
    lip(pad, ash, -0.012, r * 0.978, r * 0.974, 0, 0.021, 0.0024);
  }
  for (const k of [-1, 1]) {
    line(
      arm,
      bright,
      0.005,
      [s * 0.012, 0.076, 0],
      [s * 0.064, 0.054, k * 0.044],
      [s * 0.096, 0.002, k * 0.038],
      [s * 0.105, -0.018, 0],
    );
    line(
      arm,
      ash,
      0.003,
      [s * 0.048, 0.048, k * 0.051],
      [s * 0.058, 0.012, k * 0.085],
      [s * 0.099, -0.013, k * 0.04],
    );
  }
  const crest = group(arm, s * 0.052, 0.019, 0.078);
  crest.rotation.y = s * 0.596;
  filigree(crest, 0, 0, 0.007, 0.035);
  pin(crest, 0, 0, 0.014, 0.013);
  pin(arm, -s * 0.051, 0.007, 0.103, 0.024);
  const cuff = group(arm, 0, -0.178, 0.022);
  cuff.rotation.x = -0.34;
  shell(
    cuff,
    pearl,
    [-0.159, 0.034, 0.037],
    [-0.051, 0.057, 0.061],
    [-0.019, 0.069, 0.067],
    [0.014, 0.046, 0.054],
  );
  for (const y of [-0.021, -0.032]) lip(cuff, gold, y, 0.067, 0.069);
  lip(cuff, gold, -0.146, 0.039, 0.041, 0, 0, 0.007);
  filigree(cuff, 0, -0.068, 0.053, 0.019);
  bead(arm, cream, 0, -0.355, 0.088, 0.046, 0.063, 0.051);
  for (let j = 0; j < 4; j++)
    bead(arm, pearl, 0, -0.384 + j * 0.019, 0.129, 0.036, 0.012, 0.018);
  const hand = group(arm, 0, -0.357, 0.106, s < 0 ? 'grip' : 'offhand');
  if (s === -1) sword(hand);
  else shield(arm);
}
// Flatten all static details within a bone. Hands, shoulders, hips and knees remain separate.
function bake(root: T.Group) {
  const bins = new Map<Mat, T.BufferGeometry[]>();
  for (const child of [...root.children]) {
    if (child.name) {
      bake(child as T.Group);
      continue;
    }
    child.updateMatrixWorld(true);
    child.traverse((a) => {
      if (!(a instanceof T.Mesh)) return;
      const g = a.geometry.index
        ? a.geometry.toNonIndexed()
        : a.geometry.clone();
      g.applyMatrix4(a.matrixWorld);
      if (!bins.has(a.material)) bins.set(a.material, []);
      bins.get(a.material)!.push(g);
    });
    root.remove(child);
  }
  for (const [m, list] of bins) {
    const geo = mergeGeometries(list);
    mesh(root, geo, m);
    for (const g of list) g.dispose();
  }
}
export function ivoryKnight(texture: T.Texture | null) {
  for (const m of [pearl, cream, navy, ash]) {
    m.map = texture;
    m.bumpMap = texture;
    m.bumpScale = 0.008;
  }
  const root = new T.Group(),
    body = group(root, 0, 0.43, 0, 'torso'),
    torso = group(body, 0, -0.43, 0);
  armor(torso);
  horse(torso);
  cloak(torso);
  for (const s of [-1, 1]) limb(root, body, s);
  bake(root);
  return root;
}
