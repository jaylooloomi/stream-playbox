import { ivoryKnight } from './ivoryKnight';
import * as T from 'three';
import type { Piece } from 'chess.js';
export * from './carving';
import {
  joint,
  V,
  pi,
  bone,
  iron,
  azure,
  ring,
  shape,
  loft,
  cord,
  plate,
  oval,
  band,
  jewel,
  star,
  battlements,
  arch,
  cube,
  diamond,
  tube,
  spike,
  ivory,
  basalt,
  gold,
  bronze,
  ice,
  lava,
  voidMat,
  silk,
  part,
  type Node,
  type Mat,
  type Point,
} from './carving';
import {
  royal,
  regalia,
  armour,
  armament,
  fireMane,
  escutcheon,
  siege,
  bake,
} from './atelier';
function mantle(o: Node, base: Mat, edge: Mat, white: boolean, long: boolean) {
  // Flared, pleated back panel with a scalloped hem and twin edge bands.
  const hem = long ? -0.358 : -0.27;
  const vertex = (u: number, t: number): Point => {
    const f = Math.sin(u * pi * 5 + t * 0.66);
    return [
      u * (0.186 + t * 0.212 + t * t * 0.1) -
        0.09 * t * t +
        0.054 * t * Math.sin(t * 11 + u * 3),
      0.337 + (hem - 0.337) * t + 0.06 * t * t * Math.cos(u * pi * 3),
      -0.162 -
        0.348 * t * t -
        0.086 * t +
        (0.085 + 0.375 * t * t) * u * u +
        0.083 * f * (t + 0.16),
    ];
  };
  const g = shape('cape' + long, () => {
    const p = [],
      index = [],
      uv = [];
    for (let i = 0; i <= 10; i++)
      for (let j = 0; j <= 40; j++) {
        const n = i * 41 + j;
        p.push(...vertex(j / 20 - 1, i / 10));
        uv.push(j / 40, i / 10);
        if (i && j) index.push(n - 42, n - 41, n, n - 42, n, n - 1);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  });
  base.side = T.DoubleSide;
  part(o, g, base, 0, 0, 0, 1, 1, 1);
  for (const t of [0.95, 1])
    cord(
      o,
      edge,
      0.006,
      ...Array.from({ length: 33 }, (_, i) => vertex(i / 16 - 1, t)),
    );
  for (const s of [-1, 1]) {
    cord(
      o,
      edge,
      0.008,
      ...Array.from({ length: 9 }, (_, i) => vertex(s, i / 8)),
    );
    if (white)
      for (let j = 0; j < 3; j++) {
        const u = s * (0.68 - j * 0.22);
        cord(
          o,
          edge,
          0.004,
          vertex(u, 0.915),
          vertex(u - 0.058, 0.82),
          vertex(u, 0.721),
          vertex(u + 0.058, 0.82),
          vertex(u, 0.915),
        );
        part(o, diamond, edge, ...vertex(u, 0.82), 0.027, 0.073, 0.018);
      }
    if (!white)
      for (let j = 1; j < 4; j++)
        cord(
          o,
          lava,
          0.004,
          ...Array.from({ length: 7 }, (_, i) =>
            vertex(s * (j * 0.25 + 0.043 * Math.sin(i * 11)), 1 - i * 0.06),
          ),
        );
  }
}
function horse(h: Node, rock: Mat, edge: Mat, gem: Mat) {
  loft(h, rock, [
    [-0.086, 0.125, 0.125, -0.02],
    [0.07, 0.09, 0.105, -0.058],
    [0.197, 0.085, 0.095, -0.029],
    [0.258, 0.057, 0.063, 0.022],
    [0.277, 0, 0, 0.046],
  ]);
  loft(h, rock, [
    [0.039, 0.036, 0.046, 0.196],
    [0.065, 0.066, 0.077, 0.192],
    [0.105, 0.06, 0.084, 0.164],
    [0.154, 0.08, 0.129, 0.086],
    [0.207, 0.096, 0.126, 0.04],
    [0.263, 0.077, 0.092, 0.023],
    [0.29, 0.018, 0.031, 0.002],
    [0.291, 0, 0],
  ]);
  for (const s of [-1, 1]) {
    part(
      h,
      spike,
      rock,
      s * 0.058,
      0.302,
      -0.012,
      0.064,
      0.126,
      0.055,
    ).rotation.z = -s * 0.14;
    oval(h, voidMat, s * 0.076, 0.2, 0.118, 0.036, 0.039, 0.066);
    oval(h, gem, s * 0.083, 0.201, 0.122, 0.035, 0.025, 0.048);
    oval(h, voidMat, s * 0.046, 0.084, 0.248, 0.021, 0.022, 0.029);
    cord(
      h,
      edge,
      0.008,
      [s * 0.064, 0.265, -0.019],
      [s * 0.089, 0.23, 0.083],
      [s * 0.058, 0.144, 0.186],
      [s * 0.054, 0.102, 0.237],
    );
    cord(
      h,
      edge,
      0.007,
      [s * 0.06, 0.1, 0.221],
      [s * 0.097, 0.144, 0.042],
      [s * 0.102, 0.083, -0.088],
    );
  }
  jewel(h, edge, gem, 0.251, 0.117, 0.047);
}
function helmet(
  h: Node,
  t: string,
  white: boolean,
  rock: Mat,
  edge: Mat,
  gem: Mat,
) {
  if (t === 'n') {
    horse(h, rock, edge, gem);
    fireMane(h);
    return;
  }
  if (white && (t === 'k' || t === 'q')) royal(h, t === 'q');
  else {
    loft(h, rock, [
      [-0.061, 0.041, 0.072, 0.016],
      [-0.032, 0.094, 0.093],
      [0.06, 0.105, 0.104],
      [0.117, 0.101, 0.101],
      [0.16, 0.069, 0.076],
      [0.179, 0, 0],
    ]);
    band(h, voidMat, 0.061, 0.108, 0.111, 0.05);
    for (const s of [-1, 1]) {
      oval(h, gem, s * 0.046, 0.061, 0.103, 0.048, 0.014, 0.019).rotation.z =
        s * 0.24;
      cord(
        h,
        edge,
        0.006,
        [s * 0.094, 0.079, 0.055],
        [s * 0.081, 0.026, 0.068],
        [s * 0.061, -0.028, 0.084],
      );
    }
    part(h, diamond, edge, 0, 0.048, 0.114, 0.025, 0.169, 0.019);
  }
  if (t === 'r') {
    battlements(h, rock, edge, 0.152, 0.124);
    if (white)
      for (const s of [-1, 0, 1])
        arch(h, edge, voidMat, s * 0.057, 0.038, 0.108, 0.018, 0.067);
  } else if (t === 'p') {
    oval(h, rock, 0, 0.109, 0, 0.241, 0.178, 0.236);
    band(h, edge, 0.098, white ? 0.165 : 0.124, 0.149, 0.018);
    if (white)
      loft(h, rock, [
        [0.106, 0.166, 0.149],
        [0.14, 0.119, 0.113],
        [0.188, 0.059, 0.051],
        [0.199, 0, 0],
      ]);
    cord(
      h,
      edge,
      0.006,
      [0, 0.099, 0.144],
      [0, 0.176, 0.079],
      [0, 0.204, 0],
      [0, 0.165, -0.094],
      [0, 0.099, -0.14],
    );
  } else if (t === 'b') {
    if (white)
      for (const s of [-1, 1]) {
        const leaf = joint(h, 0, 0, 0);
        leaf.rotation.z = s * 0.369;
        plate(
          leaf,
          edge,
          [
            -0.068, 0.112, 0, 0.075, 0.062, 0.182, 0.044, 0.288, 0, 0.37, -0.05,
            0.258,
          ],
          -0.045,
          0.108,
        );
        plate(
          leaf,
          ivory,
          [
            -0.05, 0.13, 0, 0.111, 0.05, 0.183, 0.032, 0.276, 0, 0.33, -0.039,
            0.247,
          ],
          0.066,
        );
      }
    else {
      plate(
        h,
        edge,
        [0, 0.077, 0.178, 0.229, 0, 0.439, -0.178, 0.229],
        -0.053,
        0.123,
      );
      plate(h, iron, [0, 0.095, 0.15, 0.229, 0, 0.402, -0.15, 0.229], 0.073);
      star(h, edge, 0.139, 4, 0.094, 0.22).position.y = 0.23;
    }
    jewel(h, edge, gem, white ? 0.117 : 0.231, 0.121, 0.058);
  } else {
    band(h, edge, 0.127, 0.112, 0.112, 0.044);
    if (white && t === 'q') {
      for (const s of [-1, 1])
        cord(
          h,
          gold,
          0.017,
          [0, 0.111, 0.071],
          [s * 0.092, 0.146, 0.021],
          [s * 0.144, 0.186, -0.01],
          [s * 0.116, 0.258, -0.015],
        );
    } else
      for (let i = 0; i < 8; i++) {
        const a = (i * pi) / 4;
        part(
          h,
          spike,
          edge,
          0.096 * Math.sin(a),
          0.182,
          0.096 * Math.cos(a),
          0.053,
          i % 2 ? 0.106 : 0.2,
          0.053,
        ).rotation.z = -0.163 * Math.sin(a);
      }
    jewel(h, edge, gem, 0.128, 0.107, 0.055);
    if (!white) {
      const halo = joint(h, 0, 0.118, -0.14),
        queen = t === 'q';
      part(halo, ring, queen ? lava : edge, 0, 0, 0, 0.512, 0.512, 0.512);
      for (let i = 0; i < 8; i++) {
        const spoke = joint(halo, 0, 0, 0);
        spoke.rotation.z = (i * pi) / 4;
        part(
          spoke,
          diamond,
          edge,
          0,
          0.233,
          0,
          0.054,
          queen ? 0.103 : 0.279,
          0.042,
        );
        part(
          spoke,
          diamond,
          lava,
          0,
          0.234,
          0.019,
          0.023,
          queen ? 0.064 : 0.182,
          0.013,
        );
      }
    }
  }
}
function shield(
  o: Node,
  t: string,
  white: boolean,
  rock: Mat,
  edge: Mat,
  cloth: Mat,
) {
  const s = joint(o, 0.022, -0.163, 0.206);
  if (t === 'p') {
    for (const [i, m] of [edge, cloth, edge].entries()) {
      const r = [0.343, 0.31, 0.104][i];
      part(s, tube, m, 0, 0, i * 0.025, r, 0.04, r).rotation.x = pi / 2;
    }
    star(s, edge, 0.144, 4, 0.064, 0.24);
  } else if (t === 'r') {
    part(s, cube, rock, 0, 0, 0, 0.325, 0.583, 0.084);
    for (let i = -2; i <= 2; i++)
      part(s, cube, rock, i * 0.066, 0.313, 0, 0.038, 0.066, 0.079);
    for (const i of [-1, 1])
      part(s, cube, edge, i * 0.15, 0, 0.047, 0.014, 0.57, 0.01);
    arch(s, edge, cloth, 0, -0.036, 0.045, 0.112, 0.202);
  } else {
    const outline = [
      0, 0.262, 0.181, 0.159, 0.146, -0.066, 0, -0.294, -0.146, -0.066, -0.181,
      0.159,
    ];
    plate(s, edge, outline, 0, 0.036);
    plate(s, cloth, outline, 0.04, 0.012).scale.set(0.88, 0.904, 1);
    if (white) arch(s, edge, cloth, 0, -0.012, 0.054, 0.078, 0.149);
    else star(s, edge, 0.143, 8, 0.059, 0.43);
  }
  escutcheon(s, t, white);
}
function weapon(
  o: Node,
  t: string,
  white: boolean,
  rock: Mat,
  edge: Mat,
  gem: Mat,
) {
  armament(o, t, white);
  const pole =
    t === 'b' ||
    (t === 'p' && white) ||
    (t === 'n' && !white) ||
    (t === 'q' && white);
  band(
    o,
    edge,
    pole ? 0.109 : 0.059,
    pole ? 0.019 : 0.022,
    0.019,
    pole ? 1.164 : 0.37,
  );
  for (const y of [-0.087, 0.111]) band(o, rock, y, 0.031, 0.031, 0.031);
  if (t === 'r') {
    for (const [z, d] of [
      [0, 0.36],
      [0.157, 0.044],
      [-0.157, 0.044],
    ])
      part(o, cube, z ? edge : rock, 0, 0.354, z, 0.17, 0.171, d);
    jewel(o, edge, gem, 0.353, 0.184, 0.072);
  } else if (t === 'b') {
    if (white) {
      cord(
        o,
        edge,
        0.024,
        [0, 0.6, 0],
        [-0.098, 0.733, 0],
        [-0.065, 0.84, 0],
        [0.056, 0.846, 0],
        [0.078, 0.769, 0],
        [0.005, 0.769, 0],
      );
      for (let i = 0; i < 3; i++)
        part(
          o,
          ring,
          gold,
          0.041 * Math.sin(i * 2.094),
          0.777 + 0.041 * Math.cos(i * 2.094),
          0.012,
          0.09,
          0.09,
          0.092,
        );
    } else {
      for (const i of [-1, 1])
        cord(
          o,
          edge,
          0.012,
          [0, 0.56, 0],
          [i * 0.105, 0.689, 0],
          [i * 0.114, 0.799, 0],
        );
      part(o, diamond, lava, 0, 0.797, 0, 0.121, 0.253, 0.112);
    }
  } else if (t === 'q') {
    const blade = joint(o, 0, white ? 0.716 : 0.282, 0);
    blade.scale.x = 1;
    const arc = [
      -0.072, -0.178, 0.038, -0.095, 0.052, 0.017, 0.012, 0.124, -0.097, 0.207,
      0.058, 0.15, 0.123, 0.051, 0.119, -0.036, 0.058, -0.124,
    ];
    plate(blade, edge, arc, -0.023, 0.046);
    plate(blade, white ? rock : basalt, arc, -0.033, 0.005).scale.set(
      0.852,
      0.865,
      1,
    );
    plate(blade, white ? rock : basalt, arc, 0.024, 0.005).scale.set(
      0.852,
      0.865,
      1,
    );
    jewel(blade, edge, gem, 0, 0.031, 0.073);
  } else if (pole) {
    part(o, diamond, rock, 0, 0.714, 0, 0.128, 0.314, 0.087);
    jewel(o, edge, gem, 0.656, 0.046, 0.061);
  } else if (t === 'p') {
    plate(
      o,
      edge,
      [
        -0.106, 0.224, 0.045, 0.241, 0.16, 0.164, 0.176, 0.386, 0.036, 0.344,
        -0.105, 0.346,
      ],
      -0.042,
      0.08,
    );
    plate(o, rock, [0, 0.265, 0.14, 0.198, 0.15, 0.357, 0, 0.315], 0.045);
    plate(o, rock, [0, 0.265, 0.14, 0.198, 0.15, 0.357, 0, 0.315], -0.06);
  } else {
    const w = t === 'k' ? 0.056 : 0.042;
    part(o, cube, edge, 0, 0.144, 0, 0.255, 0.033, 0.054);
    plate(
      o,
      edge,
      [-w, 0.146, w, 0.146, w * 0.71, 0.673, 0, 0.788, -w * 0.71, 0.673],
      -0.014,
      0.028,
    );
    plate(
      o,
      rock,
      [
        -w * 0.82,
        0.167,
        w * 0.82,
        0.167,
        w * 0.55,
        0.668,
        0,
        0.752,
        -w * 0.55,
        0.668,
      ],
      0.016,
      0.004,
    );
    for (const side of [-1, 1])
      cord(
        o,
        edge,
        0.011,
        [0, 0.154, 0.002],
        [side * 0.095, 0.124, 0.005],
        [side * 0.137, 0.176, 0],
      );
    part(o, diamond, edge, 0, 0.34, 0.019, 0.024, 0.39, 0.012);
    jewel(o, edge, gem, 0.147, 0.039, 0.063);
    plate(
      o,
      rock,
      [
        -w * 0.82,
        0.167,
        w * 0.82,
        0.167,
        w * 0.55,
        0.668,
        0,
        0.752,
        -w * 0.55,
        0.668,
      ],
      -0.021,
      0.004,
    );
    jewel(o, edge, gem, 0.147, -0.038, 0.067);
    part(o, diamond, gem, 0, 0.147, -0.056, 0.041, 0.064, 0.025);
    part(o, diamond, edge, 0, 0.353, -0.025, 0.012, 0.381, 0.009);
  }
}
const prototypes = new Map<string, T.Group>();
// Reuse sculpted geometry across the army. Each instance has independent articulated joints.
export function sculpt({ color, type: t }: Piece) {
  const white = color === 'w',
    key = color + t;
  function rig(root: T.Group) {
    const ref = (id: string) => root.getObjectByName(id) as T.Group;
    return {
      root,
      body: ref('torso'),
      legs: [0, 1].map((i) => ({ leg: ref('hip' + i), knee: ref('knee' + i) })),
      arms: [ref('right'), ref('left')],
      grip: ref('grip'),
      offhand: ref('offhand'),
      white,
      type: t,
    };
  }
  const original = prototypes.get(key);
  if (original) return rig(original.clone());
  if (white && t === 'n') {
    const knight = ivoryKnight(ivory.map);
    prototypes.set(key, knight);
    return rig(knight.clone());
  }
  const rock = white ? ivory : basalt,
    edge = white ? gold : bronze,
    gem = white ? ice : lava,
    cloth = white ? silk : iron;
  const root = new T.Group(),
    body = joint(root, 0, 0.43, 0),
    head = joint(body, 0, 0.505, 0);
  body.name = 'torso';
  const tower = t === 'r',
    mage = t === 'b' || t === 'q',
    royal = mage || t === 'k',
    width = tower ? 0.25 : t === 'q' ? 0.141 : 0.172;
  root.scale.setScalar(
    t === 'p' ? 0.76 : t === 'k' ? 1.075 : t === 'b' ? 0.948 : 1,
  );
  if (white || t !== 'r') mantle(body, cloth, edge, white, t !== 'p');
  for (const [i, side] of [-1, 1].entries()) {
    const leg = joint(root, side * (tower ? 0.134 : 0.098), 0.441, 0),
      knee = joint(leg, 0, -0.204, 0);
    leg.name = 'hip' + i;
    knee.name = 'knee' + i;
    leg.rotation.z = side * (tower ? 0.155 : 0.104);
    const r = tower ? 0.099 : 0.072;
    loft(leg, cloth, [
      [-0.223, r, r],
      [-0.021, r * 1.16, r * 1.17],
      [0.013, 0, 0],
    ]);
    loft(knee, rock, [
      [-0.22, r * 0.727, r * 0.789],
      [-0.11, r * 0.853, r * 0.963],
      [-0.029, r * 1.07, r * 1.12],
      [0.024, r * 0.741, r * 0.699],
    ]);
    loft(knee, rock, [
      [-0.235, r * 1.13, 0.122, 0.044],
      [-0.192, r * 1.101, 0.114, 0.044],
      [-0.133, r * 0.753, 0.07],
      [-0.112, 0, 0],
    ]);
    band(knee, edge, -0.222, r * 1.157, 0.126, 0.014, 0.044);
    band(knee, edge, -0.13, r * 0.904, r, 0.016);
    jewel(knee, edge, rock, 0.002, r, 0.138);
    const arm = joint(
      body,
      (white && mage ? -side : side) * (width + 0.044),
      0.341,
      0,
    );
    arm.name = i ? 'left' : 'right';
    arm.rotation.z =
      (white && mage ? -side : side) * (tower ? 0.26 : mage ? 0.39 : 0.21);
    loft(arm, cloth, [
      [-0.215, 0.054, 0.059, 0.042],
      [0, 0.073, 0.076],
    ]);
    const guard = joint(arm, 0, -0.187, 0.061);
    guard.rotation.x = -0.59;
    loft(guard, rock, [
      [-0.102, 0.064, 0.063],
      [0.058, 0.079, 0.076],
      [0.102, 0, 0],
    ]);
    band(guard, edge, 0.051, 0.081, 0.08);
    band(guard, edge, -0.086, 0.071, 0.067);
    const pad = tower ? 0.157 : mage ? 0.095 : 0.11;
    for (let j = 0; j < (tower ? 1 : 3); j++) {
      const a = joint(arm, 0, 0.034 - j * 0.049, 0);
      a.rotation.z = -side * 0.282;
      const f = pad - j * 0.011;
      loft(a, rock, [
        [-0.051, f, f],
        [-0.001, f * 0.91, f * 0.882],
        [0.051, f * 0.63, f * 0.68],
        [0.082, 0, 0],
      ]);
      band(a, edge, -0.049, f * 1.012, f * 1.012, 0.012);
    }
    if (tower) battlements(arm, rock, edge, 0.083, 0.143);
    else jewel(arm, edge, gem, 0.028, 0.117, 0.045);
    const grip = joint(arm, 0, -0.286, 0.129);
    grip.rotation.z = -arm.rotation.z - side * 0.06;
    if (!white && t === 'q' && i === 1) grip.rotation.y = pi;
    if (!royal && i === 1 && (!tower || white)) {
      // Keep shields vertical at rest.
      arm.rotation.z = 0.085;
    }
    if (t !== 'p' && !tower) {
      const trim = joint(arm, side * 0.017, 0.012, 0);
      trim.rotation.z = -side * 0.44;
      for (const z of [-1, 1])
        cord(
          trim,
          edge,
          0.007,
          [-side * 0.092, 0.046, z * 0.027],
          [side * 0.018, 0.071, z * 0.078],
          [side * 0.082, 0.031, z * 0.091],
          [side * 0.084, -0.041, z * 0.059],
        );
    }
    if (tower && white)
      for (const sign of [-1, 1])
        arch(arm, edge, cloth, sign * 0.041, 0.046, 0.14, 0.018, 0.044);
    if (!white) {
      cord(
        guard,
        lava,
        0.003,
        [-0.029, -0.069, 0.063],
        [0.012, -0.029, 0.069],
        [-0.019, 0.004, 0.07],
        [0.028, 0.051, 0.066],
      );
      cord(
        knee,
        lava,
        0.004,
        [-0.035, -0.114, r * 0.823],
        [0.021, -0.101, r * 0.92],
        [-0.014, -0.073, r * 1.015],
        [0.037, -0.044, r],
      );
    }
    grip.name = i ? 'offhand' : 'grip';
    if (tower && !white) {
      part(arm, cube, rock, 0, -0.284, 0.118, 0.222, 0.219, 0.225);
      for (let k = -1; k <= 1; k++)
        part(arm, cube, edge, k * 0.062, -0.309, 0.228, 0.046, 0.135, 0.035);
      band(arm, edge, -0.199, 0.136, 0.142, 0.043, 0.084);
    } else {
      oval(arm, rock, 0, -0.286, 0.122, 0.135, 0.136, 0.139);
      for (let k = -1; k <= 1; k++)
        oval(arm, edge, 0, -0.286 + 0.026 * k, 0.178, 0.099, 0.021, 0.029);
      if (!i || (t === 'q' && !white)) {
        weapon(grip, t, white, rock, edge, gem);
        if (t === 'q' && !white) grip.rotation.z = 2.74;
      } else if (!royal) shield(arm, t, white, rock, edge, cloth);
    }
  }
  const hem = mage ? -0.404 : t === 'k' ? -0.266 : -0.102;
  loft(
    body,
    rock,
    [
      [hem, 0.26, 0.192],
      [hem + 0.045, 0.252, 0.178],
      [0.023, width * 0.908, 0.117],
      [0.112, width * 0.792, 0.1],
    ],
    40,
    0.068,
  );
  band(body, edge, hem + 0.019, 0.267, 0.202, 0.015);
  loft(
    body,
    rock,
    [
      [0.056, width * 0.772, 0.108],
      [0.181, width * 0.934, 0.117],
      [0.295, width * 1.156, 0.145],
      [0.368, width * 0.975, 0.106],
      [0.433, 0.073, 0.068],
      [0.437, 0, 0],
    ],
    14,
  );
  for (let i = 0; i < 3; i++)
    band(
      body,
      i === 1 ? cloth : edge,
      0.092 + i * 0.022,
      width * 0.918,
      0.129,
      0.023,
    );
  plate(
    body,
    edge,
    [
      -0.074,
      0.063,
      0.074,
      0.063,
      0.058,
      hem + 0.043,
      0,
      hem - 0.027,
      -0.058,
      hem + 0.043,
    ],
    0.157,
  ).rotation.x = -0.172;
  plate(
    body,
    cloth,
    [
      -0.066,
      0.055,
      0.066,
      0.055,
      0.05,
      hem + 0.05,
      0,
      hem - 0.013,
      -0.05,
      hem + 0.05,
    ],
    0.174,
  ).rotation.x = -0.172;
  if (royal && white)
    arch(body, edge, cloth, 0, hem + 0.136, 0.224, 0.043, 0.101);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++)
      cord(
        body,
        edge,
        0.009,
        [0, 0.25 - j * 0.071, 0.153],
        [s * width * 0.628, 0.31 - j * 0.075, 0.119],
        [s * width * 1.06, 0.348 - j * 0.068, 0.068],
      );
    if (!white) {
      cord(
        body,
        lava,
        0.003,
        [s * 0.116, 0.125, 0.077],
        [s * 0.064, 0.187, 0.114],
        [s * 0.108, 0.214, 0.108],
        [s * 0.071, 0.253, 0.132],
      );
      cord(
        body,
        lava,
        0.004,
        [s * 0.081, 0.056, 0.107],
        [s * 0.107, hem * 0.36, 0.147],
        [s * 0.092, hem * 0.58, 0.173],
        [s * 0.142, hem, 0.164],
      );
    }
  }
  band(body, t === 'q' && white ? bone : cloth, 0.446, 0.079, 0.079, 0.106);
  band(body, edge, 0.444, 0.085, 0.085, 0.015);
  if (!white && t === 'b')
    for (const side of [-1, 1]) {
      const ribbon = joint(body, side * 0.122, 0, 0.12);
      ribbon.rotation.z = side * 0.107;
      plate(
        ribbon,
        edge,
        [-0.045, 0.311, 0.045, 0.311, 0.043, -0.31, 0, -0.38, -0.042, -0.31],
        0.015,
      );
      plate(
        ribbon,
        iron,
        [-0.039, 0.311, 0.039, 0.311, 0.035, -0.31, 0, -0.36, -0.035, -0.31],
        0.032,
      );
      jewel(ribbon, edge, lava, -0.19, 0.047, 0.039);
    }
  if (t === 'b' && white) {
    for (const side of [-1, 1]) {
      const panel = joint(body, side * 0.13, 0, 0.12);
      panel.rotation.z = side * 0.115;
      plate(
        panel,
        edge,
        [-0.041, 0.323, 0.041, 0.323, 0.045, -0.124, 0, -0.18, -0.045, -0.124],
        0.013,
      );
      plate(
        panel,
        cloth,
        [-0.033, 0.318, 0.033, 0.318, 0.039, -0.122, 0, -0.166, -0.039, -0.122],
        0.032,
      );
      for (let j = 0; j < 3; j++)
        star(panel, edge, 0.032, 4, 0.051, 0.27).position.y = 0.204 - j * 0.116;
    }
  }
  for (const s of [-1, 1]) {
    const length = mage ? 0.408 : t === 'k' ? 0.29 : 0.092;
    cord(
      body,
      edge,
      0.006,
      [s * width * 0.84, 0.134, 0.061],
      [s * width * 0.77, 0.023, 0.089],
      [s * 0.151, -length * 0.57, 0.137],
      [s * 0.191, -length, 0.143],
    );
    if (white && royal) {
      const trim = joint(body, s * 0.134, hem + 0.098, 0.144);
      trim.rotation.y = s * 0.43;
      trim.rotation.x = -0.18;
      arch(trim, edge, cloth, 0, 0, 0, 0.036, 0.088);
    }
    if (t === 'b' || t === 'q') {
      const sleeve = body.getObjectByName(s < 0 ? 'right' : 'left')!;
      loft(
        sleeve,
        white ? ivory : iron,
        [
          [-0.213, 0.091, 0.098, 0.067],
          [-0.086, 0.075, 0.076, 0.012],
          [0.025, 0.067, 0.074],
        ],
        20,
        0.071,
      );
      band(sleeve, edge, -0.211, 0.094, 0.1, 0.014, 0.067);
    }
  }

  band(body, edge, 0.398, 0.135, 0.124, 0.031);
  if (!white && t === 'k')
    star(body, edge, 0.131, 10, 0.139, 0.54).position.y = 0.281;
  jewel(body, edge, white ? azure : gem, 0.281, 0.155, 0.097);
  jewel(body, edge, gem, 0.101, 0.132, 0.062);
  helmet(head, t, white, rock, edge, gem);
  if (t === 'q' && white) head.scale.setScalar(1.04);
  if (t === 'n') head.rotation.y = -0.34;
  // Fine plates follow the tapered torso and hide the joints at the belt.
  for (const side of [-1, 1]) {
    const strip = joint(body, side * 0.052, 0.229, 0.139);
    strip.rotation.z = side * 0.29;
    part(strip, diamond, edge, 0, 0, 0, 0.019, 0.088, 0.013);
    for (let j = 0; j < 4; j++)
      oval(
        body,
        edge,
        side * (0.048 + 0.028 * j),
        0.307 + 0.014 * j,
        0.142 - 0.012 * j,
        0.014,
        0.014,
        0.014,
      );
  }
  if (tower && white) arch(body, edge, cloth, 0, 0.245, 0.16, 0.063, 0.129);
  if (!white && t === 'r') {
    for (const side of [-1, 1])
      cord(
        body,
        lava,
        0.004,
        [side * 0.253, 0.336, 0.038],
        [side * 0.21, 0.289, 0.09],
        [side * 0.17, 0.226, 0.106],
      );
  }

  regalia(head, t, white);
  armour(root, body, t, white, hem);
  if (tower) siege(body, white);
  if (tower && !white) {
    for (const name of ['hip0', 'hip1']) {
      const hip = root.getObjectByName(name)!;
      hip.scale.set(1.29, 1, 1.36);
      hip.position.x *= 1.19;
    }
  }
  if (t === 'n') root.getObjectByName('right')!.rotation.z = -0.39;
  bake(root);
  prototypes.set(key, root.clone());
  return rig(root);
}

