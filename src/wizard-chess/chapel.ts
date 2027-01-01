import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
// Adapt the Playbox Duskwood table's leaded-glass and wood recipes for the wider chessboard.
export function chapel(world: T.Scene) {
  const scene = new T.Group();
  world.add(scene);
  const gold = 0xe7b25c,
    blue = 0x43dfff,
    red = 0xff4120;
  let seed = 89;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function add<O extends T.Object3D>(
    parent: T.Object3D,
    obj: O,
    x = 0,
    y = 0,
    z = 0,
  ) {
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  const group = (p: T.Object3D, x: number, y: number, z: number) =>
    add(p, new T.Group(), x, y, z);
  const mat = (color: number, opts: T.MeshStandardMaterialParameters = {}) =>
    new T.MeshStandardMaterial({ color, roughness: 0.54, ...opts });
  const lit = (color: number) => new T.MeshBasicMaterial({ color });
  const brass = mat(gold, { metalness: 0.48, roughness: 0.29 }),
    coal = mat(0x201421);
  const sphere = new T.SphereGeometry(1, 24, 16);
  function part(
    p: T.Object3D,
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
  ) {
    const a = add(p, new T.Mesh(g, m), x, y, z);
    a.scale.set(w, h, d);
    return a;
  }
  const ball = (
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => part(p, sphere, m, x, y, z, w, h, d);
  const cylinder = (
    p: T.Object3D,
    m: T.Material | number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) =>
    part(
      p,
      new T.CylinderGeometry(r, r, h, 24),
      typeof m === 'number' ? mat(m) : m,
      x,
      y,
      z,
    );
  function texture(
    w: number,
    h: number,
    paint: (g: CanvasRenderingContext2D) => void,
  ) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d')!);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const wood = texture(1024, 256, (g) => {
    g.fillStyle = '#63331f';
    g.fillRect(0, 0, 1024, 256);
    for (let j = 0; j < 2600; j++) {
      const y = rand() * 256,
        x = rand() * 1300 - 300;
      g.strokeStyle = rand() < 0.5 ? '#14050a33' : '#ffa55b24';
      g.beginPath();
      for (let k = x; k < x + 320; k += 5)
        g.lineTo(k, y + 3 * Math.sin(k * 0.018 + y * 0.06) + rand());
      g.stroke();
    }
  });
  const oak = mat(0x994d3c, {
    map: wood,
    bumpMap: wood,
    bumpScale: 0.21,
    roughness: 0.65,
    roughnessMap: wood,
  });
  const halo = texture(128, 128, (g) => {
    const l = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [r, a] of [
      [0, 1],
      [0.16, 0.52],
      [0.5, 0.12],
      [1, 0],
    ])
      l.addColorStop(r, 'rgba(255,255,255,' + a + ')');
    g.fillStyle = l;
    g.fillRect(0, 0, 128, 128);
  });
  function glow(
    p: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    size: number,
  ) {
    const sprite = add(
      p,
      new T.Sprite(
        new T.SpriteMaterial({
          map: halo,
          color,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      x,
      y,
      z,
    );
    sprite.scale.setScalar(size);
    return sprite;
  }
  // Radial stained glass, with individually leaded panes.
  const glass = texture(1024, 512, (g) => {
    g.translate(512, 512);
    g.lineWidth = 6;
    g.strokeStyle = '#3c241d';
    const point = (r: number, a: number): [number, number] => [
      r * Math.cos(a),
      -r * Math.sin(a),
    ];
    for (let k = 0; k < 6; k++)
      for (let j = 0; j < 24; j++) {
        const a = (j * Math.PI) / 24,
          b = a + Math.PI / 24,
          r = k * 84;
        g.fillStyle =
          k === 5
            ? '#ffcf56'
            : k < 2
              ? '#ffbd32'
              : ['#198eb5', '#51c5ce', '#8bd6e4', '#b9efe0'][
                  Math.floor(rand() * 4)
                ];
        g.beginPath();
        for (const [d, t] of [
          [r, a],
          [r + 84, a],
          [r + 84, b],
          [r, b],
        ])
          g.lineTo(...point(d, t));
        g.closePath();
        g.fill();
        g.stroke();
      }
    g.fillStyle = '#ffe388';
    g.beginPath();
    for (let j = 0; j <= 24; j++)
      g.lineTo(...point(j % 2 ? 168 : j % 4 ? 310 : 423, (j * Math.PI) / 24));
    g.fill();
    g.stroke();
    for (const r of [151, 123, 71]) {
      g.fillStyle = r === 123 ? '#e8790e' : '#ffdb41';
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
      g.stroke();
    }
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 80000; i++) {
      g.fillStyle = '#ffffff21';
      g.fillRect(rand() * 1024 - 512, -rand() * 512, 3, 3);
    }
  });
  const arch = group(scene, 0, -0.18, -4.9);
  arch.rotation.x = -0.38;
  part(arch, new T.CircleGeometry(3.42, 96, 0, Math.PI), oak, 0, 0, -0.12);
  part(
    arch,
    new T.PlaneGeometry(6.6, 3.3),
    new T.MeshBasicMaterial({ map: glass, transparent: true }),
    0,
    1.65,
    0,
  );
  part(
    arch,
    new T.TorusGeometry(3.32, 0.106, 12, 96, Math.PI),
    brass,
    0,
    0,
    0.01,
  );
  glow(arch, 0xffaa21, 0, 0.4, 0.3, 4);
  for (const s of [-1, 1]) {
    const tint = s < 0 ? blue : red;
    const jar = group(scene, s * 5.45, -0.46, -3.31);
    const clear = mat(0xc7efff, {
      transparent: true,
      opacity: 0.19,
      roughness: 0.08,
    });
    ball(jar, clear, 0, 1, 0, 1, 1, 1);
    cylinder(jar, clear, 0, 1.94, 0, 0.45, 0.48);
    cylinder(jar, oak, 0, 2.22, 0, 0.43, 0.39);
    cylinder(jar, brass, 0, 2.09, 0, 0.5, 0.105);
    const liquid = group(jar, 0, 0.13, 0);
    ball(
      liquid,
      mat(tint, { emissive: tint, emissiveIntensity: 0.87, roughness: 0.15 }),
      0,
      0.63,
      0,
      0.91,
      0.69,
      0.91,
    );
    glow(jar, tint, 0, 1, 0.43, 3.15);
    jar.scale.setScalar(0.83);
    add(scene, new T.PointLight(tint, 9, 5), s * 5.16, 1.24, -2.86);
    for (let k = 0; k < 3; k++) {
      const p = group(scene, s * (5.04 + k * 0.45), -0.46, (k % 2) - 0.79),
        h = [1.3, 0.85, 1.75][k];
      cylinder(p, brass, 0, 0.08, 0, 0.32, 0.16);
      cylinder(p, 0xf4c68c, 0, h / 2, 0, 0.21, h);
      cylinder(p, coal, 0, h, 0, 0.022, 0.2);
      ball(p, lit(0xffeb99), 0, h + 0.19, 0, 0.074, 0.21, 0.074);
      glow(p, 0xff8a29, 0, h + 0.19, 0, 1.75);
    }
    add(scene, new T.PointLight(0xff8b31, 12, 5), s * 5.45, 1.38, 0);
    const die = group(scene, s * 5.33, -0.042, 2.21);
    die.rotation.y = s * 0.41;
    part(
      die,
      new RoundedBoxGeometry(0.78, 0.78, 0.78, 3, 0.092),
      coal,
      0,
      0,
      0,
    );
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        if (i * j || (!i && !j && s < 0))
          ball(die, brass, i * 0.215, 0.385, j * 0.215, 0.053, 0.025, 0.053);
        if (i === j)
          ball(die, brass, i * 0.215, j * 0.215, 0.385, 0.053, 0.053, 0.025);
        if (j)
          ball(
            die,
            brass,
            -s * 0.385,
            i * 0.215,
            j * 0.215,
            0.025,
            0.053,
            0.053,
          );
      }
  }
  wood.wrapS = wood.wrapT = T.RepeatWrapping;
  wood.repeat.set(5, 13);
  const table = part(scene, new T.PlaneGeometry(110, 110), oak, 0, -0.452, 0);
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  const stars = new Float32Array(360);
  for (let i = 0; i < stars.length; i += 3) {
    stars[i] = (rand() - 0.5) * 22;
    stars[i + 1] = rand() * 3;
    stars[i + 2] = (rand() - 0.6) * 13;
  }
  const dust = new T.BufferGeometry();
  dust.setAttribute('position', new T.BufferAttribute(stars, 3));
  scene.add(
    new T.Points(
      dust,
      new T.PointsMaterial({
        color: 0xffdd94,
        size: 0.027,
        transparent: true,
        opacity: 0.73,
      }),
    ),
  );
  return scene;
}
