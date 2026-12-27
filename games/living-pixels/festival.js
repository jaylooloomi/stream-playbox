import { t } from "./locale.js";
import * as T from "three";

export const encore = {
  id: "encore",
  name: t("星港共演", "Harbor Encore", "星港の共演", "별빛 항구 합주"),
  duration: 7,
};
export const blooms = [
  { name: t("螢柳", "Willow", "柳", "버들"), color: 0x35ba8e, spark: 0x68ffc4, event: t("流螢之舞", "Fireflies", "蛍の舞", "반딧불 춤") },
  { name: t("鷺松", "Pine", "松", "소나무"), color: 0x739bd5, spark: 0x94cfff, event: t("白鷺歸巢", "Egrets", "白鷺の帰巣", "백로의 귀환") },
  { name: t("燈楓", "Maple", "楓", "단풍"), color: 0xed6040, spark: 0xffb532, event: t("天燈祭", "Lanterns", "天灯祭", "풍등 축제") },
];

export function createFestival(scene) {
  const batch = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    256,
  );
  batch.frustumCulled = false;
  scene.add(batch);
  const shape = new T.Object3D(),
    tint = new T.Color();
  let count = 0;
  function piece(x, y, z, w, h, d, color, angle = 0) {
    shape.position.set(x, y, z);
    shape.scale.set(w, h, d);
    shape.rotation.z = angle;
    shape.updateMatrix();
    batch.setMatrixAt(count, shape.matrix);
    batch.setColorAt(count++, tint.set(color));
  }
  function flight(kind, center, t, spread, n) {
    for (let i = 0; i < n; i++) {
      const phase = i * 2.4,
        a = phase + t * 0.7;
      const radius = spread * (0.4 + (0.6 * (i % 7)) / 7);
      const x = center.x + radius * Math.cos(a),
        z = center.z + radius * Math.sin(a);
      const y = 2.3 + 0.8 * Math.sin(t * 2 + phase);
      if (kind === 0) {
        const size = 0.12 + 0.08 * Math.cos(t * 5 + i);
        piece(x, y, z, size, size, size, 0xfaff75);
      } else if (kind === 1) {
        const flap = 0.85 * Math.sin(9 * t + i);
        for (const side of [-1, 1])
          piece(
            x + side * 0.25 * Math.cos(flap),
            y + 1 + 0.25 * Math.sin(flap),
            z,
            0.54,
            0.11,
            0.27,
            0xe7ffff,
            side * flap,
          );
        piece(x, y + 1, z, 0.16, 0.16, 0.55, 0xfff6d9);
      } else {
        const rise = (t * 0.85 + i * 1.76) % 6;
        piece(x, rise + 0.85, z, 0.44, 0.6, 0.44, 0xff652d);
        piece(x, rise + 0.65, z, 0.46, 0.17, 0.46, 0xffed96);
      }
    }
  }
  function finale(kind, center, t, reduced, n = (reduced ? [30, 5, 9] : [120, 13, 38])[kind]) {
    for (let i = 0; i < n; i++) {
      const phase = i * 2.39996;
      if (kind === 0) {
        // Two interlaced streams, with a small trailing spark behind each glow.
        const u = i / n;
        const a = t * 1.45 + u * 6.8 + (i % 2) * Math.PI;
        const radius = (1.6 + u * 5.6) * (0.45 + 0.55 * Math.min(1, t));
        const y = 0.65 + u * 3.6 + 0.38 * Math.sin(phase + t * 2);
        const size = 0.21 + 0.07 * Math.sin(phase + 3 * t);
        for (let j = 0; j < 2; j++) {
          const angle = a - j * 0.09,
            s = size * (1 - 0.4 * j);
          piece(
            center.x + radius * Math.cos(angle),
            y - j * 0.1,
            center.z + radius * Math.sin(angle),
            s,
            s,
            s,
            j ? 0x25efa3 : i % 3 ? 0xcaff61 : 0x63ffbb,
          );
        }
      } else if (kind === 1) {
        // Offset wing tips bend behind the leading edge on the downstroke.
        const rank = Math.ceil(i / 2),
          side = i % 2 ? 1 : -1;
        const x = center.x + rank * side * 2.3 + Math.sin(t + phase) * 0.32;
        const z = center.z - 6 + t * 4.4 - rank * 1.37;
        const y = 3.1 + t * 0.44 + Math.sin(phase + t * 2) * 0.22;
        const flap = 0.92 * Math.sin(t * 6.8 - rank * 0.56 + side * 0.28);
        for (const wing of [-1, 1]) {
          const elbow = wing * 0.52 * Math.cos(flap);
          const lift = 0.52 * Math.sin(flap);
          const tip = flap - 0.48;
          piece(
            x + elbow / 2,
            y + lift / 2,
            z,
            0.6,
            0.18,
            0.32,
            0xffffff,
            wing * flap,
          );
          piece(
            x + elbow + wing * 0.28 * Math.cos(tip),
            y + lift + 0.28 * Math.sin(tip),
            z,
            0.62,
            0.15,
            0.25,
            0xb3eaff,
            wing * tip,
          );
        }
        piece(x, y, z, 0.34, 0.27, 0.68, 0xfffbea);
        piece(x, y + 0.09, z + 0.4, 0.21, 0.23, 0.38, 0xffffff);
        piece(x, y + 0.05, z + 0.7, 0.14, 0.12, 0.36, 0xffb947);
      } else {
        // Each lantern launches once, with a paper shell, rim and candle.
        const age = t - (i % 7) * 0.32;
        if (age <= 0) continue;
        const radius = 2.1 + (i % 5) * 1.38;
        const x = center.x + radius * Math.cos(phase) + age * 0.36;
        const z =
          center.z + radius * Math.sin(phase) + Math.sin(age + phase) * 0.4;
        const y = 0.6 + age * (1.25 + (i % 4) * 0.22);
        const s = Math.min(1, age * 3);
        piece(
          x,
          y,
          z,
          0.64 * s,
          0.77 * s,
          0.64 * s,
          i % 2 ? 0xff4334 : 0xff8422,
        );
        piece(x, y + 0.38 * s, z, 0.56 * s, 0.13 * s, 0.56 * s, 0xffcf62);
        piece(x, y - 0.3 * s, z, 0.68 * s, 0.22 * s, 0.68 * s, 0xfffaac);
        piece(x, y - 0.57 * s, z, 0.14 * s, 0.31 * s, 0.14 * s, 0xffb42b);
      }
    }
  }
  return (trees, clock, win, hero, kind, reduced = false) => {
    count = 0;
    if (win && kind === encore.id && clock - win < encore.duration) {
      // 48 pairs of sparks, 9 birds and 24 lanterns fit in 255 instances.
      const age = reduced ? 3.8 : clock - win;
      finale(0, hero, age, reduced, reduced ? 16 : 48);
      if (age >= 1.6) finale(1, hero, age - 1.6, reduced, reduced ? 3 : 9);
      if (age >= 2.7) finale(2, hero, age - 2.7, reduced, reduced ? 7 : 24);
    } else if (win && clock - win < 5)
      finale(kind, hero, reduced ? 2.5 : clock - win, reduced);
    for (const tree of trees) {
      const age = clock - tree.userData.born;
      tree.scale.setScalar(Math.min(1, age * 2));
      if (win) continue;
      flight(
        tree.userData.kind,
        tree.position,
        reduced ? 1 : age,
        2.4,
        [10, 2, 3][tree.userData.kind],
      );
    }
    batch.count = count;
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  };
}
