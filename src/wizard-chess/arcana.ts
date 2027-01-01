import * as T from 'three';
import type { Actor } from './motion';
import type { Sample } from './samples';

// Three.js r180 examples/textures/sprites/spark1.png (MIT, see spark1-LICENSE.txt).
let spark: T.Texture | undefined;
let circle: T.CanvasTexture | undefined;
export function rune(color: number) {
  return new T.MeshBasicMaterial({
    map: (circle ??= sigil()),
    color,
    transparent: true,
    depthWrite: false,
  });
}
const tau = Math.PI * 2;
const ramp = (x: number) => T.MathUtils.smoothstep(x, 0, 1);

// Tint, signature slash angles, shockwave count, emission speed.
const spells: Record<Sample, [number, number[], number, number]> = {
  wk: [0xffc34e, [1.42], 2, 1.1],
  bk: [0xff4b13, [0.1], 2, 1.3],
  wq: [0x9c98ff, [-0.34, 0.05], 1, 0.95],
  bq: [0xee3eff, [-0.84, 0.84], 1, 1.15],
  wb: [0xfff4aa, [], 3, 1.2],
  bb: [0xad65ff, [1.57], 2, 1.25],
  wn: [0x39dcff, [-0.86], 1, 1.18],
  bn: [0xff6918, [0.22, -0.2], 1, 1.35],
  wr: [0xffac30, [], 3, 1.5],
  br: [0xff3524, [], 2, 1.55],
  wp: [0x59ffda, [0], 1, 0.85],
  bp: [0xff8844, [1.08], 1, 0.92],
};

function sigil() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.translate(256, 256);
  g.strokeStyle = g.shadowColor = 'white';
  g.shadowBlur = 5;
  for (const r of [242, 227, 185, 176, 98]) {
    g.lineWidth = r === 227 ? 4 : 1.5;
    g.beginPath();
    g.arc(0, 0, r, 0, tau);
    g.stroke();
  }
  for (let i = 0; i < 48; i++) {
    g.rotate(tau / 48);
    g.beginPath();
    g.moveTo(0, 224);
    if (i % 4 === 0) {
      g.lineTo(9, 207);
      g.lineTo(0, 187);
      g.lineTo(-9, 207);
      g.closePath();
      g.moveTo(0, 176);
      g.lineTo(88, -152);
    } else g.lineTo(0, i % 2 ? 215 : 203);
    g.stroke();
  }
  return new T.CanvasTexture(c);
}

