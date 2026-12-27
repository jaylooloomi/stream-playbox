import { MathUtils } from "three";
const { PI, sin, cos } = Math;
const smoothStep = MathUtils.smoothstep;
export const N = 192,
  M = 42;

// Each recipe only changes at the start of a piece or a scoring event.
// Cache the two endpoints so scrubbing a fold does not rebuild its trig terms.
export function createPattern() {
  return {
    flat: new Float32Array((N + 1) * (M + 1) * 3),
    foldNoise: new Float32Array((N + 1) * (M + 1)),
    closed: new Float32Array((N + 1) * (M + 1) * 3),
  };
}

export function shape(pattern, s) {
  const { flat, closed } = pattern;
  pattern.rolled = s.rolled;
  pattern.crescent = !s.rolled && !s.round;
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * PI * 2,
        r = j / M,
        u = r * cos(a),
        v = r * sin(a);
      const pleat = sin(s.count * a + s.seed + 2 * r);
      let x, y, z;
      if (s.rolled) {
        const wobble =
          0.013 * sin(3 * a + s.seed) * sin(PI * r) +
          0.009 * cos(5 * a + 4 * r) * sin(PI * r);
        const radius = 0.79 * sin(PI * r) * (1 + wobble);
        x = radius * cos(a + 0.32 * r);
        z = radius * sin(a + 0.32 * r);
        y = 0.78 * (1 - cos(PI * r)) + 0.004 * sin(PI * r) ** 2 * pleat * r;
      } else if (s.round) {
        // Gather the rim into a narrow twist, then flare the last pleats
        // outward before returning to a single closed point at the centre.
        const neck = smoothStep(r, 0.73, 0.865);
        const crown = smoothStep(r, 0.865, 0.952);
        const cap = smoothStep(r, 0.952, 1);
        // Roll the gathered tips inward. Fade the uneven rim to a shared
        // centre so neighbouring folds stay sealed even on a tall pouch.
        const rim = crown * (1 - cap);
        const pinch = sin(3 * a + s.seed) + 0.45 * cos(5 * a - s.seed);
        const radius =
          (0.91 * sin(PI * r) * (1 - 0.41 * neck) + 0.14 * rim) *
          (1 +
            (0.12 * r ** 1.55 + 0.022 * crown) * pleat +
            0.025 * sin(3 * a + s.seed) * r + 0.076 * rim * pinch);
        const twist = a + 0.43 * r + 0.29 * neck + 0.25 * crown + 0.39 * cap;
        x = radius * cos(twist);
        z = radius * sin(twist);
        y =
          0.56 * (1 - cos(PI * r)) +
          0.085 * neck +
          0.123 * crown -
          0.115 * cap +
          0.032 * rim * pinch +
          (0.044 * r ** 4 - 0.016 * crown) * pleat * (1 - cap);
      } else {
        // Pleats lean inward from both ends. Only the front wall gathers,
        // leaving a continuous curved back and a narrow pinched flange.
        const front = Math.max(0, sin(a));
        const phase =
          Math.abs(u) * (s.count * 1.62 + 3.2) +
          s.seed +
          5.6 * (1 - r) +
          0.26 * sin(9 * u + s.seed);
        const tuck = (0.5 + 0.5 * cos(phase)) ** 2;
        const flange = smoothStep(r, 0.8, 0.96);
        const wall = 1 - smoothStep(r, 0.64, 0.967);
        const soft = 1 - u * u;
        x =
          u * 1.37 +
          0.042 * sin(s.seed) * r * r -
          0.084 * u * tuck * front * wall;
        y =
          1.16 * r ** 2.6 * (1 - 0.69 * u * u) +
          0.022 * sin(11 * u + s.seed) * flange +
          0.015 * tuck * r ** 4;
        z =
          0.53 * u * u -
          0.185 +
          v * (0.99 * wall + 0.046 * (1 - r ** 10)) +
          0.31 * front * (0.24 - tuck) * r ** 3 * (1 - r ** 12) +
          0.068 * tuck * r ** 5 * soft +
          0.017 * sin(5 * a + s.seed) * r * (1 - r);
      }

      const idx = 3 * (j * (N + 1) + i);
      if (s.rolled) pattern.foldNoise[idx / 3] = v * sin(s.count * a + s.seed);
      flat[idx] = 1.58 * u;
      flat[idx + 1] = 0.03;
      flat[idx + 2] = 1.58 * v;
      closed[idx] = x;
      closed[idx + 1] = 0.03 + Math.max(0, y - 0.055) * (s.height ?? 1) - 0.028;
      closed[idx + 2] = z * (s.fullness ?? 1);
    }
}

// The right side loses support first as the server slides left. Keep the
// portion's volume constant as its footprint spreads on contact.
export function depositPose(t, seed) {
  const step = (a, b) => smoothStep(t, a, b);
  const released = step(0.228, 0.251);
  const gathered = step(0.29, 0.36);
  const weight = 1 + 0.12 * sin(seed);
  const impact = step(0.239, 0.255) - step(0.255, 0.29);
  const height = 1 - weight * (0.14 * impact + 0.06 * (released - gathered));
  const width = (1 + 0.035 * impact) / Math.sqrt(height);
  return {
    drag: -0.075 * weight * (step(0.215, 0.239) - step(0.239, 0.309)),
    tilt: -0.13 * step(0.224, 0.239) * (1 - released),
    drop: 0.135 * released - 0.04 * gathered,
    width,
    height,
    depth: 1 / (width * height),
  };
}

