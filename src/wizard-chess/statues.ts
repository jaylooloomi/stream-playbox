import * as T from 'three';
import type { Piece } from 'chess.js';
export const cube = new T.BoxGeometry(),
  diamond = new T.OctahedronGeometry(0.5),
  ball = new T.SphereGeometry(0.5, 10, 8),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  taper = new T.CylinderGeometry(0.34, 0.5, 1, 10),
  spike = new T.ConeGeometry(0.5, 1, 8);
const ring = new T.TorusGeometry(0.46, 0.04, 6, 24);
export const stone = (color: number, metalness = 0.12) =>
  new T.MeshStandardMaterial({
    color,
    roughness: 0.54,
    metalness,
    flatShading: true,
  });
export const gold = stone(0xf2b954, 0.48),
  bronze = stone(0xd47835, 0.42),
  ivory = stone(0xfff0ce),
  basalt = stone(0x393447),
  voidMat = stone(0x131322),
  silk = stone(0x183964);
export const lava = new T.MeshBasicMaterial({ color: 0xff6818 }),
  ice = new T.MeshBasicMaterial({ color: 0x60faff });
export function part(
  o: T.Object3D,
  g: T.BufferGeometry,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const a = new T.Mesh(g, m);
  a.position.set(x, y, z);
  a.scale.set(w, h, d);
  o.add(a);
  return a;
}
function joint(o: T.Object3D, x: number, y: number, z: number) {
  const a = new T.Group();
  o.add(a);
  a.position.set(x, y, z);
  return a;
}
// The local +Z axis is the direction of travel. Pivot the limbs independently of the armour.
export function sculpt({ color, type: t }: Piece) {
  const white = color === 'w',
    rock = white ? ivory : basalt,
    edge = white ? gold : bronze,
    gem = white ? ice : lava,
    cloth = white ? silk : voidMat;
  const root = new T.Group(),
    body = joint(root, 0, 0.43, 0),
    head = joint(body, 0, 0.49, 0);
  const tall = t === 'k' || t === 'q' || t === 'b',
    tower = t === 'r';
  root.scale.setScalar(
    t === 'p' ? 0.76 : t === 'k' ? 1.09 : t === 'n' ? 0.97 : 1,
  );
  const legs = [],
    arms = [];
  for (const side of [-1, 1]) {
    const leg = joint(root, side * 0.114, 0.44, 0),
      knee = joint(leg, 0, -0.195, 0);
    legs.push({ leg, knee });
    part(leg, tube, cloth, 0, -0.09, 0, 0.16, 0.22, 0.16);
    part(knee, taper, rock, 0, -0.09, 0, 0.185, 0.21, 0.18);
    part(knee, diamond, edge, 0, 0, 0.08, 0.16, 0.19, 0.1);
    part(knee, cube, rock, 0, -0.192, 0.04, 0.18, 0.105, 0.265);
    part(knee, cube, edge, 0, -0.23, 0.04, 0.19, 0.028, 0.27);
    const arm = joint(body, side * (tower ? 0.31 : 0.245), 0.309, 0);
    arms.push(arm);
    part(arm, tube, cloth, 0, -0.12, 0, 0.133, 0.28, 0.14);
    part(arm, taper, rock, 0, -0.21, 0.06, 0.16, 0.205, 0.16).rotation.x =
      -0.64;
    part(arm, ball, edge, 0, -0.275, 0.13, 0.155, 0.16, 0.16);
    part(arm, taper, rock, 0, 0.01, 0, tower ? 0.32 : 0.235, 0.16, 0.27);
    part(arm, tube, edge, 0, -0.045, 0, tower ? 0.325 : 0.24, 0.035, 0.275);
    if (tower)
      for (let i = -1; i <= 1; i++)
        part(arm, cube, rock, i * 0.104, 0.105, 0, 0.066, 0.09, 0.21);
    if (!white) part(arm, diamond, lava, 0, 0.02, 0.13, 0.036, 0.125, 0.026);
  }
  part(body, taper, cloth, 0, 0.03, -0.156, 0.5, 0.74, 0.17).rotation.x = 0.23;
  part(
    body,
    taper,
    rock,
    0,
    tall ? -0.085 : 0,
    0,
    0.48,
    tall ? 0.52 : 0.24,
    0.39,
  );
  part(
    body,
    taper,
    rock,
    0,
    0.238,
    0,
    tower ? 0.57 : 0.45,
    0.35,
    0.33,
  ).rotation.z = Math.PI;
  part(body, tube, edge, 0, 0.075, 0, 0.401, 0.056, 0.356);
  part(body, diamond, edge, 0, 0.276, 0.155, 0.36, 0.234, 0.105);
  part(body, diamond, gem, 0, 0.276, 0.208, 0.108, 0.16, 0.05);
  part(body, diamond, cloth, 0, -0.05, 0.197, 0.174, 0.43, 0.04);
  part(body, tube, edge, 0, 0.38, 0, 0.35, 0.06, 0.32);
  if (t === 'n') {
    part(head, taper, rock, 0, 0.047, 0, 0.283, 0.42, 0.31).rotation.x = 0.35;
    part(head, ball, rock, 0, 0.206, 0.09, 0.29, 0.275, 0.32);
    part(head, taper, rock, 0, 0.15, 0.239, 0.204, 0.329, 0.193).rotation.x =
      -1.02;
    for (const i of [-1, 1]) {
      part(head, spike, edge, i * 0.087, 0.355, 0.03, 0.08, 0.155, 0.09);
      part(head, ball, gem, i * 0.107, 0.224, 0.17, 0.064, 0.049, 0.06);
    }
    for (let i = 0; i < 6; i++)
      part(
        head,
        spike,
        white ? gold : lava,
        0,
        0.3 - i * 0.064,
        -0.095 - i * 0.029,
        0.108,
        0.247,
        0.127,
      ).rotation.x = -1.07;
  } else {
    part(head, tube, rock, 0, 0.046, 0, 0.303, 0.297, 0.31);
    part(head, tube, voidMat, 0, 0.055, 0, 0.315, 0.076, 0.315);
    for (const i of [-1, 1])
      part(
        head,
        cube,
        gem,
        i * 0.062,
        0.055,
        0.151,
        0.069,
        0.024,
        0.02,
      ).rotation.z = i * 0.19;
    part(head, diamond, edge, 0, 0.036, 0.162, 0.064, 0.228, 0.05);
    part(head, tube, edge, 0, 0.114, 0, t === 'p' ? 0.426 : 0.354, 0.04, 0.355);
    if (t === 'p') part(head, ball, rock, 0, 0.127, 0, 0.331, 0.25, 0.34);
    if (t === 'b') {
      part(head, diamond, edge, 0, 0.274, 0, 0.4, 0.487, 0.256);
      part(head, diamond, gem, 0, 0.276, 0.114, 0.126, 0.26, 0.056);
    }
    if (t === 'q') {
      part(head, ring, edge, 0, 0.17, -0.145, 0.566, 0.566, 0.566);
    }
    if (t === 'k' || t === 'q' || tower) {
      part(head, tube, tower ? rock : edge, 0, 0.181, 0, 0.366, 0.117, 0.366);
      for (let j = 0; j < 8; j++) {
        const a = (Math.PI * j) / 4;
        part(
          head,
          tower ? cube : spike,
          tower ? rock : edge,
          0.152 * Math.sin(a),
          0.263,
          0.152 * Math.cos(a),
          0.084,
          tower ? 0.108 : j % 2 ? 0.16 : 0.289,
          0.089,
        ).rotation.y = a;
      }
    }
  }
  const grip = joint(arms[0], 0, -0.26, 0.15);
  const pole = t === 'b' || (t === 'p' && white) || (t === 'n' && !white);
  part(
    grip,
    tube,
    edge,
    0,
    pole ? 0.204 : 0.096,
    0,
    0.048,
    pole ? 0.994 : 0.54,
    0.048,
  );
  if (tower || (!white && t === 'p')) {
    part(grip, cube, rock, 0, 0.395, 0, 0.195, 0.198, 0.398);
    for (const s of [-1, 1])
      part(grip, cube, edge, 0, 0.395, s * 0.168, 0.21, 0.214, 0.049);
  } else if (t === 'b' || t === 'q') {
    part(grip, ring, edge, 0, pole ? 0.765 : 0.484, 0, 0.24, 0.295, 0.25);
    part(grip, diamond, gem, 0, pole ? 0.765 : 0.484, 0, 0.123, 0.216, 0.115);
  } else if (pole) part(grip, diamond, rock, 0, 0.74, 0, 0.153, 0.369, 0.117);
  else {
    part(grip, cube, edge, 0, 0.16, 0, 0.285, 0.049, 0.081);
    part(grip, diamond, rock, 0, 0.426, 0, 0.15, 0.72, 0.087);
    part(grip, diamond, gem, 0, 0.43, 0.037, 0.043, 0.618, 0.021);
  }
  if (!tall) {
    const shield = joint(arms[1], 0.028, -0.166, 0.207);
    for (const [i, m] of [edge, cloth].entries()) {
      if (tower)
        part(
          shield,
          cube,
          m,
          0,
          0,
          i * 0.036,
          0.385 - i * 0.06,
          0.646 - i * 0.065,
          0.07,
        );
      else
        part(
          shield,
          tube,
          m,
          0,
          0,
          i * 0.037,
          0.419 - i * 0.055,
          0.073,
          0.419 - i * 0.055,
        ).rotation.x = Math.PI / 2;
    }
    part(shield, diamond, edge, 0, 0, 0.088, 0.205, 0.342, 0.081);
    part(shield, diamond, gem, 0, 0, 0.13, 0.075, 0.138, 0.032);
  }
  return { root, body, legs, arms, grip, white };
}
