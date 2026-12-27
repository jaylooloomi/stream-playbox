import { Matrix4, Vector3 } from "three";

// Depth along the direction of approach, in a small grid around each grip.
// Unlike a centre-point constraint this also sees the sides of bent fingers.
const size = 112;
const field = new Float32Array(size * size);
const basis = new Matrix4(),
  local = new Matrix4();
const axis = new Vector3();
function project(mesh, write) {
  local.multiplyMatrices(basis, mesh.matrixWorld);
  const m = local.elements,
    a = mesh.geometry.attributes.position.array;
  let push = -1;
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i],
      y = a[i + 1],
      z = a[i + 2];
    const u = Math.floor(24 * (m[0] * x + m[4] * y + m[8] * z + m[12]) + 56);
    const v = Math.floor(24 * (m[1] * x + m[5] * y + m[9] * z + m[13]) + 56);
    if (u < 1 || u >= size - 1 || v < 1 || v >= size - 1) continue;
    const depth = m[2] * x + m[6] * y + m[10] * z + m[14];
    const k = v * size + u;
    if (write) field[k] = Math.max(field[k], depth);
    else {
      const surface = Math.max(
        field[k],
        field[k - 1],
        field[k + 1],
        field[k - size],
        field[k + size],
        field[k - size - 1],
        field[k - size + 1],
        field[k + size - 1],
        field[k + size + 1],
      );
      push = Math.max(push, surface - depth);
    }
  }
  return push;
}

export function support(hand, sheet, sign, tilt, grip, weight) {
  if (weight <= 0) return;
  const c = Math.cos(tilt),
    s = Math.sin(tilt);
  axis.set(sign * s, c, 0);
  sheet.updateWorldMatrix(true, true);
  hand.updateWorldMatrix(true, true);
  const e = sheet.matrixWorld.elements;
  basis.set(
    c,
    -sign * s,
    0,
    sign * s * e[13] - c * e[12],
    0,
    0,
    1,
    -e[14],
    sign * s,
    c,
    0,
    0,
    0,
    0,
    0,
    1,
  );
  field.fill(-100);
  project(sheet, true);
  if (sheet.userData.lip.visible) project(sheet.userData.lip, true);
  const offset = clearance(hand);
  if (offset > -0.35)
    hand.position.addScaledVector(
      axis,
      weight * Math.max(-0.12 * grip, offset + 0.009),
    );
}

function clearance(hand) {
  let offset = -1;
  for (let i = 2; i < hand.children.length; i++)
    offset = Math.max(offset, project(hand.children[i], false));
  return offset;
}

// Sweep over the actual plated neighbours. A side grip may slide underneath
// the next crescent unless the outer fingers rise before the wrist leaves.
export function clearPlateEdges(hand, items, weight) {
  if (weight <= 0) return;
  const { x, z } = hand.position;
  basis.set(1, 0, 0, -x, 0, 0, 1, -z, 0, 1, 0, 0, 0, 0, 0, 1);
  let found = false;
  for (const item of items) {
    if (!item.visible) continue;
    item.updateWorldMatrix(true, true);
    const m = item.matrixWorld.elements;
    if (Math.abs(x - m[12]) > 3.1 || Math.abs(z - m[14]) > 3.0) continue;
    if (!found) field.fill(-100);
    found = true;
    project(item, true);
    if (item.userData.lip.visible) project(item.userData.lip, true);
  }
  if (!found) return;
  hand.updateWorldMatrix(true, true);
  hand.position.y += weight * Math.max(0, clearance(hand) + 0.015);
}
