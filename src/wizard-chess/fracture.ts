import * as T from 'three';
import type { Actor } from './motion';
const V = T.Vector3;
const ease = (x: number) => T.MathUtils.smoothstep(x, 0, 1);
const chips = new T.IcosahedronGeometry(1, 0);
const fragment = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  flatShading: true,
  roughness: 0.82,
});
const chipMaterials = [0x292338, 0xd2c1aa, 0xa17445].map(
  (color) => new T.MeshStandardMaterial({ color, flatShading: true }),
);
const sparks = [0xff961d, 0xb6ffff].map(
  (color) => new T.MeshBasicMaterial({ color }),
);
// Split the posed statue in world space. Each cell keeps the actual surface
// triangles of the armour and weapon, including their original colours.
function split(actor: Actor, origin: T.Vector3) {
  const cells = new Map<number, { positions: number[]; colors: number[] }>();
  const tri = [new V(), new V(), new V()],
    center = new V();
  actor.root.updateMatrixWorld(true);
  actor.root.traverse((child) => {
    if (
      !(child instanceof T.Mesh) ||
      child.material.transparent ||
      child.userData.fine
    )
      return;
    const geo = child.geometry as T.BufferGeometry,
      attr = geo.getAttribute('position'),
      idx = geo.index;
    const color = child.material.color as T.Color;
    for (let i = 0; i < (idx?.count ?? attr.count); i += 3) {
      center.set(0, 0, 0);
      for (let k = 0; k < 3; k++) {
        const v = tri[k]
          .fromBufferAttribute(attr, idx ? idx.getX(i + k) : i + k)
          .applyMatrix4(child.matrixWorld)
          .sub(origin);
        center.add(v);
      }
      center.multiplyScalar(1 / 3);
      const { x, y, z } = center;
      const key =
        Math.floor(x * 5.8 + y * 1.1 + Math.sin(z * 17) * 0.27) +
        32 * Math.floor(y * 5.6 - z * 1.75 + Math.sin(x * 13) * 0.25) +
        1024 * Math.floor(z * 5.6 + x * 1.2);
      let cell = cells.get(key);
      if (!cell) {
        cell = { positions: [], colors: [] };
        cells.set(key, cell);
      }
      for (const v of tri) {
        cell.positions.push(v.x, v.y, v.z);
        cell.colors.push(color.r, color.g, color.b);
      }
    }
  });
  return Array.from(cells.values(), ({ positions, colors }) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.computeBoundingBox();
    const pivot = g.boundingBox!.getCenter(new V());
    g.translate(-pivot.x, -pivot.y, -pivot.z);
    const mesh = new T.Mesh(g, fragment);
    mesh.position.copy(pivot);
    mesh.castShadow = true;
    return mesh;
  });
}
export function fracture(
  scene: T.Scene,
  actor: Actor,
  dir: T.Vector3,
  force: number,
  height: number,
  strike: import('./samples').Sample,
) {
  const group = new T.Group();
  const origin = actor.root.position.clone();
  group.position.copy(origin);
  group.visible = false;
  scene.add(group);
  const pieces = split(actor, origin);
  const center = new V(0, height, 0);
  const rand = Math.random;
  const debris = [
    ...pieces,
    ...Array.from({ length: 78 }, (_, i) => {
      const spark = i >= 46;
      const mesh = new T.Mesh(
        chips,
        spark
          ? sparks[+actor.white]
          : chipMaterials[i % 8 === 0 ? 2 : +actor.white],
      );
      const r = spark ? 0.009 : 0.018 + rand() * 0.073;
      mesh.scale.set(r, r * (spark ? 7 : 0.47 + rand()), r * 0.73);
      mesh.position.set(
        rand() * 0.34 - 0.17,
        spark ? height : rand() * 1.04,
        rand() * 0.34 - 0.17,
      );
      return mesh;
    }),
  ].map((mesh, i) => {
    group.add(mesh);
    const spark = i >= pieces.length + 46;
    const radial = mesh.position.clone().sub(center);
    const distance = radial.length();
    const velocity = radial
      .normalize()
      .multiplyScalar(0.43 + rand() * 0.85)
      .addScaledVector(dir, force * (0.72 + rand() * 0.86))
      .add(new V(rand() - 0.5, rand() * 1.58 + 0.37, rand() - 0.5));
    // Lift from below, compress from above, or carry the pieces along the weapon.
    switch (strike) {
      case 'wr':
        velocity.multiplyScalar(0.71);
        velocity.y += 1.8 * rand();
        break;
      case 'br':
      case 'bn':
      case 'wp':
        velocity.addScaledVector(dir, 1.3 * rand());
        velocity.y *= 0.72;
        break;
      case 'bb':
      case 'wk':
        velocity.y -= 2.5;
        break;
      case 'wb':
        velocity.y += 1.4;
        break;
      case 'wq':
      case 'bk':
        velocity.add(
          new V(-dir.z, 0, dir.x).multiplyScalar((rand() - 0.5) * 3.2),
        );
        break;
      case 'bq':
        velocity.addScaledVector(dir, mesh.position.y > 0.65 ? 1.1 : -0.83);
        break;
      case 'bp':
        velocity.addScaledVector(dir, -0.85);
        break;
      case 'wn':
        velocity.y -= 0.83;
        velocity.addScaledVector(dir, 0.75);
        break;
    }
    if (spark) velocity.multiplyScalar(2.33);
    return {
      mesh,
      velocity,
      spin: new V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(18),
      size: mesh.scale.clone(),
      radius: spark ? 0.01 : i < pieces.length ? 0.055 : mesh.scale.x * 0.74,
      delay: Math.min(0.075, distance * 0.09),
      end: spark ? 0.22 + rand() * 0.15 : 0.96 + rand() * 0.29,
    };
  });
  const dust = new T.Group();
  group.add(dust);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(1, '#fff0');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(canvas);
  const fog = new T.SpriteMaterial({
    map,
    transparent: true,
    depthWrite: false,
    color: actor.white ? 0xffeace : 0x978990,
  });
  const clouds = Array.from({ length: 18 }, () => {
    const sprite = new T.Sprite(fog);
    dust.add(sprite);
    return {
      sprite,
      drift: new V(
        rand() * 2 - 1,
        rand() * 0.8 - 0.42,
        rand() * 2 - 1,
      ).addScaledVector(dir, 0.48),
    };
  });
  let last = 0;
  return {
    update(time: number) {
      if (time < 0) return;
      group.visible = true;
      fog.opacity = 0.29 * (1 - ease(time / 0.84));
      for (const { sprite, drift } of clouds) {
        sprite.position
          .copy(center)
          .addScaledVector(drift, Math.sqrt(time) * 1.12);
        sprite.scale.setScalar(0.15 + Math.sqrt(time) * 0.92);
      }
      for (const { mesh, velocity, spin, radius, size, delay, end } of debris) {
        mesh.visible = time < end;
        if (!mesh.visible) continue;
        const p = mesh.position;
        for (
          let cursor = Math.max(last, delay);
          cursor < time;
          cursor += 1 / 90
        ) {
          const dt = Math.min(1 / 90, time - cursor);
          velocity.y -= 10.5 * dt;
          p.addScaledVector(velocity, dt);
          mesh.rotation.x += spin.x * dt;
          mesh.rotation.y += spin.y * dt;
          mesh.rotation.z += spin.z * dt;
          if (
            p.y < radius &&
            Math.abs(p.x + origin.x) < 4.3 &&
            Math.abs(p.z + origin.z) < 4.3
          ) {
            p.y = radius;
            velocity.y = Math.abs(velocity.y) * 0.32;
            velocity.x *= 0.7;
            velocity.z *= 0.7;
            spin.multiplyScalar(0.63);
          }
        }
        mesh.scale
          .copy(size)
          .multiplyScalar(1 - ease((time - end + 0.21) / 0.21));
      }
      last = time;
    },
    dispose() {
      scene.remove(group);
      pieces.forEach((p) => p.geometry.dispose());
      map.dispose();
      fog.dispose();
    },
  };
}