export function arcana(
  scene: T.Scene,
  actor: Actor,
  key: Sample,
  contact: T.Vector3,
  dir: T.Vector3,
  tip: number,
  onReady: () => void,
) {
  const [color, angles, waves, speed] = spells[key];
  const group = new T.Group();
  group.position.copy(contact);
  scene.add(group);
  const blend = {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  };
  spark ??= new T.TextureLoader().load(
    import.meta.env.BASE_URL + 'wizard-chess/spark1.png',
    onReady,
  );
  circle ??= sigil();
  const glyph = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ ...blend, color, map: circle }),
  );
  glyph.rotation.x = -Math.PI / 2;
  glyph.position.y = 0.019 - contact.y;
  group.add(glyph);
  const rings = Array.from({ length: waves }, () => {
    const m = new T.Mesh(
      new T.RingGeometry(0.987, 1, 96),
      new T.MeshBasicMaterial({ ...blend, color, side: T.DoubleSide }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = glyph.position.y + 0.01;
    group.add(m);
    return m;
  });
  // Taper both ends of each blade ribbon, in the plane of the duel.
  const cuts = angles.map((angle) => {
    const colors: number[] = [],
      points: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48,
        x = (u - 0.5) * 1.45;
      for (const edge of [-1, -0.21, 0, 0.21, 1]) {
        const weight = 1 - Math.abs(edge);
        const tint = new T.Color(color).lerp(
          new T.Color(0xffffff),
          edge === 0 ? 0.78 : 0,
        );
        colors.push(tint.r, tint.g, tint.b, weight);
        const y = (x * x - 0.3) * 0.4 + edge * 0.1 * Math.sin(Math.PI * u);
        const d = x * Math.cos(angle) - y * Math.sin(angle);
        points.push(
          dir.x * d + dir.z * 0.19,
          x * Math.sin(angle) + y * Math.cos(angle),
          dir.z * d - dir.x * 0.19,
        );
      }
      if (i)
        for (let j = i * 5; j < i * 5 + 4; j++)
          indices.push(j - 5, j - 4, j, j, j - 4, j + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
    geo.setIndex(indices);
    const cut = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        ...blend,
        vertexColors: true,
        side: T.DoubleSide,
      }),
    );
    group.add(cut);
    return cut;
  });
  const flare = new T.Sprite(
    new T.SpriteMaterial({ ...blend, map: spark, color }),
  );
  group.add(flare);
  const n = 132,
    coords = new T.BufferAttribute(new Float32Array(n * 3), 3);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', coords);
  const stars = new T.Points(
    geo,
    new T.PointsMaterial({ ...blend, map: spark, color, size: 0.25 }),
  );
  stars.frustumCulled = false;
  group.add(stars);
  const velocity = Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996,
      v = (0.9 + ((i * 17) % 41) / 10) * speed;
    return new T.Vector3(
      Math.sin(a) * v,
      (((i * 29) % 53) / 53 - 0.28) * 5,
      Math.cos(a) * v,
    );
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    update(t: number) {
      group.visible = t > -0.44 && t < 0.85;
      if (!group.visible) return;
      const hit = Math.max(0, t),
        charge = ramp((t + 0.44) / 0.38),
        fade = 1 - ramp(hit / 0.76);
      const power = reduced ? 0.28 : 1;
      glyph.scale.setScalar(0.45 + charge * 0.98 + 1.5 * ramp(hit / 0.5));
      glyph.rotation.z = t * 1.9;
      glyph.material.opacity = power * charge * fade * 0.92;
      rings.forEach((ring, i) => {
        const age = (t - i * 0.067) / 0.42;
        ring.visible = age > 0 && age < 1;
        ring.scale.setScalar(0.15 + 1.19 * speed * (1 - (1 - age) ** 2));
        ring.material.opacity = power * (1 - ramp(age));
      });
      cuts.forEach((cut, i) => {
        const u = (t + 0.085 - i * 0.03) / 0.35;
        cut.visible = u > 0 && u < 1;
        cut.scale.setScalar(0.2 + ramp(u * 2));
        cut.material.opacity = power * Math.sin(Math.PI * u);
        cut.position.copy(dir).multiplyScalar(u - 0.45);
      });
      flare.position.set(0, 0, 0);
      if (t < 0)
        actor.grip.localToWorld(flare.position.set(0, tip, 0)).sub(contact);
      flare.scale.setScalar(t < 0 ? charge * 0.84 : 2.6 * Math.exp(-hit * 8));
      flare.material.opacity = power * charge;
      stars.material.opacity = power * charge * fade;
      stars.material.size = t < 0 ? 0.094 : 0.24 * fade;
      velocity.forEach((v, i) => {
        if (t < 0) {
          const a = i * 2.4 + t * 9,
            r = (1.1 - charge) * (0.27 + (i % 11) * 0.055);
          coords.setXYZ(
            i,
            flare.position.x + r * Math.cos(a),
            flare.position.y + r * Math.sin(a),
            flare.position.z + r * v.z * 0.18,
          );
        } else {
          const time = Math.log1p(hit * 4) / 4;
          coords.setXYZ(
            i,
            v.x * time,
            Math.max(glyph.position.y, v.y * time - 1.2 * hit * hit),
            v.z * time,
          );
        }
      });
      coords.needsUpdate = true;
    },
    dispose() {
      scene.remove(group);
      for (const o of [glyph, ...cuts, ...rings, stars]) {
        o.geometry.dispose();
        o.material.dispose();
      }
      flare.material.dispose();
    },
  };
}
