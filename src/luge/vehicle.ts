import type { Suspension } from "./suspension";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";

const dark = "#182336",
  rubber = "#10151e",
  trim = "#e6edef",
  metal = "#798897";
const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.37,
  metalness: 0.13,
});
const sphere = new T.SphereGeometry(0.5, 14, 9).toNonIndexed();
// Eyes, pupils and blushes are a few pixels wide.
const bead = new T.SphereGeometry(0.5, 10, 6).toNonIndexed();
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 18).toNonIndexed();
const V = T.Vector3;
// Bake the parts which move together into one draw call per rigid body.
class Body {
  parts: T.BufferGeometry[] = [];
  private geometry?: T.BufferGeometry;
  add(
    shape: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const c = new T.Color(color),
      count = shape.getAttribute("position").count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    shape.setAttribute("color", new T.BufferAttribute(colors, 3));
    shape.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    this.parts.push(shape);
  }
  box(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.025,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.add(new RoundedBoxGeometry(w, h, d, 1, r), color, x, y, z, rx, ry, rz);
  }
  oval(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
  ) {
    const shape = Math.max(w, h, d) < 0.3 ? bead : sphere;
    this.add(shape.clone().scale(w, h, d), color, x, y, z, rx);
  }
  mesh(parent: T.Object3D) {
    // Reuse indexed vertices within each rigid component and across all wheels.
    this.geometry ??= mergeVertices(mergeGeometries(this.parts));
    const m = new T.Mesh(this.geometry, paint);
    parent.add(m);
    return m;
  }
}
function rollingWheel() {
  const b = new Body();
  for (const [diameter, width, c] of [
    [0.45, 0.19, rubber],
    [0.31, 0.198, metal],
    [0.26, 0.2, dark],
    [0.115, 0.222, trim],
  ] as const) {
    b.add(
      cylinder.clone().scale(diameter, width, diameter),
      c,
      0,
      0,
      0,
      0,
      0,
      Math.PI / 2,
    );
  }
  for (let i = 0; i < 3; i++)
    b.box(trim, 0, 0, 0, 0.208, 0.028, 0.264, 0.008, (i * Math.PI) / 3);
  return b;
}
export type Mood = "calm" | "happy" | "smug" | "panic" | "cry";
// Faces are swapped whole. Every state is shared geometry on the same material.
function expression(mood: Mood, color: string, number: number) {
  const b = new Body();
  const ink = "#101a2b";
  for (const side of [-1, 1]) {
    const x = 0.135 * side;
    // A thin outline keeps the eye whites readable on the pale face.
    const rim = mood === "panic" ? 1.28 : 1;
    if (mood !== "cry")
      b.oval(ink, x, 0.012, -0.338, 0.212 * rim, 0.242 * rim, 0.13);
    if (mood === "cry") {
      // Squeezed shut: two strokes meeting at the inner corner.
      for (const k of [-1, 1])
        b.box(
          ink,
          x,
          0.01 + 0.026 * k,
          -0.405,
          0.15,
          0.03,
          0.03,
          0.01,
          0,
          0,
          side * k * 0.42,
        );
    } else {
      const wide = mood === "panic" ? 1.28 : 1;
      b.oval("#ffffff", x, 0.012, -0.345, 0.19 * wide, 0.22 * wide, 0.13);
      const pupil = mood === "panic" ? 0.42 : 1;
      b.oval(ink, 0.118 * side, 0.004, -0.4, 0.095 * pupil, 0.13 * pupil, 0.06);
      if (mood !== "panic")
        b.oval("#ffffff", 0.1 * side, 0.04, -0.425, 0.034, 0.038, 0.024);
      // Each team keeps its own temper: angry, half-lidded or wide-eyed.
      if (mood === "smug" || (number === 2 && mood !== "panic"))
        b.box(color, x, 0.085, -0.39, 0.21, 0.1, 0.1, 0.03);
    }
    if (number === 1 || mood === "cry" || mood === "panic")
      b.box(
        ink,
        x,
        0.15,
        -0.36,
        0.19,
        0.045,
        0.07,
        0.015,
        0,
        0,
        side *
          (number === 1 && mood !== "cry" && mood !== "panic" ? 0.38 : -0.36),
      );
    b.oval("#ff9fae", 0.215 * side, -0.115, -0.33, 0.085, 0.05, 0.06);
  }
  const open = mood === "happy" || mood === "panic" || mood === "cry";
  if (open) {
    b.oval(
      ink,
      0,
      -0.165,
      -0.385,
      mood === "happy" ? 0.17 : 0.13,
      mood === "happy" ? 0.085 : 0.13,
      0.09,
    );
    b.oval(
      "#e8717e",
      0,
      mood === "happy" ? -0.187 : -0.205,
      -0.41,
      0.07,
      0.028,
      0.04,
    );
  } else
    b.box(
      ink,
      mood === "smug" ? 0.05 : 0,
      -0.165,
      -0.425,
      0.14,
      0.025,
      0.04,
      0.008,
      0,
      0,
      mood === "smug" ? -0.22 : 0,
    );
  if (mood === "panic") {
    b.oval("#8fdcff", 0.3, 0.17, -0.25, 0.085, 0.14, 0.06);
    b.oval("#8fdcff", -0.31, 0.1, -0.23, 0.065, 0.11, 0.05);
  }
  return b;
}
const wheels = rollingWheel();
const glove = new Body();
glove.oval(trim, 0, 0.008, 0, 0.18, 0.17, 0.195);
const up = new V(0, 1, 0);
function connect(m: T.Mesh, a: T.Vector3, b: T.Vector3) {
  const delta = b.clone().sub(a);
  m.position.lerpVectors(a, b, 0.5);
  m.scale.y = delta.length() + 0.055;
  m.quaternion.setFromUnitVectors(up, delta.normalize());
}
function limb(parent: T.Group, color: string, width: number) {
  const joint = new T.Mesh(
    new T.CapsuleGeometry(width, 0.72, 5, 12).scale(
      1,
      1 / (0.72 + 2 * width),
      1,
    ),
    new T.MeshStandardMaterial({ color, roughness: 0.65 }),
  );
  joint.castShadow = true;
  parent.add(joint);
  return joint;
}
// Two equal arm segments, with the elbow bent down and out from the grip axis.
export function solveElbow(shoulder: T.Vector3, grip: T.Vector3, side: number) {
  const axis = grip.clone().sub(shoulder);
  const half = axis.length() / 2;
  axis.normalize();
  const pole = new V(side * 0.45, -1, 0);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  return shoulder
    .clone()
    .lerp(grip, 0.5)
    .addScaledVector(pole, Math.sqrt(Math.max(0, 0.396 ** 2 - half ** 2)));
}
export class Luge extends T.Group {
  private chassis = new T.Group();
  private torso: T.Mesh;
  private head: T.Mesh;
  private bar: T.Mesh;
  private faces: Record<Mood, T.Mesh>;
  private tires: T.Mesh[] = [];
  private arms: { upper: T.Mesh; lower: T.Mesh; hand: T.Mesh; side: number }[] =
    [];
  constructor(color: string, number: number) {
    super();
    const footprint = new T.Mesh(
      new T.CircleGeometry(1, 16),
      new T.MeshBasicMaterial({
        color: 0x090e20,
        transparent: true,
        opacity: 0.51,
        depthWrite: false,
      }),
    );
    footprint.rotation.x = -Math.PI / 2;
    footprint.scale.set(0.84, 1.26, 1);
    footprint.position.set(-0.07, 0.048, 0.04);
    this.add(footprint);
    this.add(this.chassis);
    const frame = new Body();
    frame.box(rubber, 0, 0.235, 0, 1.08, 0.21, 2.05, 0.095);
    frame.box(color, 0, 0.365, 0, 1.12, 0.25, 2.12, 0.12);
    frame.box(dark, 0, 0.49, 0.26, 0.84, 0.16, 1.23, 0.07);
    frame.box(dark, 0, 0.66, 0.54, 0.79, 0.49, 0.15, 0.07, 0.18);
    frame.box(color, 0, 0.485, 0.817, 1.19, 0.28, 0.44, 0.105);
    frame.box(rubber, 0, 0.45, 1.029, 1.03, 0.18, 0.043);
    frame.box(metal, 0, 0.286, 1.048, 0.66, 0.055, 0.05);
    frame.box(dark, 0, 0.46, -0.915, 1.02, 0.22, 0.4, 0.09, 0.25);
    frame.box(color, 0, 0.56, -0.949, 0.91, 0.12, 0.41, 0.055, 0.25);
    frame.box(metal, 0, 0.68, -0.562, 0.079, 0.55, 0.079, 0.025, 0.32);
    const grips = new Body();
    grips.box(metal, 0, 0, 0, 0.8, 0.05, 0.057);
    grips.box(dark, 0, 0, 0, 0.24, 0.11, 0.12);
    const suit = new Body();
    suit.oval(dark, 0, 0.245, 0, 0.584, 0.654, 0.418);
    suit.box(color, 0, 0.43, 0, 0.674, 0.23, 0.393, 0.108);
    suit.box(trim, 0, 0.328, 0.203, 0.469, 0.036, 0.038);
    suit.oval(rubber, 0, 0.58, 0, 0.382, 0.17, 0.363);
    const helmet = new Body();
    helmet.oval(color, 0, 0, 0, 0.659, 0.62, 0.69);
    helmet.oval(dark, 0, -0.108, 0, 0.626, 0.434, 0.669);
    // An open mascot face in a pale team tint, framed by the dark helmet rim.
    const skin = ["#ffd8c2", "#d3ecff", "#fff0bd"][number - 1];
    helmet.oval(skin, 0, 0.004, -0.117, 0.6, 0.345, 0.56);
    helmet.oval(skin, 0, -0.15, -0.16, 0.5, 0.22, 0.53);
    helmet.oval(color, 0, -0.262, -0.1, 0.5, 0.13, 0.5);
    helmet.add(
      new T.SphereGeometry(
        0.5,
        40,
        4,
        0,
        2 * Math.PI,
        Math.PI / 2 - 0.119,
        0.238,
      )
        .toNonIndexed()
        .rotateZ(Math.PI / 2)
        .scale(0.669, 0.63, 0.701),
      trim,
      0,
      0,
      0,
    );
    helmet.box(dark, 0, -0.03, 0.339, 0.232, 0.09, 0.025, 0.011);
    for (let j = 0; j < number; j++)
      helmet.box(
        trim,
        (j - (number - 1) / 2) * 0.05,
        -0.03,
        0.356,
        0.023,
        0.055,
        0.008,
        0.003,
        0,
        0,
        -0.22,
      );
    // Cartoon eyes on the visor and one silhouette per team, baked into the
    // helmet so personality costs no extra draw call.
    for (const side of [-1, 1]) {
      if (number === 1)
        helmet.add(
          new T.ConeGeometry(0.075, 0.34, 7).toNonIndexed(),
          "#fff1cf",
          0.285 * side,
          0.36,
          0,
          -0.2,
          0,
          -0.5 * side,
        );
      if (number === 3)
        for (const [c, size, z] of [
          [color, 1, 0],
          ["#ff9fae", 0.62, -0.045],
        ] as const)
          helmet.add(
            new T.ConeGeometry(0.155 * size, 0.32 * size, 4)
              .toNonIndexed()
              .rotateY(Math.PI / 4)
              .scale(1, 1, 0.5),
            c,
            0.2 * side,
            0.36,
            z,
            0,
            0,
            -0.24 * side,
          );
    }
    if (number === 2)
      helmet.add(
        new T.ConeGeometry(0.25, 0.46, 4).toNonIndexed().scale(0.22, 1, 1),
        "#dff3ff",
        0,
        0.42,
        0.09,
        0.42,
      );
    for (const side of [-1, 1]) {
      frame.box(color, 0.52 * side, 0.45, -0.11, 0.166, 0.237, 1.67, 0.075);
      frame.box(trim, 0.602 * side, 0.448, -0.1, 0.012, 0.045, 1.22, 0.005);
      frame.box(dark, 0.63 * side, 0.497, 0.647, 0.277, 0.112, 0.623, 0.05);
      frame.box(
        "#ff2739",
        side * 0.336,
        0.464,
        1.056,
        0.273,
        0.079,
        0.024,
        0.012,
      );
      frame.box(
        "#ffcebb",
        side * 0.336,
        0.47,
        1.07,
        0.218,
        0.026,
        0.012,
        0.005,
      );
      frame.box(
        dark,
        0.21 * side,
        0.58,
        -0.177,
        0.272,
        0.25,
        0.71,
        0.108,
        0.295,
      );
      frame.box(
        dark,
        0.224 * side,
        0.589,
        -0.592,
        0.221,
        0.213,
        0.496,
        0.095,
        -0.47,
      );
      frame.box(rubber, 0.23 * side, 0.55, -0.79, 0.208, 0.256, 0.348, 0.08);
      grips.box(rubber, 0.34 * side, 0, 0, 0.216, 0.076, 0.086);
      grips.box(color, 0.345 * side, 0.073, 0, 0.122, 0.036, 0.104, 0.016);
      suit.box(
        trim,
        0.277 * side,
        0.45,
        0.148,
        0.077,
        0.16,
        0.048,
        0.019,
        0,
        0,
        -0.34 * side,
      );
      helmet.oval(metal, 0.323 * side, 0.008, -0.05, 0.04, 0.119, 0.12);
      helmet.box(rubber, 0.112 * side, 0.194, 0.235, 0.056, 0.03, 0.047, 0.012);
      for (const z of [-0.654, 0.657]) {
        const tire = wheels.mesh(this);
        tire.position.set(0.616 * side, 0.226, z);
        this.tires.push(tire);
      }
      this.arms.push({
        upper: limb(this.chassis, color, 0.1),
        lower: limb(this.chassis, dark, 0.081),
        hand: glove.mesh(this.chassis),
        side,
      });
    }
    frame.mesh(this.chassis);
    this.torso = suit.mesh(this.chassis);
    this.torso.position.set(0, 0.535, 0.225);
    this.head = helmet.mesh(this.torso);
    const faceOf = (mood: Mood) => {
      const m = expression(mood, color, number).mesh(this.head);
      m.visible = mood === "calm";
      return m;
    };
    this.faces = {
      calm: faceOf("calm"),
      happy: faceOf("happy"),
      smug: faceOf("smug"),
      panic: faceOf("panic"),
      cry: faceOf("cry"),
    };
    this.head.position.set(0, 0.856, -0.055);
    this.bar = grips.mesh(this.chassis);
    this.bar.position.set(0, 0.914, -0.475);
  }
  express(mood: Mood) {
    for (const key of Object.keys(this.faces) as Mood[])
      this.faces[key].visible = key === mood;
  }
  animate(
    distance: number,
    speed: number,
    curvature: number,
    steer: number,
    cockpit: boolean,
    motion?: Suspension,
    // Acting only: 1 throws both fists up, -1 slumps over the bar.
    mood = 0,
    glance = 0,
  ) {
    const turn = T.MathUtils.clamp(
      (curvature * speed * speed) / 16 + steer * 0.55,
      -1,
      1,
    );
    const { heave = 0, pitch = 0, slip = 0, roll = 0, lag = 0 } = motion ?? {};
    this.chassis.position.set(-0.105 * slip, heave, 0);
    this.chassis.rotation.set(pitch, -0.142 * slip, 0.102 * roll, "YXZ");
    const lean = -0.34 * turn - 0.14 * lag;
    this.torso.rotation.set(
      -0.1 - 0.011 * speed + pitch * 0.72,
      -0.08 * roll,
      lean,
      "ZXY",
    );
    const cheer = Math.max(0, mood),
      slump = Math.max(0, -mood);
    this.torso.rotation.x += 0.2 * cheer - 0.42 * slump;
    this.head.rotation.set(
      0.11 + 0.006 * speed - pitch * 1.45,
      -turn * 0.34 + 0.12 * lag,
      -lean * 0.36 - 0.11 * roll,
    );
    this.head.rotation.x += 0.16 * cheer + 0.2 * slump;
    this.head.rotation.y += glance;
    this.bar.rotation.set(
      -pitch * 0.6,
      -0.29 * turn + 0.09 * lag,
      -0.07 * slip,
    );
    this.bar.position.y = 0.914 + heave * 0.38;
    this.torso.visible = !cockpit;
    for (const tire of this.tires)
      tire.rotation.set(
        -(motion?.travel ?? distance) / 0.225,
        tire.position.z < 0 ? -0.175 * turn : 0,
        0,
        "YXZ",
      );
    for (const { upper, lower, hand, side } of this.arms) {
      const shoulder = new V(side * 0.299, 0.447, 0)
        .applyQuaternion(this.torso.quaternion)
        .add(this.torso.position);
      const grip = new V(side * 0.344, 0, 0)
        .applyQuaternion(this.bar.quaternion)
        .add(this.bar.position);
      if (cheer)
        grip.lerp(shoulder.clone().add(new V(side * 0.3, 0.68, -0.16)), cheer);
      const elbow = solveElbow(shoulder, grip, side);
      connect(upper, shoulder, elbow);
      connect(lower, elbow, grip);
      hand.position.copy(grip);
    }
  }
}
