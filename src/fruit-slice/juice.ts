import * as THREE from 'three';

const DROPS = 300;
const STAINS = 46;

const UP = new THREE.Vector3(0, 1, 0);

/** 一灘果汁：主灘加衛星小滴，並由厚度算出亮邊與暗邊，才像有表面張力的液體 */
function puddle(kind: number): { map: THREE.CanvasTexture; shine: THREE.CanvasTexture } {
  const N = 128;
  const blobs = [{ x: 60, y: 64, r: 34, p: kind * 1.7 }];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + kind * 2.1;
    const far = 44 + ((i * 7 + kind * 5) % 11);
    blobs.push({ x: 62 + Math.cos(a) * far, y: 64 + Math.sin(a) * far, r: 2.5 + ((i * 5 + kind * 3) % 6), p: i });
  }
  const height = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let h = 0;
      for (const b of blobs) {
        const a = Math.atan2(y - b.y, x - b.x);
        const r = b.r * (1 + 0.13 * Math.sin(a * 2 + b.p) + 0.09 * Math.sin(a * 3 + b.p * 2) + 0.03 * Math.sin(a * 5));
        h = Math.max(h, Math.min(1, Math.max(0, (r - Math.hypot(x - b.x, y - b.y)) / 18)));
      }
      height[y * N + x] = h * (2 - h);
    }
  const texture = (pixel: (x: number, y: number) => [number, number, number, number]) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = N;
    const g = canvas.getContext('2d')!;
    const image = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) image.data.set(pixel(i % N, Math.floor(i / N)), i * 4);
    g.putImageData(image, 0, 0);
    return new THREE.CanvasTexture(canvas);
  };
  const at = (x: number, y: number) => height[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))];
  // 斜面朝光的一側亮、背光的一側暗，薄薄一層也看得出是立體的水
  const slope = (x: number, y: number) => at(x + 1, y) - at(x - 1, y) + (at(x, y + 1) - at(x, y - 1));
  return {
    map: texture((x, y) => {
      const h = at(x, y);
      const rim = h > 0 ? 1 - h : 0;
      const shade = 255 * (1 - 0.3 * rim);
      return [shade, shade, shade, Math.min(1, h * 5) * (0.62 + 0.38 * rim) * 255];
    }),
    shine: texture((x, y) => {
      const v = Math.min(1, Math.max(0, slope(x, y) * 7 - 0.62) * 4) * Math.min(1, at(x, y) * 6) * 255;
      return [v, v, v, 255];
    }),
  };
}

/** 飛濺果汁與砧板上的汁漬；全部用固定物件池，長時間播放不會累積記憶體。 */
export class Juice {
  private readonly drops: THREE.InstancedMesh;
  private readonly state = Array.from({ length: DROPS }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), size: 0, live: false }));
  private readonly stains: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial>; size: number; age: number; alpha: number }[] = [];
  private cursor = 0;
  private stainCursor = 0;
  private fading = false;
  private readonly dummy = new THREE.Object3D();
  private readonly color = new THREE.Color();
  private readonly heading = new THREE.Vector3();

  constructor(scene: THREE.Scene, private readonly inBoard: (x: number, z: number) => boolean) {
    this.drops = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.66 }),
      DROPS,
    );
    this.drops.frustumCulled = false;
    for (let i = 0; i < DROPS; i++) this.drops.setColorAt(i, this.color.set(0xffffff));
    scene.add(this.drops);
    const shapes = [0, 1, 2, 3].map(puddle);
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (let i = 0; i < STAINS; i++) {
      const material = new THREE.MeshPhysicalMaterial({ map: shapes[i % 4].map, emissive: 0xffffff, emissiveMap: shapes[i % 4].shine, emissiveIntensity: 0.9, transparent: true, depthWrite: false, roughness: 0.05, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -1 - i * 0.05 });
      const mesh = new THREE.Mesh(plane, material);
      mesh.visible = false;
      mesh.receiveShadow = true;
      mesh.renderOrder = 1 + i;
      scene.add(mesh);
      this.stains.push({ mesh, size: 0, age: 0, alpha: 0 });
    }
  }

  spray(from: THREE.Vector3, along: THREE.Vector3, span: number, color: number, count: number, scale = 1): void {
    this.fading = false;
    for (let i = 0; i < count; i++) {
      const index = this.cursor++ % DROPS;
      const s = this.state[index];
      const side = Math.random() < 0.5 ? -1 : 1;
      s.live = true;
      s.size = (0.012 + Math.random() ** 3 * 0.034) * scale;
      s.p.copy(from).addScaledVector(along, (Math.random() - 0.5) * span);
      s.v.set(-along.z * side, 0, along.x * side).multiplyScalar(0.4 + Math.random() * 1.7);
      s.v.addScaledVector(along, (Math.random() - 0.5) * 1.4);
      s.v.y = 0.8 + Math.random() * 2.3;
      s.v.multiplyScalar(0.7 + scale * 0.3);
      this.drops.setColorAt(index, this.color.set(color));
    }
    this.drops.instanceColor!.needsUpdate = true;
  }

  stain(x: number, z: number, size: number, color: number, alpha: number): void {
    if (!this.inBoard(x, z)) return;
    const s = this.stains[this.stainCursor++ % STAINS];
    s.size = size;
    s.age = 0;
    s.alpha = alpha;
    s.mesh.visible = true;
    s.mesh.position.set(x, 0.003, z);
    s.mesh.rotation.y = Math.random() * 6.28;
    s.mesh.material.color.set(color).offsetHSL(0, 0.12, -0.1);
  }

  clear(): void {
    this.fading = true;
  }

  update(dt: number): void {
    for (let i = 0; i < DROPS; i++) {
      const s = this.state[i];
      if (s.live) {
        s.v.y -= 11 * dt;
        s.p.addScaledVector(s.v, dt);
        if (s.p.y < 0.01) {
          s.live = false;
          this.drops.getColorAt(i, this.color);
          if (Math.random() < 0.35) this.stain(s.p.x, s.p.z, s.size * 5, this.color.getHex(), 0.55);
        }
      }
      this.dummy.position.copy(s.p);
      // 沿飛行方向拉長，看起來是液體而不是彈珠
      const speed = s.v.length();
      if (s.live && speed > 0.01) this.dummy.quaternion.setFromUnitVectors(UP, this.heading.copy(s.v).divideScalar(speed));
      const stretch = 1.3 + Math.min(1.4, speed * 0.4);
      this.dummy.scale.set(s.size, s.size * stretch, s.size).multiplyScalar(s.live ? 1 : 0);
      this.dummy.updateMatrix();
      this.drops.setMatrixAt(i, this.dummy.matrix);
    }
    this.drops.instanceMatrix.needsUpdate = true;
    for (const s of this.stains) {
      if (!s.mesh.visible) continue;
      s.age += dt;
      if (this.fading) s.alpha -= dt * 0.5;
      if (s.alpha <= 0) {
        s.mesh.visible = false;
        continue;
      }
      const grow = s.size * (0.55 + 0.45 * Math.min(1, s.age / 1.4));
      s.mesh.scale.set(grow, 1, grow * 0.86);
      s.mesh.material.opacity = Math.min(s.alpha, s.age * 3);
    }
  }
}
