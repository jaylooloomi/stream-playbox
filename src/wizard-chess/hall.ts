import * as T from 'three';

export function greatHall() {
  const group = new T.Group();
  const art = document.querySelector<HTMLImageElement>('#hall-art')!;
  const arch = new T.Texture(art);
  void window.chessArrival.artwork.then(() => {
    if (art.naturalWidth) arch.needsUpdate = true;
    else walls.visible = false;
  });
  arch.colorSpace = T.SRGBColorSpace;
  arch.wrapS = T.RepeatWrapping;
  arch.repeat.x = 8;
  // A single inward-facing octagon: the camera can pass through the near wall.
  const shell = new T.CylinderGeometry(11.6, 11.6, 19.2, 8, 48, true);
  const uv = shell.getAttribute('uv');
  const shades = [];
  for (let i = 0; i < uv.count; i++) {
    const v = uv.getY(i) * 2;
    uv.setY(i, v > 1 ? 2 - v : v);
    const light = 0.03 + 0.97 * (1 - T.MathUtils.smoothstep(v, 0.66, 1.12));
    shades.push(light, light, light * 1.07);
  }
  shell.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
  const walls = new T.Mesh(
    shell,
    new T.MeshBasicMaterial({
      map: arch,
      vertexColors: true,
      side: T.BackSide,
      color: 0x898897,
    }),
  );
  walls.position.y = 1.8;
  walls.rotation.y = 0.12;
  group.add(walls);
  function tier(
    radius: number,
    y: number,
    height: number,
    color: number,
    metalness = 0.4,
  ) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(radius, radius, height, 128),
      new T.MeshStandardMaterial({ color, metalness, roughness: 0.48 }),
    );
    mesh.position.y = y - height / 2;
    group.add(mesh);
    return mesh;
  }
  tier(18, -7.76, 0.3, 0x161221);
  tier(6.53, -0.434, 0.19, 0x2d2230);
  tier(6.56, -0.59, 0.065, 0xc08a3a);
  tier(6.52, -0.65, 0.26, 0x20161e);
  tier(6.62, -0.9, 0.09, 0xab7134);
  tier(6.28, -0.99, 0.18, 0x181320);
  tier(6.3, -1.17, 0.05, 0x946236);
  tier(5.94, -1.22, 7, 0x181320);
  const pillars = new T.InstancedMesh(
    new T.CylinderGeometry(0.16, 0.23, 6.5, 8),
    new T.MeshStandardMaterial({ color: 0x412829 }),
    48,
  );
  for (let i = 0; i < 48; i++) {
    const angle = (i * Math.PI) / 24;
    pillars.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(
        6 * Math.sin(angle),
        -4.42,
        6 * Math.cos(angle),
      ),
    );
  }
  group.add(pillars);
  const disk = document.createElement('canvas');
  disk.width = disk.height = 128;
  const ctx = disk.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [v, a] of [
    [0, 1],
    [0.09, 0.76],
    [0.27, 0.29],
    [0.65, 0.07],
    [1, 0],
  ])
    grad.addColorStop(v, 'rgba(255,178,70,' + a + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const glow = new T.SpriteMaterial({
    map: new T.CanvasTexture(disk),
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const wax = new T.CylinderGeometry(0.041, 0.047, 1, 10);
  const flame = new T.SphereGeometry(1, 8, 6);
  const ivory = new T.MeshStandardMaterial({
    color: 0xffcc80,
    emissive: 0x7c390c,
  });
  const fire = new T.MeshBasicMaterial({ color: 0xfff6b0 });
  const candles = Array.from({ length: 42 }, (_, i) => {
    const rig = new T.Group();
    const r = 7.3 + Math.sin(i * 19) * 0.54,
      a = (2 * Math.PI * i) / 42;
    const h = 0.22 + 0.21 * (1 + Math.sin(i * 71)) * 0.5;
    rig.position.set(
      r * Math.sin(a),
      0.25 + 1.45 * Math.sin(i * 4.7) + 0.41 * Math.cos(i * 9),
      r * Math.cos(a),
    );
    const body = new T.Mesh(wax, ivory),
      wick = new T.Mesh(flame, fire),
      aura = new T.Sprite(glow);
    body.scale.y = h;
    body.position.y = -h * 0.5 - 0.06;
    wick.scale.set(0.027, 0.092, 0.027);
    aura.scale.setScalar(0.98);
    rig.add(body, wick, aura);
    group.add(rig);
    return rig;
  });
  const eye = new T.Vector3();
  function orient(camera: T.Camera) {
    eye.copy(camera.position).setY(0).normalize();
    for (const o of candles) {
      const size = 1 - T.MathUtils.smoothstep(o.position.dot(eye), -1.3, 1.1);
      o.visible = size > 0;
      o.scale.setScalar(size);
    }
  }
  return { group, orient };
}
