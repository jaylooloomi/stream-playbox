import { describe, it, expect } from "vitest";
import {
  createPattern,
  shape,
  deform,
  liftSheet,
  depositPose,
  seamPose,
  pouchContact,
  N,
  M,
} from "./dough.js";
import { filling, wrapperGeometry } from "./food.js";
import { Group, Vector3 } from "three";

it("settles the filling on the sheet without changing its volume or final fold", () => {
  for (const seed of [0, Math.PI / 2, 1.5 * Math.PI]) {
    for (let i = 200; i <= 380; i++) {
      const pose = depositPose(i / 1000, seed);
      expect(pose.width * pose.height * pose.depth).toBeCloseTo(1, 8);
      expect(0.165 - pose.drop - 0.64 * pose.width * Math.abs(Math.sin(pose.tilt)))
        .toBeGreaterThanOrEqual(0.0299);
    }
    expect(depositPose(0.215, seed).drop).toBe(0);
    expect(depositPose(0.255, seed).height).toBeLessThan(0.85);
    expect(depositPose(0.255, seed).drop).toBeCloseTo(0.135);
    const end = depositPose(0.38, seed);
    expect(end.drop).toBeCloseTo(0.095);
    expect(end.width).toBe(1);
    expect(Math.abs(end.drag) + Math.abs(end.tilt)).toBe(0);
  }
});

it("keeps stacked wrappers touching, within the dish and inside the flour map", () => {
  const geometry = wrapperGeometry();
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  expect(max.y - min.y).toBeCloseTo(0.052, 6);
  const { position, uv } = geometry.attributes;
  let outer = 0;
  for (let i = 0; i < position.count; i++) {
    outer = Math.max(outer, Math.hypot(position.getX(i), position.getZ(i)));
  }
  expect(outer + Math.hypot(0.08, 0.08)).toBeLessThan(1.88 - 0.06);
  expect(uv.array.every(v => v >= 0 && v <= 1)).toBe(true);
  geometry.dispose();
});

it("keeps the low detail prep stack covered with a continuous top and rim", () => {
  const geometry = wrapperGeometry(true);
  const { position } = geometry.attributes;
  const indices = geometry.index.array;
  expect(indices.length / 3).toBe(280);
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  let area = 0;
  for (let i = 0; i < indices.length; i += 3) {
    a.fromBufferAttribute(position, indices[i]);
    b.fromBufferAttribute(position, indices[i + 1]);
    c.fromBufferAttribute(position, indices[i + 2]);
    const normal = b.sub(a).cross(c.sub(a));
    expect(normal.length()).toBeGreaterThan(0);
    area += Math.max(0, normal.y) / 2;
  }
  expect(area).toBeGreaterThan(Math.PI * 1.47 ** 2);
  expect(area).toBeLessThan(Math.PI * 1.51 ** 2);
  geometry.dispose();
});

it("lifts the gripped rim, preserves the seam and lays the sheet flat again", () => {
  const pattern = createPattern();
  shape(pattern, { seed: 2, count: 12, round: false });
  const flat = pattern.flat.slice();
  const vertices = new Float32Array(flat.length);
  const rim = M * (N + 1) * 3;
  liftSheet(pattern.flat, vertices, 1);
  const raised = vertices.slice();
  expect(vertices[rim + 1]).toBeCloseTo(0.81);
  expect(vertices[rim + 1 + (3 * N) / 2]).toBeCloseTo(0.03);
  for (const bend of [0.75, 0.5, 0.25, 0]) {
    liftSheet(pattern.flat, vertices, bend);
    for (let k = 0; k < 3; k++)
      expect(vertices[rim + k]).toBeCloseTo(vertices[rim + 3 * N + k], 6);
  }
  expect(vertices.every((v, i) => v === flat[i])).toBe(true);
  liftSheet(pattern.flat, vertices, 1);
  expect(vertices.every((v, i) => v === raised[i])).toBe(true);
  expect(pattern.flat.every((v, i) => v === flat[i])).toBe(true);
});

describe("dough during folding", () => {
  for (const round of [true, false]) {
    it(
      "keeps a continuous circumference and a grounded base for " +
        (round ? "pouches" : "crescents"),
      () => {
        const pattern = createPattern();
        const frame = new Float32Array(pattern.flat.length);
        const at = (i, j) => 3 * (j * (N + 1) + i);
        for (const count of [7, 13]) {
          shape(pattern, {
            round,
            count,
            seed: 2.3,
            fullness: count === 7 ? 0.756 : 1.06,
            height: count === 7 ? 0.808 : 1.04,
          });
          for (const f of [0, 0.18, 0.5, 0.76, 1]) {
            deform(pattern, frame, f);
            expect(frame.every(Number.isFinite)).toBe(true);
            for (let j = 0; j <= M; j++)
              for (let axis = 0; axis < 3; axis++) {
                expect(frame[at(0, j) + axis]).toBeCloseTo(
                  frame[at(N, j) + axis],
                  5,
                );
              }
            const heights = frame.filter((_, i) => i % 3 === 1);
            expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
            if (f === 1) {
              expect(Math.min(...heights)).toBeLessThan(0.005);
              if (!round)
                for (let i = 0; i <= N / 2; i++)
                  for (let axis = 0; axis < 3; axis++)
                    expect(frame[at(i, M) + axis]).toBeCloseTo(
                      frame[at(N - i, M) + axis],
                      5,
                    );
            }
          }
        }
      },
    );
  }
});
it("reuses the same four instance buffers through repeated recipe changes", () => {
  const batch = filling(new Group(), 305, 0.64);
  const buffers = batch.children.map((m) => m.instanceMatrix);
  for (let i = 0; i < 60; i++) {
    batch.userData.prepare(i % 6);
    const [base, cuts, shrimp, body] = batch.children;
    expect(body.count).toBe(1);
    expect(shrimp.count).toBe(i % 6 === 1 ? 1 : 0);
    expect(base.count + cuts.count).toBe(305);
    expect(shrimp.visible).toBe(i % 6 === 1);
    batch.children.forEach((m, j) => {
      expect(m.instanceMatrix).toBe(buffers[j]);
      expect(m.count).toBeLessThanOrEqual(buffers[j].count);
    });
  }
});

