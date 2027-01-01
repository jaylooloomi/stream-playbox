import * as THREE from 'three';

/**
 * 四種零食的原創模型，全部用程式捏出來（不含任何外部素材）。
 * 每個模型最低點都在 y = 0，直接放在桌面上。
 */
const mat = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

/** 固定的偽亂數，讓每次長得一樣。 */
const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function add(group: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[]) {
  const mesh = new THREE.Mesh(geometry, material);
  group.add(mesh);
  return mesh;
}

/** 裹糖霜的水果軟糖 */
function gumdrop(color: number): THREE.Group {
  const group = new THREE.Group();
  const profile = [[0, 0], [0.25, 0], [0.29, 0.05], [0.275, 0.18], [0.22, 0.31], [0.12, 0.4], [0, 0.43]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  add(group, new THREE.LatheGeometry(profile, 28), mat(color, { roughness: 0.28, emissive: color, emissiveIntensity: 0.18 }));
  const sugar = new THREE.OctahedronGeometry(0.014, 0);
  const crystal = mat(0xffffff, { roughness: 0.15, emissive: 0xffffff, emissiveIntensity: 0.25 });
  for (let i = 0; i < 70; i++) {
    const segment = 2 + Math.floor(noise(i) * 4);
    const t = noise(i + 100);
    const r = THREE.MathUtils.lerp(profile[segment].x, profile[segment + 1].x, t);
    const y = THREE.MathUtils.lerp(profile[segment].y, profile[segment + 1].y, t);
    const angle = noise(i + 200) * Math.PI * 2;
    const grain = add(group, sugar, crystal);
    grain.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    grain.rotation.set(angle, t * 6, 0);
  }
  return group;
}

/** 邊緣不規則的巧克力豆餅乾 */
function cookie(): THREE.Group {
  const group = new THREE.Group();
  const dough = new THREE.CylinderGeometry(0.31, 0.33, 0.11, 40, 1);
  const p = dough.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + 0.05 * Math.sin(5 * a) + 0.035 * Math.sin(9 * a + 1);
    const r = Math.hypot(p.getX(i), p.getZ(i));
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
    // 中間微微鼓起
    if (p.getY(i) > 0 && r < 0.01) p.setY(i, p.getY(i) + 0.045);
  }
  dough.computeVertexNormals();
  add(group, dough, [mat(0xc98a44, { roughness: 0.8 }), mat(0xe0aa62, { roughness: 0.8 }), mat(0xb87a3a)]);
  const chip = new THREE.DodecahedronGeometry(0.045, 0);
  const chocolate = mat(0x4a2815, { roughness: 0.35 });
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const r = 0.04 + 0.22 * Math.sqrt((i + 0.5) / 9);
    const piece = add(group, chip, chocolate);
    piece.position.set(Math.cos(angle) * r, 0.085 - r * 0.08, Math.sin(angle) * r);
    piece.scale.set(1, 0.6, 1);
    piece.rotation.set(noise(i), noise(i + 9) * 3, noise(i + 18));
  }
  return group;
}

/** 幾片捲曲的洋芋片 */
function chips(): THREE.Group {
  const group = new THREE.Group();
  const face = mat(0xf5c955, { roughness: 0.55 });
  const rim = mat(0xc9852c, { roughness: 0.6 });
  for (let n = 0; n < 3; n++) {
    const slice = new THREE.CylinderGeometry(0.3, 0.3, 0.018, 36, 1);
    const p = slice.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i) * 0.76;
      p.setZ(i, z);
      p.setY(i, p.getY(i) + 1.5 * x * x - 1.1 * z * z);
    }
    slice.computeVertexNormals();
    const piece = add(group, slice, [rim, face, face]);
    piece.position.set((noise(n) - 0.5) * 0.1, n * 0.07, (noise(n + 5) - 0.5) * 0.1);
    piece.rotation.set((noise(n + 2) - 0.5) * 0.25, n * 1.9, (noise(n + 3) - 0.5) * 0.25);
  }
  return group;
}

/** 一疊撒鹽的海苔 */
function seaweed(): THREE.Group {
  const group = new THREE.Group();
  const leaf = mat(0x2f4d24, { roughness: 0.35, metalness: 0.15 });
  for (let n = 0; n < 5; n++) {
    const sheet = new THREE.BoxGeometry(0.5, 0.012, 0.34, 20, 1, 10);
    const p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setY(i, p.getY(i) + 0.012 * Math.sin(p.getX(i) * 26 + n) + 0.008 * Math.sin(p.getZ(i) * 31 + n * 2));
    sheet.computeVertexNormals();
    const piece = add(group, sheet, leaf);
    piece.position.y = n * 0.026;
    piece.rotation.y = (noise(n + 40) - 0.5) * 0.3;
  }
  const salt = new THREE.OctahedronGeometry(0.008, 0);
  const grain = mat(0xf4f1e4, { emissive: 0xf4f1e4, emissiveIntensity: 0.2 });
  for (let i = 0; i < 22; i++) {
    const speck = add(group, salt, grain);
    speck.position.set((noise(i + 60) - 0.5) * 0.4, 0.125, (noise(i + 90) - 0.5) * 0.26);
  }
  return group;
}

export function buildSnack(id: string, color = 0xf4c430): THREE.Group {
  const model = id === 'cookie' ? cookie() : id === 'chips' ? chips() : id === 'seaweed' ? seaweed() : gumdrop(color);
  const bottom = new THREE.Box3().setFromObject(model, true).min.y;
  for (const part of model.children) part.position.y -= bottom;
  model.name = 'SnackModel';
  return model;
}