// Curl the lifted side toward the hand. Compress the horizontal span as
// the sheet bends, keeping the unsupported edge lower than the grip.
export function liftSheet(flat, output, amount) {
  for (let i = 0; i < flat.length; i += 3) {
    const u = (flat[i] / 1.58 + 1) * 0.5;
    const v = flat[i + 2] / 1.58;
    const bend = u * u * amount;
    output[i] = flat[i] - 0.14 * bend * bend;
    output[i + 1] = flat[i + 1] + 0.78 * bend + 0.22 * v * v * amount;
    output[i + 2] = flat[i + 2] * (1 - 0.014 * v * v * amount * amount);
  }
}

// Pause at each pleat while pressing, travel between presses.
export function seamPose(f) {
  const travel = smoothStep(f, 0.47, 0.97);
  const phase = travel * 4 * PI * 2;
  return {
    u: 0.2 + 0.62 * (travel - (0.73 * sin(phase)) / (8 * PI)),
    press: 0.5 + 0.5 * cos(phase),
    weight: smoothStep(f, 0.18, 0.49),
  };
}

export function deform(pattern, output, f) {
  const { flat, closed } = pattern;
  const seam = pattern.crescent ? seamPose(f) : null;
  const seal = seam ? smoothStep(f, 0.24, 0.52) * (1 - f) : 0;
  const gather = pattern.rolled ? 0.085 * sin(PI * f) : 0;
  const press = seam ? seam.press : .5+.5*cos(6*PI*f);
  const pressure = sin(f * PI) * press;
  const pull = seam ? Math.max(0,sin(smoothStep(f,.47,.97)*8*PI)) : Math.max(0,sin(6*PI*f));
  for (let i = 0; i < flat.length; i += 3) {
    let fold = f;
    if (seal && i >= 3 * (N + 1) * Math.ceil(0.65 * M)) {
      const radius = Math.floor(i / (3 * (N + 1))) / M;
      const u = Math.abs(flat[i]) / (1.58 * radius);
      const behind = 1 - smoothStep(u, seam.u - 0.03, seam.u + 0.27);
      fold += seal * behind * smoothStep(radius, 0.65, 0.995);
    }
    const blend = 1 - fold;
    const rim = gather ? gather * pattern.foldNoise[i / 3] : 0;
    const x = flat[i] * blend + closed[i] * fold + flat[i] * rim;
    const y = flat[i + 1] * blend + closed[i + 1] * fold;
    const z = flat[i + 2] * blend + closed[i + 2] * fold + flat[i + 2] * rim;
    // Local compression near the fingers, easing out on release.
    const influence = Math.max(0, 1 - z * z * 3) * pressure;
    output[i] = x * (1 - 0.052 * influence);
    let dy = 0;
    if (!pattern.rolled && i >= 3*(N+1)*Math.ceil(.66*M)) {
      const radius = Math.floor(i/(3*(N+1)))/M;
      const u = Math.abs(flat[i])/(1.58*radius);
      const centre = seam ? seam.u : 1;
      const pad = Math.max(0,1-((u-centre)/.16)**2);
      const contact = seam ? seam.weight : smoothStep(f,.03,.29);
      // Dip, pull the loaded rim up, retain shallow dents behind the pads.
      const imprint = seam ? Math.max(0,1-((u-.2)/.155-Math.round((u-.2)/.155))**2*12)
        * smoothStep(centre,u-.03,u+.03) * smoothStep(u,.12,.2) * (1-smoothStep(u,.82,.9)) : 0;
      dy = smoothStep(radius,.66,.98)*contact*
        (pad*pad*(.10*pull-.083*press)*(1-smoothStep(f,.93,1))-.028*imprint);
    }
    output[i + 1] = y + dy;
    output[i + 2] = z;
  }
}

// Find each shoulder of the gathering neck on the live deformed mesh.
// The mean of a short arc keeps the fingertips from flickering between pleats.
export function pouchContact(positions, side, fold, target) {
  const row = Math.round(0.88 * M) * (N + 1);
  const turn = Math.atan2(0.155 * fold, 1.39 * (1 - fold) + 0.192 * fold);
  const angle = (side < 0 ? PI : 2 * PI) - turn;
  const index = (angle * N) / (2 * PI);
  const mid = Math.floor(index);
  const alpha = index - mid;
  let x = 0,
    y = 0,
    z = 0;
  for (let k = -4; k <= 4; k++) {
    const idx = (row + ((mid + k + N) % N)) * 3;
    x += positions[idx] * (1 - alpha) + positions[idx + 3] * alpha;
    y += positions[idx + 1] * (1 - alpha) + positions[idx + 4] * alpha;
    z += positions[idx + 2] * (1 - alpha) + positions[idx + 5] * alpha;
  }
  return target.set(x / 9 + side * 0.074, y / 9 + 0.09, z / 9);
}
