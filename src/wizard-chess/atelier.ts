import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  joint,
  V,
  pi,
  bone,
  hair,
  iron,
  azure,
  ring,
  loft,
  cord,
  plate,
  oval,
  band,
  jewel,
  arch,
  cube,
  diamond,
  ivory,
  basalt,
  gold,
  bronze,
  lava,
  voidMat,
  silk,
  part,
  stone,
  type Node,
  type Mat,
  type Point,
} from './carving';

const sides = [-1, 1];
const honey = stone(0xffde90, 0.36),
  steel = stone(0x484051, 0.34),
  ash = stone(0x93816a),
  copper = stone(0x874229, 0.39);
const { sin, cos } = Math;
function disk(o: Node, m: Mat, x: number, y: number, z: number, r: number) {
  return part(o, ring, m, x, y, z, 2 * r, 2 * r, 2 * r);
}
// A tapered lock with a ridged cross-section. Width varies along the spline.
function plume(o: Node, m: Mat, w: number, ...points: Point[]) {
  const path = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
  const g = new T.TubeGeometry(path, 20, w, 8);
  const pos = g.getAttribute('position');
  for (let i = 0; i <= 20; i++) {
    const t = i / 20,
      v = path.getPointAt(t);
    for (let j = 0; j <= 8; j++) {
      const k = i * 9 + j;
      const f = (0.55 + 0.55 * sin(t * pi)) * (1 - t ** 4) * (j % 2 ? 0.8 : 1);
      pos.setXYZ(
        k,
        v.x + (pos.getX(k) - v.x) * f,
        v.y + (pos.getY(k) - v.y) * f,
        v.z + (pos.getZ(k) - v.z) * f,
      );
    }
  }
  g.computeVertexNormals();
  return part(o, g, m, 0, 0, 0, 1, 1, 1);
}
function relief(
  o: Node,
  outline: number[],
  rim: Mat,
  fill: Mat,
  z = 0,
  inset = 0.83,
) {
  plate(o, rim, outline, z, 0.009);
  plate(o, fill, outline, z + 0.011, 0.006).scale.set(inset, inset, 1);
}
function lily(o: Node, x: number, y: number, z: number, r: number, m = gold) {
  const q = joint(o, x, y, z);
  q.scale.setScalar(r);
  for (const s of sides)
    cord(
      q,
      m,
      0.004,
      [0, -0.04, 0],
      [s * 0.01, 0.001, 0],
      [s * 0.034, 0.019, 0],
      [s * 0.043, -0.003, 0],
      [s * 0.026, -0.007, 0],
    );
  part(q, diamond, m, 0, 0.023, 0, 0.021, 0.081, 0.013);
  oval(q, m, 0, -0.016, 0, 0.044, 0.013, 0.015);
}
export function royal(h: Node, queen: boolean) {
  const face = joint(h, 0, 0, 0.009);
  loft(
    face,
    bone,
    [
      [-0.045, 0.019, 0.03, 0.044],
      [-0.031, 0.043, 0.043, 0.035],
      [-0.005, 0.06, 0.06, 0.027],
      [0.034, 0.076, 0.067, 0.022],
      [0.064, 0.074, 0.07, 0.016],
      [0.096, 0.078, 0.073, 0.012],
      [0.132, 0.073, 0.063, 0.005],
      [0.16, 0.04, 0.049],
      [0.17, 0, 0],
    ],
    32,
  );
  loft(
    face,
    bone,
    [
      [0.007, 0.008, 0.006, 0.091],
      [0.016, 0.013, 0.015, 0.092],
      [0.024, 0.011, 0.014, 0.092],
      [0.068, 0.006, 0.008, 0.082],
    ],
    12,
  );
  oval(face, ash, 0, -0.002, 0.086, 0.042, 0.005, 0.007);
  oval(face, bone, 0, -0.007, 0.085, 0.034, 0.008, 0.008);
  for (const s of sides) {
    oval(face, bone, s * 0.074, 0.032, 0, 0.022, 0.05, 0.029);
    oval(face, ash, s * 0.031, 0.046, 0.082, 0.038, 0.012, 0.009).rotation.z =
      s * 0.13;
    oval(face, azure, s * 0.031, 0.046, 0.086, 0.013, 0.009, 0.006);
    cord(
      face,
      hair,
      0.003,
      [s * 0.011, 0.06, 0.091],
      [s * 0.033, 0.065, 0.083],
      [s * 0.055, 0.062, 0.069],
    );
    cord(
      face,
      bone,
      0.003,
      [s * 0.012, 0.047, 0.089],
      [s * 0.032, 0.052, 0.086],
      [s * 0.05, 0.05, 0.075],
    );
    for (let j = 0; j < 9; j++) {
      const u = j / 8,
        v = sin(j * 2.3),
        x = s * (0.065 + 0.04 * u);
      plume(
        h,
        j % 3 === 1 ? bone : hair,
        0.024 + 0.007 * u,
        [x * 0.32, 0.143, -0.018],
        [x, 0.105, 0.063 - 0.095 * u],
        [x * (1.04 + 0.16 * v), 0.034, 0.026 - 0.135 * u],
        [
          x * 1.25 - (queen ? 0.054 : 0),
          -0.013 + 0.034 * v,
          -0.081 - 0.156 * u,
        ],
        [
          x * 1.7 - (queen ? 0.116 : 0.014),
          -0.034 + 0.067 * v,
          -0.174 - 0.173 * u,
        ],
        [
          x * 1.9 - (queen ? 0.177 : 0.021),
          -0.075 + 0.067 * v,
          queen ? -0.408 - 0.111 * u : -0.23 - 0.082 * u,
        ],
        [
          x * 1.77 - (queen ? 0.187 : 0.044),
          -0.147 + 0.083 * v,
          queen ? -0.352 - 0.21 * u : -0.269,
        ],
      );
      if (!queen) {
        plume(
          h,
          j % 3 === 0 ? hair : bone,
          0.014,
          [s * 0.059 * u, 0.018, 0.098 - u * 0.029],
          [s * 0.065 * u, -0.017, 0.116 - u * 0.022],
          [s * (0.005 + 0.047 * u), -0.066, 0.141 - 0.025 * u],
          [s * (0.009 + 0.04 * u), -0.121 + 0.038 * u, 0.157 - 0.022 * u],
          [s * 0.02 * u, -0.151 + 0.045 * u, 0.151],
        );
      }
    }
    if (!queen)
      plume(
        h,
        bone,
        0.014,
        [0, 0.009, 0.113],
        [s * 0.028, 0.001, 0.118],
        [s * 0.047, -0.02, 0.113],
        [s * 0.065, -0.021, 0.101],
      );
  }
}
export function fireMane(h: Node) {
  for (let i = 0; i < 8; i++) {
    const f = i / 7,
      y = 0.29 - 0.263 * f,
      z = -0.015 - 0.138 * Math.sin(f * 2);
    for (const s of sides) {
      const tuft = joint(h, s * 0.026, y, z);
      tuft.rotation.y = pi / 2;
      tuft.rotation.z = 0.14 - f * 0.88;
      tuft.scale.set(1.33, 1.17, s);
      plume(
        tuft,
        copper,
        0.017,
        [0, -0.014, 0.027],
        [0.084, 0.009, 0.022],
        [0.162, -0.013, 0.022],
      );
      plume(
        tuft,
        lava,
        0.019,
        [0, 0.012, 0.012],
        [0.067, 0.041, 0.012],
        [0.158, 0.033, 0.012],
      );
      relief(
        tuft,
        [
          -0.054, -0.034, 0.005, 0.035, 0.079, 0.062, 0.155, 0.037, 0.112,
          0.018, 0.18, -0.025, 0.063, -0.015, 0.018, -0.056,
        ],
        bronze,
        lava,
        -0.022,
        0.74,
      );
      plume(
        tuft,
        copper,
        0.012,
        [0, 0, 0.005],
        [0.068, 0.027, 0.009],
        [0.15, 0.037, 0.005],
      );
    }
  }
  for (const s of sides) {
    cord(
      h,
      bronze,
      0.006,
      [s * 0.065, 0.237, 0.11],
      [s * 0.102, 0.204, 0.063],
      [s * 0.086, 0.123, -0.023],
      [s * 0.096, 0.004, -0.016],
    );
    cord(
      h,
      copper,
      0.004,
      [s * 0.052, 0.068, 0.24],
      [s * 0.062, 0.068, 0.196],
      [s * 0.05, 0.078, 0.163],
    );
    plume(
      h,
      steel,
      0.017,
      [s * 0.048, 0.262, -0.02],
      [s * 0.055, 0.308, -0.036],
      [s * 0.069, 0.365, -0.05],
    );
    oval(h, bronze, s * 0.092, 0.147, 0.062, 0.019, 0.048, 0.048);
  }
}
export function regalia(h: Node, t: string, w: boolean) {
  const edge = w ? gold : bronze,
    rock = w ? ivory : basalt;
  if (t === 'n') return;
  if (t === 'k' || t === 'q') {
    for (const y of [0.105, 0.144]) band(h, edge, y, 0.114, 0.114, 0.008);
    for (let i = 0; i < 16; i++) {
      const a = (i * pi) / 8;
      const tooth = joint(h, 0, 0, 0);
      tooth.rotation.y = a;
      oval(tooth, w ? honey : copper, 0, 0.123, 0.11, 0.018, 0.018, 0.012);
      if (i % 2 === 0) {
        const crown = joint(tooth, 0, 0.156, 0.103);
        if (w && t === 'q') {
          if (i % 4 === 0) lily(crown, 0, 0, 0.004, 0.68);
        } else {
          relief(
            crown,
            [
              -0.039,
              -0.019,
              0,
              i % 4 === 0 ? 0.114 : 0.063,
              0.039,
              -0.019,
              0,
              -0.047,
            ],
            edge,
            w ? ivory : iron,
          );
          jewel(crown, edge, w ? azure : lava, 0, 0.022, 0.023);
        }
      }
    }
    if (w && t === 'q') {
      for (const s of sides) {
        const tip = joint(h, 0, 0.104, 0.032);
        tip.scale.x = s;
        relief(
          tip,
          [
            0.034, 0, 0.087, 0.043, 0.126, 0.101, 0.114, 0.164, 0.151, 0.125,
            0.16, 0.074, 0.118, 0.018, 0.052, -0.02,
          ],
          gold,
          bone,
          0,
          0.95,
        );
      }
    } else if (!w) {
      const n = t === 'k' ? 24 : 12;
      disk(h, copper, 0, 0.118, -0.146, 0.224);
      disk(h, bronze, 0, 0.118, -0.153, 0.268);
      for (let i = 0; i < n; i++) {
        const link = joint(h, 0, 0.118, -0.137);
        link.rotation.z = (2 * pi * i) / n;
        part(
          link,
          diamond,
          i % 3 ? bronze : lava,
          0,
          0.245,
          0,
          0.017,
          0.059,
          0.018,
        );
      }
    }
  }
  if (!w || t === 'b' || t === 'p') {
    for (const s of sides) {
      const cheek = joint(h, 0.051 * s, 0.006, 0.095);
      cheek.rotation.y = s * 0.56;
      relief(
        cheek,
        [-0.043, 0.032, 0.042, 0.032, 0.036, -0.017, 0, -0.065, -0.04, -0.034],
        edge,
        rock,
        0,
        0.9,
      );
      for (let i = -1; i <= 1; i++)
        part(
          cheek,
          diamond,
          voidMat,
          0.016 * i,
          -0.007,
          0.021,
          0.007,
          0.042,
          0.006,
        );
      cord(
        h,
        edge,
        0.005,
        [0, 0.077, 0.117],
        [s * 0.064, 0.09, 0.093],
        [s * 0.111, 0.091, 0.018],
      );
    }
  }
  if (t === 'b') {
    if (w)
      for (const s of sides) {
        const fin = joint(h, 0.087 * s, 0.21, 0.087);
        fin.rotation.z = -s * 0.37;
        relief(
          fin,
          [-0.037, -0.024, 0, 0.112, 0.033, 0.006, 0, -0.095],
          gold,
          silk,
        );
        lily(fin, 0, -0.003, 0.023, 0.58, honey);
      }
    else {
      disk(h, bronze, 0, 0.23, 0.118, 0.057);
      for (let i = 0; i < 4; i++) {
        const beam = joint(h, 0, 0.23, 0.117);
        beam.rotation.z = ((i + 0.5) * pi) / 2;
        part(beam, diamond, copper, 0, 0.066, 0, 0.021, 0.105, 0.013);
      }
    }
  }
  if (t === 'p') {
    for (let i = 0; i < 12; i++) {
      const seam = joint(h, 0, 0, 0);
      seam.rotation.y = (pi * i) / 6;
      cord(
        seam,
        i % 3 ? rock : edge,
        0.004,
        [0, 0.201, 0],
        [0, 0.182, 0.062],
        [0, 0.14, 0.117],
        [0, 0.101, w ? 0.153 : 0.14],
      );
      oval(seam, edge, 0, 0.111, 0.137, 0.012, 0.012, 0.012);
    }
    band(h, edge, 0.196, 0.031, 0.031, 0.015);
  }
  if (t === 'r') {
    for (let i = 0; i < 12; i++) {
      const block = joint(h, 0, 0, 0);
      block.rotation.y = (i * pi) / 6;
      part(block, cube, w ? ash : copper, 0, 0.147, 0.124, 0.004, 0.078, 0.005);
      if (i % 2 === 0) oval(block, edge, 0, 0.175, 0.125, 0.013, 0.013, 0.008);
    }
    band(h, edge, 0.19, 0.126, 0.126, 0.009);
  }
}
function sun(o: Node, y: number, z: number, r: number) {
  const disc = joint(o, 0, y, z);
  for (let i = 0; i < 12; i++) {
    const arm = joint(disc, 0, 0, 0);
    arm.rotation.z = (i * pi) / 6;
    part(
      arm,
      diamond,
      i % 2 ? copper : bronze,
      0,
      r * 0.71,
      0,
      r * 0.22,
      r * (i % 2 ? 0.49 : 0.84),
      0.015,
    );
  }
  oval(disc, iron, 0, 0, 0.007, r, r, 0.04);
  disk(disc, bronze, 0, 0, 0.018, 0.5 * r);
  disk(disc, copper, 0, 0, 0.023, 0.38 * r);
  oval(disc, lava, 0, 0, 0.029, r * 0.17, r * 0.17, 0.009);
}
export function escutcheon(o: Node, t: string, w: boolean) {
  if (t === 'r') {
    for (const s of sides) {
      arch(o, gold, silk, s * 0.056, -0.059, 0.071, 0.048, 0.165);
      for (let i = 0; i < 10; i++)
        part(
          o,
          cube,
          ash,
          0.139 * s,
          -0.255 + i * 0.055,
          0.052,
          0.037,
          0.003,
          0.004,
        );
      for (let i = 0; i < 3; i++)
        disk(o, gold, s * 0.024, 0.094 + 0.035 * i, 0.09, 0.028);
    }
    lily(o, 0, 0.166, 0.09, 0.84);
    for (const y of [-0.265, 0.239, 0.262])
      part(o, cube, gold, 0, y, 0.056, 0.34, 0.012, 0.016);
    o.scale.set(1.05, 1.23, 1);
    o.position.y = -0.298;
    return;
  }
  if (t === 'p') {
    const edge = w ? gold : bronze;
    disk(o, edge, 0, 0, 0.052, 0.165);
    disk(o, edge, 0, 0, 0.053, 0.14);
    for (let j = 0; j < 16; j++) {
      const a = (j * pi) / 8;
      oval(o, edge, sin(a) * 0.152, cos(a) * 0.152, 0.054, 0.013, 0.013, 0.011);
    }
    if (w)
      for (let j = 0; j < 4; j++) {
        const f = joint(o, 0, 0, 0.08);
        f.rotation.z = (j * pi) / 2;
        lily(f, 0, 0.073, 0, 0.76, honey);
      }
    o.scale.setScalar(1.21);
  }
  if (!w) sun(o, 0, 0.088, t === 'n' ? 0.127 : 0.119);
  else jewel(o, gold, azure, 0, 0.085, 0.046);
  if (t === 'n') {
    o.scale.set(1.06, 1.14, 1);
    for (const s of sides)
      cord(
        o,
        bronze,
        0.005,
        [0, 0.232, 0.064],
        [s * 0.15, 0.141, 0.064],
        [s * 0.123, -0.058, 0.064],
        [0, -0.257, 0.064],
      );
  }
}
export function armament(o: Node, t: string, w: boolean) {
  const edge = w ? gold : bronze,
    rock = w ? ivory : basalt;
  const staff = t === 'b' || t === 'n' || (w && (t === 'q' || t === 'p'));
  if (staff) {
    for (const y of [-0.44, -0.285, 0.208, 0.48, 0.565]) {
      band(o, rock, y, 0.026, 0.026, 0.041);
      for (const i of sides) band(o, edge, y + i * 0.024, 0.029, 0.029, 0.009);
    }
    part(o, diamond, edge, 0, -0.454, 0, 0.065, 0.139, 0.065);
    if (t === 'n' || t === 'p') {
      for (const s of sides) {
        const fin = joint(o, 0, 0.71, 0);
        fin.scale.x = s;
        relief(
          fin,
          [0, 0.179, 0.074, -0.069, 0.025, -0.04, 0, -0.077],
          edge,
          rock,
          0.025,
        );
        cord(
          fin,
          edge,
          0.004,
          [0, 0.152, 0.046],
          [0.017, 0.012, 0.046],
          [0.044, -0.042, 0.046],
        );
      }
    }
    if (t === 'b' && !w)
      for (const s of sides) {
        const fork = joint(o, 0, 0.72, 0);
        fork.scale.x = s;
        relief(
          fork,
          [
            0.025, -0.106, 0.128, -0.044, 0.099, 0.023, 0.135, 0.098, 0.164,
            0.022, 0.128, 0.036, 0.152, -0.069, 0.075, -0.078, 0, -0.148,
          ],
          bronze,
          iron,
          0.005,
          0.89,
        );
        cord(
          o,
          bronze,
          0.006,
          [0, 0.69, 0.011],
          [s * 0.064, 0.794, 0.01],
          [0, 0.928, 0.001],
        );
      }
    if (t === 'b' && w) {
      cord(
        o,
        honey,
        0.006,
        [0, 0.534, 0.023],
        [-0.079, 0.712, 0.024],
        [-0.088, 0.82, 0.024],
        [0.008, 0.88, 0.024],
        [0.086, 0.832, 0.024],
      );
      lily(o, 0.012, 0.778, 0.038, 0.76);
      lily(o, 0, 0.566, 0.029, 1.25);
    }
    if (t === 'q') {
      const wing = joint(o, 0, 0.67, 0.04);
      relief(
        wing,
        [
          -0.121, -0.076, -0.068, 0.058, 0, 0.122, 0.059, 0.051, 0.113, -0.067,
          0, 0.003,
        ],
        gold,
        silk,
      );
      lily(wing, 0, 0.016, 0.027, 0.87);
      jewel(wing, gold, azure, 0.003, 0.034, 0.05);
    }
  }
  if (t === 'q' && !w) {
    for (const s of sides)
      cord(
        o,
        lava,
        0.005,
        [-0.061, 0.116, s * 0.038],
        [0.057, 0.159, s * 0.038],
        [0.112, 0.263, s * 0.038],
        [0.072, 0.404, s * 0.038],
        [-0.07, 0.473, s * 0.038],
      );
    band(o, bronze, 0.149, 0.049, 0.049, 0.033);
  }
  if (t === 'k') {
    for (const s of sides) {
      const guard = joint(o, 0, 0.149, 0);
      if (s > 0) {
        const inlay = joint(o, 0, 0.15, -0.086);
        inlay.rotation.y = pi;
        if (w) jewel(inlay, gold, azure, 0, 0, 0.082);
        else sun(inlay, 0, 0, 0.068);
      }
      guard.scale.x = s;
      relief(
        guard,
        [0, -0.035, 0.107, -0.022, 0.174, 0.049, 0.071, 0.022, 0, 0.055],
        edge,
        rock,
        -0.039,
      );
      if (w) lily(guard, 0.072, 0.003, -0.048, 0.58);
      else
        cord(
          o,
          lava,
          0.004,
          [s * 0.028, 0.181, -0.03],
          [s * 0.013, 0.334, -0.03],
          [s * 0.035, 0.391, -0.03],
          [s * 0.012, 0.528, -0.03],
          [s * 0.021, 0.631, -0.03],
          [0, 0.738, -0.03],
        );
    }
    if (w) jewel(o, gold, azure, 0.15, -0.062, 0.076);
    else sun(o, 0.145, -0.065, 0.075);
  }
  if (t === 'p' && !w) {
    for (const side of sides)
      cord(
        o,
        lava,
        0.007,
        [0.152, 0.182, side * 0.066],
        [0.151, 0.276, side * 0.066],
        [0.163, 0.368, side * 0.066],
      );
    part(o, diamond, copper, 0, 0.35, 0, 0.11, 0.151, 0.104);
  }
  if (t === 'r' && w) {
    for (const side of sides) {
      part(o, cube, gold, 0, 0.354, side * 0.133, 0.189, 0.189, 0.021);
      const face = joint(o, side * 0.088, 0.354, 0);
      face.rotation.y = (side * pi) / 2;
      for (let i = 0; i < 4; i++)
        disk(
          face,
          gold,
          0.034 * sin((i * pi) / 2),
          0.034 * cos((i * pi) / 2),
          0.004,
          0.032,
        );
      jewel(face, gold, azure, 0, 0.009, 0.033);
    }
    o.scale.set(1.12, 1.04, 1.13);
  }
  for (let j = 0; j < 6; j++)
    band(o, j % 2 ? edge : rock, -0.062 + j * 0.023, 0.024, 0.024, 0.012);
}
export function armour(
  root: Node,
  body: Node,
  t: string,
  w: boolean,
  hem: number,
) {
  const edge = w ? gold : bronze,
    rock = w ? ivory : basalt;
  const mage = t === 'q' || t === 'b',
    tower = t === 'r',
    king = t === 'k';
  const waist = joint(body, 0, 0.109, 0.153);
  if (w) jewel(waist, gold, azure, 0, 0.008, 0.056);
  else if (king || t === 'p') sun(waist, 0, 0.018, king ? 0.131 : 0.082);
  else relief(waist, [-0.058, 0, 0, 0.071, 0.058, 0, 0, -0.077], bronze, steel);
  const apron = joint(body, 0, 0.038, 0.194);
  apron.rotation.x = -0.147;
  const length = -hem + 0.033;
  if (w) {
    if (t === 'p' || tower) arch(apron, edge, silk, 0, -0.032, 0, 0.04, 0.091);
    else if (!mage) lily(apron, 0, -0.191, 0.068, 0.78);
    else
      for (const s of sides)
        cord(
          apron,
          gold,
          0.004,
          [s * 0.014, 0, 0],
          [s * 0.061, -0.13, 0.006],
          [s * 0.06, -length + 0.081, 0.01],
          [0, -length, 0.013],
        );
  } else {
    relief(
      apron,
      [
        -0.083,
        0.039,
        0.083,
        0.039,
        0.075,
        -length + 0.057,
        0,
        -length - 0.011,
        -0.075,
        -length + 0.057,
      ],
      edge,
      iron,
      0.003,
      0.93,
    );
    for (const s of sides)
      cord(
        apron,
        copper,
        0.004,
        [s * 0.047, 0.019, 0.025],
        [s * 0.038, -length * 0.44, 0.025],
        [s * 0.049, -length + 0.069, 0.025],
        [0, -length + 0.022, 0.025],
      );
    jewel(
      apron,
      bronze,
      t === 'b' ? lava : steel,
      -length + 0.09,
      0.027,
      0.047,
    );
  }
  for (const [i, s] of sides.entries()) {
    const arm = body.getObjectByName(i ? 'left' : 'right')!,
      knee = root.getObjectByName('knee' + i)!;
    const sign = Math.sign(arm.position.x);
    const shoulder = joint(body, arm.position.x, 0.365, 0.012);
    shoulder.rotation.z = -sign * (king ? 0.22 : 0.16);
    shoulder.scale.x = sign;
    if (!tower) {
      const wing = joint(shoulder, 0, 0, 0.116);
      wing.rotation.y = 0.22;
      wing.scale.setScalar(t === 'p' ? 0.76 : mage ? 0.84 : 1);
      if (w) {
        const arc = [
          -0.121, 0.008, -0.044, 0.079, 0.044, 0.094, 0.126, 0.051, 0.187,
          -0.046, 0.072, -0.004, -0.015, -0.002, -0.101, -0.047,
        ];
        relief(wing, arc, gold, ivory);
        cord(
          wing,
          honey,
          0.006,
          [-0.089, 0.023, 0.026],
          [-0.039, 0.056, 0.026],
          [0.046, 0.069, 0.026],
          [0.148, -0.009, 0.026],
        );
        for (let j = 0; j < 3; j++) {
          const arc = joint(wing, -0.018 + j * 0.044, 0.026, 0.025);
          arc.rotation.z = -0.32;
          disk(arc, gold, 0, 0, 0, 0.019);
          oval(arc, j === 0 ? azure : ash, 0, 0, 0.003, 0.018, 0.018, 0.012);
        }
        if (t === 'b') lily(wing, 0.079, 0.011, 0.036, 0.55);
      } else {
        const span = king ? 0.209 : 0.156;
        for (let j = 0; j < 2; j++) {
          const ridge = joint(wing, 0, -j * 0.056, -j * 0.014);
          relief(
            ridge,
            [
              -0.115,
              0.005,
              -0.011,
              0.105 - j * 0.012,
              span,
              0.041,
              span - 0.054,
              -0.051,
              0.019,
              -0.011,
              -0.076,
              -0.071,
            ],
            bronze,
            j ? basalt : steel,
          );
          cord(
            ridge,
            copper,
            0.005,
            [-0.084, -0.044, 0.025],
            [-0.012, 0.067, 0.025],
            [span - 0.024, 0.035, 0.025],
          );
          part(ridge, diamond, iron, 0.012, 0.016, 0.022, 0.063, 0.095, 0.027);
        }
      }
      // A curved shell links the shoulder crest to the rear mantle.
      loft(
        shoulder,
        rock,
        [
          [-0.038, 0.12, 0.112, 0, 0.023],
          [0.03, 0.133, 0.105, 0, 0.032],
          [0.078, 0.066, 0.062, 0, 0.002],
          [0.103, 0.003, 0.005],
        ],
        16,
      );
    }
    if (!tower || w) {
      for (let j = 0; j < 3; j++) {
        const vambrace = joint(arm, 0, -0.132 - j * 0.038, 0.028 + j * 0.024);
        vambrace.rotation.x = -0.55;
        band(vambrace, rock, 0, 0.081 - j * 0.004, 0.083 - j * 0.004, 0.044);
        band(
          vambrace,
          edge,
          -0.018,
          0.082 - j * 0.004,
          0.085 - j * 0.004,
          0.007,
        );
      }
      for (let j = 0; j < 4; j++) {
        const finger = joint(arm, 0, -0.246 - 0.025 * j, 0.166);
        oval(finger, rock, 0, 0, 0.014, 0.108, 0.026, 0.046);
        cord(
          finger,
          edge,
          0.003,
          [-0.036, 0, 0.032],
          [0, 0, 0.038],
          [0.04, 0, 0.031],
        );
      }
    }
    if (!mage) {
      const shin = joint(knee, 0, -0.005, tower ? 0.107 : 0.083);
      if (tower) shin.scale.setScalar(1.16);
      relief(
        shin,
        [
          -0.071, 0.001, 0, 0.069, 0.071, 0.001, 0.041, -0.061, 0, -0.108,
          -0.041, -0.061,
        ],
        edge,
        rock,
      );
      part(
        shin,
        diamond,
        w ? bone : steel,
        0,
        -0.005,
        0.022,
        0.087,
        0.107,
        0.048,
      );
      for (const d of sides)
        cord(
          shin,
          edge,
          0.004,
          [d * 0.043, -0.041, 0.017],
          [d * 0.028, -0.109, -0.018],
          [d * 0.038, -0.172, 0.011],
        );
      for (let j = 0; j < 3; j++) {
        const toe = joint(knee, 0, -0.205 + j * 0.017, 0.165 - j * 0.013);
        cord(
          toe,
          edge,
          0.004,
          [-0.067, -0.005, -0.035],
          [0, 0.012, 0],
          [0.067, -0.005, -0.035],
        );
      }
    }
    const collar = joint(body, 0, 0.347, 0.152);
    collar.scale.x = s;
    if (!tower) {
      cord(
        collar,
        edge,
        0.009,
        [0, -0.059, 0.017],
        [0.089, 0.003, -0.015],
        [0.157, 0.039, -0.06],
        [0.193, 0.042, -0.104],
      );
      if (w)
        for (let j = 0; j < 5; j++)
          oval(
            collar,
            honey,
            0.034 + j * 0.024,
            -0.025 + j * 0.015,
            0.014 - j * 0.014,
            0.012,
            0.012,
            0.012,
          );
      else
        relief(
          collar,
          [
            0.012, -0.049, 0.119, 0.064, 0.175, 0.072, 0.083, -0.036, 0.008,
            -0.097,
          ],
          bronze,
          steel,
        );
    }
    if (t === 'b') {
      const fall = joint(arm, 0, -0.09, -0.017);
      fall.rotation.z = -arm.rotation.z;
      fall.scale.x = sign;
      relief(
        fall,
        [-0.086, 0.089, 0.074, 0.1, 0.139, -0.348, 0.12, -0.44, 0.023, -0.291],
        edge,
        w ? ivory : iron,
        -0.043,
        0.94,
      );
      cord(
        fall,
        edge,
        0.005,
        [0.057, 0.045, -0.012],
        [0.089, -0.189, -0.012],
        [0.119, -0.383, -0.012],
      );
    }
    const tiers = mage ? 2 : 3;
    for (let j = 0; j < tiers; j++) {
      const hip = joint(
        body,
        s * (0.141 + j * 0.018),
        0.042 - j * (mage ? 0.109 : 0.068),
        0.093 + j * 0.006,
      );
      hip.rotation.y = s * 0.51;
      hip.scale.x = s * (tower ? 1.23 : 1);
      const tail = mage ? 0.252 : j === 2 && king ? 0.187 : 0.109;
      relief(
        hip,
        [
          -0.088,
          0.056,
          0.016,
          0.062,
          0.103,
          -tail,
          0.016,
          -tail * 0.67,
          -0.078,
          -0.049,
        ],
        edge,
        w ? ivory : j % 2 ? steel : basalt,
        0,
        0.935,
      );
      cord(
        hip,
        w ? ash : copper,
        0.004,
        [-0.064, 0.027, 0.023],
        [0.008, -0.014, 0.023],
        [0.075, -tail * 0.81, 0.023],
      );
      if (w && mage) lily(hip, 0.02, -0.078, 0.024, 0.54);
    }
    if (mage) {
      const train = joint(body, 0.162 * s, -0.169, 0.124);
      train.rotation.y = s * 0.57;
      train.rotation.x = -0.19;
      train.scale.x = s;
      relief(
        train,
        [
          -0.066, 0.164, 0.027, 0.184, 0.15, -0.227, 0.026, -0.19, -0.084,
          -0.236,
        ],
        edge,
        rock,
      );
      if (w) arch(train, gold, silk, 0.018, -0.079, 0.026, 0.034, 0.094);
      else
        cord(
          train,
          lava,
          0.003,
          [-0.044, 0.081, 0.025],
          [0, -0.024, 0.025],
          [-0.01, -0.083, 0.025],
          [0.041, -0.187, 0.025],
        );
    }
  }
}
export function siege(body: Node, w: boolean) {
  for (const i of [0, 1]) {
    const arm = body.getObjectByName(i ? 'left' : 'right')!;
    for (let j = 0; j < 12; j++) {
      const wall = joint(arm, 0, 0.079, 0);
      wall.rotation.y = (j * pi) / 6;
      part(wall, cube, w ? ash : copper, 0, 0, 0.144, 0.004, 0.081, 0.006);
      if (j % 2 === 0)
        part(
          wall,
          cube,
          w ? ivory : steel,
          0,
          0.057,
          0.126,
          0.066,
          0.071,
          0.041,
        );
    }
    band(arm, w ? gold : bronze, 0.024, 0.153, 0.153, 0.011);
    if (w) {
      for (let j = -2; j <= 2; j++) {
        const bay = joint(arm, 0, 0, 0);
        bay.rotation.y = j * 0.51;
        arch(bay, gold, silk, 0, 0.064, 0.146, 0.016, 0.039);
      }
    } else {
      arm.scale.set(1.19, 1.22, 1.21);
      for (let j = -1; j <= 1; j++) {
        const window = joint(
          arm,
          j * 0.066,
          0.078,
          0.143 - Math.abs(j) * 0.011,
        );
        window.rotation.y = j * 0.45;
        relief(
          window,
          [-0.025, 0.041, 0.025, 0.041, 0.025, -0.041, -0.025, -0.041],
          bronze,
          basalt,
        );
        part(window, diamond, lava, 0, 0, 0.023, 0.008, 0.044, 0.007);
      }
      for (let j = 0; j < 4; j++) {
        const block = joint(arm, (j - 1.5) * 0.062, -0.301, 0.233);
        relief(
          block,
          [
            -0.028, 0.068, 0.028, 0.068, 0.028, -0.051, 0.014, -0.072, -0.028,
            -0.061,
          ],
          copper,
          steel,
        );
        part(block, cube, basalt, 0, 0.062, -0.073, 0.059, 0.06, 0.146);
      }
      for (let j = 0; j < 6; j++) {
        const cuff = joint(arm, 0, -0.167, 0.068);
        cuff.rotation.y = (j * pi) / 3;
        part(cuff, cube, steel, 0, 0, 0.119, 0.092, 0.097, 0.051);
        part(cuff, diamond, bronze, 0, 0.017, 0.146, 0.077, 0.106, 0.033);
      }
    }
  }
  if (!w) {
    relief(
      joint(body, 0, 0.252, 0.214),
      [-0.132, 0.044, 0.132, 0.044, 0, -0.093],
      bronze,
      steel,
    );
    jewel(body, bronze, lava, 0.258, 0.24, 0.05);
    for (let i = -1; i <= 1; i++)
      part(body, cube, steel, i * 0.099, 0.35, 0.155, 0.081, 0.116, 0.071);
    relief(
      joint(body, 0, 0.258, 0.19),
      [-0.175, 0.051, 0.175, 0.051, 0.175, -0.029, 0, -0.147, -0.175, -0.029],
      bronze,
      basalt,
    );
  } else {
    arch(body, gold, silk, 0, -0.026, 0.212, 0.084, 0.138);
  }
}

