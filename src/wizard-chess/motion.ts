import { attackNames } from './attacks';
import * as T from 'three';
import type { sculpt } from './statues';

export type Actor = ReturnType<typeof sculpt>;
type Key = `${'w' | 'b'}${Actor['type']}`;
// Shoulder lift, weapon pitch, lateral sweep and torso twist, in radians.
type Pose = [number, number, number, number];
interface Style {
  name: string;
  stride: number;
  swing: number;
  bob: number;
  reach: number;
  charge: number;
  swingTime: number;
  force: number;
  tip: number;
  ready: Pose;
  hit: Pose;
  finish: Pose;
}
export const styles: Record<Key, Style> = {
  wk: {
    name: attackNames.wk,
    stride: 0.46,
    swing: 0.29,
    bob: 0.024,
    reach: 0.91,
    charge: 0.47,
    swingTime: 0.22,
    force: 1.25,
    tip: 0.7,
    ready: [2.37, -0.6, -0.17, -0.21],
    hit: [1.15, 1.65, -0.08, 0.2],
    finish: [0.49, 2.51, 0.26, 0.41],
  },
  wq: {
    name: attackNames.wq,
    stride: 0.57,
    swing: 0.22,
    bob: 0.014,
    reach: 1.05,
    charge: 0.34,
    swingTime: 0.23,
    force: 0.94,
    tip: 0.81,
    ready: [1.36, 0.84, 1.68, 0.91],
    hit: [1.08, 1.61, 0.015, -0.32],
    finish: [0.88, 1.89, -1.66, -1.08],
  },
  wb: {
    name: attackNames.wb,
    stride: 0.42,
    swing: 0.16,
    bob: 0.012,
    reach: 1.32,
    charge: 0.56,
    swingTime: 0.24,
    force: 0.78,
    tip: 0.77,
    ready: [1.56, -0.19, 0.3, 0.39],
    hit: [0.81, 1.09, -0.26, -0.29],
    finish: [0.72, 1.21, -0.35, -0.38],
  },
  wn: {
    name: attackNames.wn,
    stride: 0.63,
    swing: 0.64,
    bob: 0.052,
    reach: 0.92,
    charge: 0.28,
    swingTime: 0.19,
    force: 1.06,
    tip: 0.59,
    ready: [2.05, -0.36, -1.19, -0.76],
    hit: [0.93, 1.76, -0.035, 0.24],
    finish: [0.46, 2.22, 1.2, 0.9],
  },
  wr: {
    name: attackNames.wr,
    stride: 0.39,
    swing: 0.34,
    bob: 0.063,
    reach: 0.77,
    charge: 0.59,
    swingTime: 0.26,
    force: 1.65,
    tip: 0.42,
    ready: [2.64, -0.98, -0.24, -0.53],
    hit: [0.92, 1.88, 0.08, 0.44],
    finish: [0.27, 2.69, 0.61, 0.64],
  },
  wp: {
    name: attackNames.wp,
    stride: 0.37,
    swing: 0.53,
    bob: 0.033,
    reach: 0.99,
    charge: 0.24,
    swingTime: 0.14,
    force: 0.73,
    tip: 0.85,
    ready: [-0.47, 1.48, 0.2, -0.63],
    hit: [1.22, 1.39, 0.035, 0.27],
    finish: [1.33, 1.37, 0.21, 0.33],
  },
  bk: {
    name: attackNames.bk,
    stride: 0.51,
    swing: 0.32,
    bob: 0.04,
    reach: 0.89,
    charge: 0.48,
    swingTime: 0.24,
    force: 1.42,
    tip: 0.59,
    ready: [1.67, 1.21, -1.72, -1.04],
    hit: [0.9, 1.57, 0.06, 0.27],
    finish: [0.72, 1.88, 1.88, 1.18],
  },
  bq: {
    name: attackNames.bq,
    stride: 0.52,
    swing: 0.44,
    bob: 0.019,
    reach: 0.79,
    charge: 0.32,
    swingTime: 0.18,
    force: 1.02,
    tip: 0.46,
    ready: [1.86, 1.28, -1.48, -0.41],
    hit: [1.17, 1.64, 0.44, 0.16],
    finish: [0.86, 2.05, 1.36, 0.32],
  },
  bb: {
    name: attackNames.bb,
    stride: 0.49,
    swing: 0.27,
    bob: 0.015,
    reach: 1.44,
    charge: 0.6,
    swingTime: 0.19,
    force: 1.12,
    tip: 0.8,
    ready: [2.11, -0.41, -0.3, -0.39],
    hit: [1.22, 0.49, 0.21, 0.21],
    finish: [0.64, 1.27, 0.18, 0.36],
  },
  bn: {
    name: attackNames.bn,
    stride: 0.73,
    swing: 0.57,
    bob: 0.065,
    reach: 1.14,
    charge: 0.21,
    swingTime: 0.16,
    force: 1.16,
    tip: 0.85,
    ready: [0.06, 0.88, 0.17, -0.42],
    hit: [1.11, 1.62, -0.018, 0.29],
    finish: [1.34, 1.78, 0.14, 0.48],
  },
  br: {
    name: attackNames.br,
    stride: 0.44,
    swing: 0.41,
    bob: 0.078,
    reach: 0.68,
    charge: 0.51,
    swingTime: 0.22,
    force: 1.79,
    tip: 0,
    ready: [-0.86, 0.17, 0, -0.85],
    hit: [1.29, 1.47, 0, 0.44],
    finish: [1.55, 1.55, 0, 0.79],
  },
  bp: {
    name: attackNames.bp,
    stride: 0.34,
    swing: 0.69,
    bob: 0.043,
    reach: 0.67,
    charge: 0.29,
    swingTime: 0.16,
    force: 0.92,
    tip: 0.35,
    ready: [2.31, 0.2, -0.94, -0.7],
    hit: [1.23, 1.56, 0.12, 0.28],
    finish: [0.37, 2.39, 0.72, 0.77],
  },
};
const smooth = (x: number) => T.MathUtils.smoothstep(x, 0, 1);
const { sin, cos, PI } = Math;
export function choreography(a: Actor) {
  const key: Key = `${a.white ? 'w' : 'b'}${a.type}`,
    style = styles[key];
  const joints = [
    a.body,
    ...a.arms,
    a.grip,
    a.offhand,
    ...a.legs.flatMap(({ leg, knee }) => [leg, knee]),
  ];
  const base = joints.map((j) => ({
    rotation: j.quaternion.clone(),
    position: j.position.clone(),
  }));
  function reset() {
    joints.forEach((j, i) => {
      j.quaternion.copy(base[i].rotation);
      j.position.copy(base[i].position);
    });
  }
  function walk(progress: number, distance: number) {
    reset();
    const cycles = Math.max(1, Math.round(distance / (2 * style.stride)));
    const phase = 2 * PI * progress * cycles,
      weight = smooth(Math.min(progress, 1 - progress) * cycles * 5);
    const step = sin(phase) * weight,
      lift = Math.abs(cos(phase)) * weight;
    const heavy = a.type === 'r',
      gliding = a.type === 'b' || a.type === 'q';
    const swing = step * style.swing;
    a.body.position.y += style.bob * (heavy ? lift * lift : lift);
    a.body.position.x += step * (heavy ? 0.043 : gliding ? 0.012 : 0.023);
    a.body.rotation.set(
      weight * (heavy ? 0.16 : 0.08),
      swing * 0.45,
      -step * (heavy ? 0.1 : 0.046),
    );
    a.legs.forEach(({ leg, knee }, i) => {
      const sign = i ? 1 : -1;
      const kneeLift = Math.max(0, sign * cos(phase)) * weight;
      leg.rotation.x =
        -sign * step * (gliding ? 0.31 : heavy ? 0.44 : 0.56) - 0.36 * kneeLift;
      knee.rotation.x = kneeLift * (heavy ? 0.61 : 0.87);
      leg.position.y += kneeLift * 0.028;
    });
    a.arms.forEach((arm, i) => {
      if (key === 'wk') return;
      arm.rotateX((i ? -1 : 1) * swing * (i && a.type === 'p' ? 0.35 : 1));
    });
    if (key !== 'wk') a.grip.rotateX(-swing * 0.72);
    if (key === 'bq') a.offhand.rotateX(swing * 0.72);
    if (a.type === 'n' && distance > 1.3) {
      const flight = sin(PI * progress) ** 2;
      a.body.rotation.x += flight * 0.22;
      a.legs[0].leg.rotation.x -= flight * 0.84;
      a.legs[1].knee.rotation.x += flight * 1.04;
      a.root.position.y += flight * (a.white ? 0.67 : 0.49);
    }
  }
  function attack(t: number) {
    reset();
    const wind = smooth((t + style.charge + style.swingTime) / style.charge);
    const strike = smooth(1 + t / style.swingTime);
    const follow = smooth((t - 0.018) / (0.18 * style.force + 0.045));
    const weight = wind * (1 - smooth((t - 0.21) / 0.32));
    if (!weight) return;
    const values = style.ready.map((v, i) =>
      T.MathUtils.lerp(
        T.MathUtils.lerp(v, style.hit[i], strike),
        style.finish[i],
        follow,
      ),
    );
    const [raise, pitch, yaw, turn] = values;
    const lean = strike * (a.type === 'b' ? 0.1 : 0.24) - 0.13 * (1 - strike);
    a.body.rotation.set(lean, turn, -0.065 * turn, 'YXZ');
    a.body.position.y -= weight * ((1 - strike) * 0.037 + follow * 0.043);
    a.body.position.z +=
      weight * ((strike - 0.5) * 0.14 + (key === 'br' ? 0.09 * strike : 0));
    a.legs.forEach(({ leg, knee }, i) => {
      leg.rotation.x = (i ? 0.31 : -0.41) * weight;
      knee.rotation.x = (i ? 0.14 : 0.31) * weight;
    });
    function swingArm(i: number, armLift: number, tilt: number, sweep: number) {
      const arm = a.arms[i],
        hand = i ? a.offhand : a.grip;
      const side = Math.sign(arm.position.x);
      arm.rotation.set(
        -armLift,
        -side * 0.24,
        key === 'wk' ? 0.62 : side * (0.28 - 0.45 * strike),
        'YXZ',
      );
      // Keep weapon aim in actor space even while the shoulders turn.
      const aim = new T.Quaternion().setFromEuler(
        new T.Euler(tilt, sweep, 0, 'YXZ'),
      );
      hand.quaternion
        .copy(a.body.quaternion)
        .multiply(arm.quaternion)
        .invert()
        .multiply(aim);
    }
    swingArm(0, raise, pitch, yaw);
    if (key === 'bq') swingArm(1, raise + 0.17, pitch - 0.32, -yaw);
    else if (key === 'wk') {
      a.arms[1].rotation.set(-raise, 0, -0.62, 'YXZ');
    } else
      a.arms[1].rotation.x =
        key === 'br'
          ? -0.92 * (1 - strike) + 0.33 * strike
          : -0.6 + 0.47 * strike;
    for (let i = 0; i < 5; i++)
      joints[i].quaternion.slerp(base[i].rotation, 1 - weight);
  }
  return { key, style, reset, walk, attack };
}
