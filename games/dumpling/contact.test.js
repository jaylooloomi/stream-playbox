import { expect, it } from "vitest";
import { Mesh, PlaneGeometry, Scene, Vector3 } from "three";
import { createHand } from "./hand.js";
import { support, clearPlateEdges } from "./contact.js";
import { createPattern, deform, N, M, shape, seamPose } from "./dough.js";

it.each([-1, 1])("supports all finger surfaces on a sheet, hand %i", (sign) => {
  const scene = new Scene();
  const hand = createHand(scene, sign);
  const sheet = new Mesh(
    new PlaneGeometry(4, 4, 120, 120).rotateX(-Math.PI / 2),
  );
  sheet.userData.lip = { visible: false };
  sheet.position.set(1.2, 0.65, -0.7);
  scene.add(sheet);
  for (const curl of [0.1, 0.5, 0.95]) {
    hand.userData.pose(curl, 0.7);
    hand.position.copy(sheet.position);
    hand.rotation.set(0.2, -0.7 * sign, sign * 0.1);
    support(hand, sheet, sign, 0, 1, 1);
    hand.updateMatrixWorld(true);
    const tip = new Vector3();
    let low = Infinity;
    for (const mesh of hand.children.slice(2)) {
      const attr = mesh.geometry.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        low = Math.min(
          low,
          tip.fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld).y,
        );
      }
    }
    expect(low - sheet.position.y).toBeGreaterThanOrEqual(0);
    expect(low - sheet.position.y).toBeLessThan(0.012);
  }
});

it("dips the pressed rim, raises it, and retains an imprint after release", () => {
  const pattern = createPattern();
  shape(pattern, { count: 10, seed: 1.9 });
  const out = new Float32Array(pattern.flat.length);
  const displacement = (f) => {
    const u = seamPose(f).u;
    const i =
      3 * (M * (N + 1) + Math.round((Math.acos(u) * N) / (2 * Math.PI))) + 1;
    deform(pattern, out, f);
    return out[i] - pattern.closed[i];
  };
  expect(displacement(0.47)).toBeLessThan(-0.03);
  expect(displacement(0.55)).toBeGreaterThan(0);
  expect(displacement(1)).toBeLessThan(-0.01);
});

it("raises the outer fingers over a neighbour only when its slot is occupied", () => {
  const scene = new Scene();
  const hand = createHand(scene, -1);
  hand.userData.pose(0.85, 0.6);
  const other = new Mesh(new PlaneGeometry(1, 1, 40, 40).rotateX(-Math.PI / 2));
  other.position.set(-0.55, 0.25, -0.38);
  other.userData.lip = { visible: false };
  other.visible = false;
  scene.add(other);
  clearPlateEdges(hand, [other], 1);
  expect(hand.position.y).toBe(0);
  other.visible = true;
  clearPlateEdges(hand, [other], 1);
  expect(hand.position.y).toBeGreaterThan(0.25);
  const y = hand.position.y;
  clearPlateEdges(hand, [other], 1);
  expect(hand.position.y).toBeCloseTo(y);
});