it("keeps the same ingredient size from the mixing bowl to the spoon", () => {
  const bowl = filling(new Group(), 1650, 1.62);
  const spoon = filling(new Group(), 305, 0.64);
  for (let flavor = 0; flavor < 6; flavor++) {
    for (const batch of [bowl, spoon]) {
      batch.userData.setDetail(flavor % 2);
      batch.userData.prepare(flavor, 71);
    }
    expect(bowl.children[2].count).toBe(flavor === 1 ? 3 : 0);
    // The first cut uses the same random sample for either batch size.
    for (const index of flavor === 1 ? [1, 2] : [1]) {
      const scale = group => Math.hypot(...group.children[index].instanceMatrix.array.slice(0, 3));
      expect(scale(bowl)).toBeCloseTo(scale(spoon), 6);
    }
  }
});

it("restores the kernel geometry after switching detail and recipes", () => {
  const batch = filling(new Group(), 305, 0.64);
  const cuts = batch.children[1];
  batch.userData.prepare(2);
  const kernel = cuts.geometry;
  batch.userData.setDetail(1);
  const simple = cuts.geometry;
  expect(simple.index.count).toBe(36);
  batch.userData.prepare(0);
  batch.userData.prepare(2);
  expect(cuts.geometry).toBe(simple);
  batch.userData.setDetail(0);
  expect(cuts.geometry).toBe(kernel);
  batch.userData.prepare(3);
  expect(cuts.geometry).not.toBe(kernel);
});

it("seals the crescent centre before the ends, even while scrubbing", () => {
  const pattern = createPattern();
  shape(pattern, { round: false, count: 12, seed: 2.5 });
  const out = new Float32Array(pattern.flat.length);
  const edge = (i) => out[3 * (M * (N + 1) + i) + 2];
  const gap = (i) => Math.abs(edge(i) - edge(N - i));
  let last = 0;
  for (let k = 0; k <= 100; k++) {
    const f = k / 100;
    const { u } = seamPose(f);
    expect(u).toBeGreaterThanOrEqual(last);
    last = u;
    if (f >= 0.52) {
      deform(pattern, out, f);
      expect(gap(N / 4)).toBeLessThan(0.001);
      const i = Math.round((Math.acos(u) * N) / (2 * Math.PI));
      expect(gap(i)).toBeLessThan(0.11);
      expect(gap(N / 2 - i)).toBeLessThan(0.11);
    }
  }
  deform(pattern, out, 0.54);
  expect(gap(N / 8)).toBeGreaterThan(0.7);
  expect(gap(N / 4)).toBeLessThan(0.001);
});

it("gathers the pouch into a closed neck with stable pad targets in both directions", () => {
  const pattern = createPattern();
  const vertices = pattern.flat.slice();
  const left = new Vector3(),
    right = new Vector3(),
    last = new Vector3();
  for (const count of [7, 9, 13, 14]) {
    for (const [height, fullness] of [
      [0.808, 0.756],
      [1.04, 1.06],
    ]) {
      shape(pattern, {
        round: true,
        seed: count * 0.4,
        count,
        height,
        fullness,
      });
      const samples = [];
      for (let j = 0; j <= 80; j++) {
        const f = j / 80;
        deform(pattern, vertices, f);
        pouchContact(vertices, -1, f, left);
        pouchContact(vertices, 1, f, right);
        expect(left.x).toBeLessThan(-0.2);
        expect(right.x).toBeGreaterThan(0.2);
        if (j > 0) expect(last.distanceTo(right)).toBeLessThan(0.065);
        samples.push(right.clone());
        last.copy(right);
      }
      const end = 3 * M * (N + 1);
      const rim = end - 6 * (N + 1);
      const inner = end - 3 * (N + 1);
      for (let i = 0; i < 3 * N; i += 3) {
        expect(vertices[rim + i + 1]).toBeGreaterThan(vertices[end + 1]);
        const outerRadius = Math.hypot(vertices[rim + i], vertices[rim + i + 2]);
        const innerRadius = Math.hypot(vertices[inner + i], vertices[inner + i + 2]);
        expect(innerRadius).toBeLessThan(outerRadius);
      }
      for (let i = end; i < vertices.length; i += 3) {
        expect(Math.hypot(vertices[i], vertices[i + 2])).toBeLessThan(1e-6);
        expect(vertices[i + 1]).toBeCloseTo(vertices[end + 1], 5);
      }
      for (let j = 80; j >= 0; j -= 5) {
        deform(pattern, vertices, j / 80);
        expect(
          pouchContact(vertices, 1, j / 80, right).distanceTo(samples[j]),
        ).toBeLessThan(1e-6);
      }
    }
  }
});
