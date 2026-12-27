import { expect, test } from "vitest";
import * as T from "three";
import { vertexNormals } from "./normals.js";

function sheet(phase) {
  const g = new T.PlaneGeometry(1, 1, 48, 20);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setZ(i, 0.2 * Math.sin(9 * p.getX(i) + phase) * Math.cos(7 * p.getY(i)));
  return g;
}

test("matches Three's indexed normals bit for bit", () => {
  for (const phase of [0, 1.3, 4]) {
    const ours = sheet(phase), theirs = sheet(phase);
    vertexNormals(ours);
    theirs.computeVertexNormals();
    expect(ours.attributes.normal.array).toEqual(theirs.attributes.normal.array);
  }
});

test("creates the attribute once, then refreshes the same buffer", () => {
  const g = sheet(0);
  g.deleteAttribute("normal");
  vertexNormals(g);
  const { normal } = g.attributes, { version } = normal;
  g.attributes.position.setZ(200, 1);
  vertexNormals(g);
  expect(g.attributes.normal).toBe(normal);
  expect(normal.version).toBeGreaterThan(version);
  const expected = g.clone();
  expected.computeVertexNormals();
  expect(normal.array).toEqual(expected.attributes.normal.array);
});

test("a collapsed triangle yields zero rather than NaN", () => {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(9), 3));
  g.setIndex([0, 1, 2]);
  vertexNormals(g);
  expect([...g.attributes.normal.array]).toEqual(Array(9).fill(0));
});