// Bake each rigid part once per prototype. Keep the named animation pivots.
export function bake(root: T.Group) {
  const pivots = [
    root,
    ...[
      'torso',
      'right',
      'left',
      'grip',
      'offhand',
      'hip0',
      'hip1',
      'knee0',
      'knee1',
    ].map((name) => root.getObjectByName(name)!),
  ];
  root.updateMatrixWorld(true);
  for (const pivot of pivots) {
    const inverse = pivot.matrixWorld.clone().invert();
    const sets = new Map<Mat, T.BufferGeometry[][]>();
    function collect(node: Node) {
      if (pivots.includes(node)) return;
      if (node instanceof T.Mesh) {
        const source = node.geometry as T.BufferGeometry;
        const fine =
          (source instanceof T.TubeGeometry &&
            source.parameters.radius < 0.01) ||
          (source instanceof T.SphereGeometry &&
            Math.max(...node.scale.toArray()) < 0.038);
        const transform = inverse.clone().multiply(node.matrixWorld);
        const g = source.clone();
        if (!g.index)
          g.setIndex(
            Array.from(
              { length: g.getAttribute('position').count },
              (_, i) => i,
            ),
          );
        if (transform.determinant() < 0) {
          const idx = g.index!.array;
          for (let i = 0; i < idx.length; i += 3) {
            const tmp = idx[i];
            idx[i] = idx[i + 1];
            idx[i + 1] = tmp;
          }
        }
        g.applyMatrix4(transform);
        if (!sets.has(node.material)) sets.set(node.material, [[], []]);
        sets.get(node.material)![fine ? 1 : 0].push(g);
      }
      node.children.forEach(collect);
    }
    pivot.children.forEach(collect);
    for (const child of [...pivot.children])
      if (!pivots.includes(child)) pivot.remove(child);
    for (const [mat, groups] of sets)
      groups.forEach((group, i) => {
        if (!group.length) return;
        const mesh = new T.Mesh(mergeGeometries(group), mat);
        mesh.userData.fine = !!i;
        pivot.add(mesh);
      });
  }
}