// Rest poses are shared by the board and the turntable.
export function rest(a: ReturnType<typeof sculpt>) {
  const t = a.type;
  if (a.white && (t === 'q' || t === 'b')) {
    a.arms[0].rotation.z = 0.41;
    a.arms[1].rotation.z = -0.41;
    a.grip.rotation.z = -0.49;
    a.grip.rotation.x = -0.05;
    if (t === 'q') a.grip.scale.y = 0.935;
  } else if (t === 'k' && a.white) {
    for (const [i, arm] of a.arms.entries())
      arm.rotation.set(-0.606, 0, i ? -1.17 : 1.17, 'ZXY');
    a.grip.quaternion
      .copy(a.arms[0].quaternion)
      .invert()
      .multiply(new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), pi));
    a.grip.scale.y = 0.895;
  } else if (t === 'n' && a.white) {
    a.grip.rotation.set(Math.PI + 0.25, 0, 0.03);
    a.arms[0].rotation.x = 0;
    a.arms[1].rotation.x = -0.17;
  } else if (t === 'k') {
    a.arms[0].rotation.x = -0.54;
    a.grip.rotation.set(pi + 0.4, 0, -0.1);
    a.grip.scale.set(1.55, 0.735, 1);
  } else if ((t === 'p' && !a.white) || (t === 'r' && a.white)) {
    a.grip.rotation.set(pi - 0.24, 0, t === 'r' ? 0.19 : 0.72);
    if (t === 'r') a.grip.rotateY(1.25);
    else a.grip.rotateY(pi);
  } else if (t === 'q' && !a.white) {
    a.grip.rotation.z = 2.74;
    a.offhand.rotation.set(0, pi, 2.74);
  } else {
    a.grip.rotation.x = 0.072;
    if (t === 'n' || t === 'p') a.grip.rotation.z = 0.29;
    if (t === 'p' && a.white) a.grip.scale.y = 0.945;
  }
}
