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

type XYZ = [number, number, number];
const { sin, cos, PI } = Math;
const palette: Record<Sample, number> = {
  wk: 0xffb334,
  wq: 0x89afff,
  wb: 0xffde84,
  wn: 0x4fdfff,
  wr: 0xff9434,
  wp: 0x61ffd7,
  bk: 0xff5414,
  bq: 0xe545ff,
  bb: 0x9972ff,
  bn: 0xff8020,
  br: 0xff3a18,
  bp: 0xffb05a,
};
export function arcana(
  scene: T.Scene,
  actor: Actor,
  key: Sample,
  contact: T.Vector3,
  dir: T.Vector3,
  tip: number,
  onReady: () => void,
) {
  // Local X follows the blow, Y is up and Z points toward the duel camera.
  const root = new T.Group();
  root.position.copy(contact);
  root.rotation.y = Math.atan2(-dir.z, dir.x);
  scene.add(root);
  const floor = 0.02 - contact.y,
    tint = palette[key];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const intensity = reduced ? 0.4 : 1;
  const blend = {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  };
  spark ??= new T.TextureLoader().load(
    import.meta.env.BASE_URL + 'wizard-chess/spark1.png',
    onReady,
  );
  const tracks: ((t: number) => void)[] = [];
  // Soft-edged ribbon with an incandescent core and an independently timed reveal.
  function stroke(
    path: (u: number) => XYZ,
    width: number,
    start: number,
    draw: number,
    end: number,
    normal: XYZ = [0, 1, 0],
    color = tint,
    steps = 44,
  ) {
    const points: number[] = [],
      colors: number[] = [],
      idx: number[] = [];
    const axis = new T.Vector3(...normal);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        p = new T.Vector3(...path(u)),
        w = width * Math.pow(Math.sin(PI * u), 0.63);
      for (const k of [-1, -0.36, -0.09, 0, 0.09, 0.36, 1]) {
        const c = new T.Color(color).lerp(
          new T.Color(0xffffff),
          k === 0 ? 0.9 : 0,
        );
        points.push(
          ...p
            .clone()
            .addScaledVector(axis, w * k)
            .toArray(),
        );
        colors.push(c.r, c.g, c.b, (1 - Math.abs(k)) ** 3);
      }
      if (i)
        for (let j = i * 7; j < i * 7 + 6; j++)
          idx.push(j - 7, j - 6, j, j, j - 6, j + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
    geo.setIndex(idx);
    const line = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        ...blend,
        vertexColors: true,
        side: T.DoubleSide,
      }),
    );
    root.add(line);
    tracks.push((t) => {
      line.visible = t > start && t < end;
      if (!line.visible) return;
      geo.setDrawRange(0, 36 * Math.ceil(steps * ramp((t - start) / draw)));
      line.material.opacity =
        intensity * (1 - ramp((t - start - draw) / (end - start - draw)));
    });
    return line;
  }
  function shards(
    count: number,
    size: XYZ,
    position: (u: number, i: number) => XYZ,
    angle: (i: number) => number,
    delay = 0,
  ) {
    const mat = new T.MeshBasicMaterial({ ...blend, color: tint });
    const cloud = new T.InstancedMesh(new T.OctahedronGeometry(1), mat, count);
    cloud.frustumCulled = false;
    const dummy = new T.Object3D();
    root.add(cloud);
    tracks.push((t) => {
      const u = (t - delay) / 0.6;
      cloud.visible = u > 0 && u < 1;
      if (!cloud.visible) return;
      mat.opacity = intensity * (1 - ramp(u));
      for (let i = 0; i < count; i++) {
        dummy.position.set(...position(u, i));
        dummy.rotation.z = angle(i);
        dummy.scale
          .set(...size)
          .multiplyScalar(
            (0.55 + 0.45 * sin(i * 73) ** 2) * ramp(u * 9) * (1 - u * u),
          );
        dummy.updateMatrix();
        cloud.setMatrixAt(i, dummy.matrix);
      }
      cloud.instanceMatrix.needsUpdate = true;
    });
  }
  const X: XYZ = [1, 0, 0],
    salt = (i: number) => sin(i * 73.71) * 0.5 + 0.5,
    wave = (u: number) => sin(PI * u);
  switch (key) {
    case 'wk': // Vertical blade of sunlight and flashing crossguard.
      stroke(
        (u) => [0.1 - 0.14 * u, 1.35 - 2 * u, 0.36],
        0.21,
        -0.14,
        0.16,
        0.52,
        X,
      );
      stroke(
        (u) => [1.4 * u - 0.69, 0.19 - 0.1 * u, 0.36],
        0.096,
        -0.02,
        0.08,
        0.37,
      );
      for (let i = -2; i <= 2; i++)
        stroke(
          (u) => [
            i * (0.085 + 0.19 * u),
            floor + u * (1.55 - Math.abs(i) * 0.18),
            -0.22,
          ],
          0.045,
          0.018,
          0.17,
          0.59,
          X,
        );
      break;
    case 'wq': // Polearm carves a tilted lunar orbit.
      for (let i = 0; i < 2; i++) {
        const moon = stroke(
          (u) => [
            1.06 * cos(PI * (1.15 - 1.49 * u)),
            0.47 * sin(5 * u + i * 0.5) - 0.05,
            0.79 * sin(PI * (1.15 - 1.49 * u)),
          ],
          i ? 0.045 : 0.21,
          -0.18 + i * 0.08,
          0.28,
          0.66,
          undefined,
          i ? 0xfffaff : tint,
        );
        tracks.push((t) => {
          moon.rotation.y = t * 2.4;
          moon.position.y = t * 0.63;
        });
      }
      shards(
        20,
        [0.019, 0.055, 0.018],
        (u, i) => [cos(i + u * 2), 0.28 * sin(i) + u, 0.8 * sin(i + u * 2)],
        (i) => i,
      );
      break;
    case 'wb': // Staff launches a wall of light perpendicular to the shot.
      for (let i = 0; i < 3; i++) {
        const halo = stroke(
          (u) => [0, 0.58 * cos(u * tau), 0.58 * sin(u * tau)],
          0.074,
          -0.22 + 0.045 * i,
          0.13,
          0.56 + 0.07 * i,
          X,
        );
        tracks.push((t) => {
          halo.position.x = (t + 0.16) * 3 - 0.57 - i * 0.29;
          halo.scale.setScalar(0.55 + 2.4 * ramp((t + 0.14) / 0.66));
        });
      }
      for (let i = -2; i <= 2; i++)
        stroke(
          (u) => [-0.95 + 2.25 * u, i * 0.105 * wave(u), 0.24 + i * 0.096],
          0.045,
          -0.15,
          0.15,
          0.38,
        );
      break;
    case 'wn': // Diving sword sheds two fans of feathered light.
      stroke(
        (u) => [-0.59 + 1.19 * u, 1.1 - 1.82 * u, 0.33],
        0.18,
        -0.14,
        0.17,
        0.48,
        [1, 0.52, 0],
      );
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++)
          stroke(
            (u) => [
              -0.11 + u * (0.98 - 0.074 * i),
              -0.12 + u * (0.92 - 0.13 * i) + 0.19 * wave(u),
              s * (0.1 + u * (0.54 + i * 0.035)),
            ],
            0.071,
            -0.03 + i * 0.012,
            0.16,
            0.56,
            [0.5, -1, 0],
          );
      break;
    case 'wr': // Hammer sends branching fissures under the slab.
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10;
        const path = (u: number): XYZ => {
          const d = u * (1.2 + salt(i) * 0.49),
            k = 0.12 * sin(22 * u + i) * wave(u);
          return [cos(a) * d - sin(a) * k, floor, sin(a) * d + cos(a) * k];
        };
        stroke(path, 0.077, 0, 0.12, 0.86, [-sin(a), 0, cos(a)], tint, 14);
        const p = path(0.48);
        stroke(
          (u) => [
            p[0] + 0.58 * u * cos(a + 0.6),
            floor,
            p[2] + 0.58 * u * sin(a + 0.6),
          ],
          0.042,
          0.07,
          0.13,
          0.69,
          [1, 0, -1],
        );
      }
      shards(
        42,
        [0.027, 0.24, 0.03],
        (u, i) => [
          cos(i) * (0.37 + u),
          floor + 0.2 + wave(u) * salt(i) * 0.76,
          sin(i) * (0.37 + u),
        ],
        (i) => -0.44 * cos(i),
      );
      break;
    case 'wp': // Spear tip, corkscrew wake and narrow exit cone.
      stroke((u) => [-0.96 + 2.45 * u, 0, 0.31], 0.085, -0.11, 0.14, 0.37);
      for (const s of [-1, 1])
        stroke(
          (u) => [
            -0.88 + 2.16 * u,
            s * 0.14 * sin(17 * u) * wave(u),
            0.27 + s * 0.14 * cos(17 * u) * wave(u),
          ],
          0.039,
          -0.14,
          0.2,
          0.46,
        );
      shards(
        22,
        [0.25, 0.008, 0.009],
        (u, i) => [
          0.14 + u * (1 + salt(i) * 3),
          u * cos(i) * 0.56,
          u * sin(i) * 0.7,
        ],
        (i) => cos(i) * 0.22,
      );
      break;
    case 'bk': // Greatsword ignites a curtain of rising flames.
      stroke(
        (u) => [-0.86 + 1.99 * u, -0.22 + 0.24 * u, 0.86 * wave(u) - 0.33],
        0.21,
        -0.18,
        0.22,
        0.47,
      );
      for (let i = 0; i < 16; i++) {
        const x = i * 0.11 - 0.62;
        const fire = stroke(
          (u) => [
            x + 0.12 * sin(5 * u + i) * u,
            -0.23 + u * (0.41 + 0.59 * salt(i)),
            0.52 - 0.37 * x * x,
          ],
          0.11,
          -0.09 + i * 0.01,
          0.14,
          0.44 + salt(i) * 0.23,
          X,
          i % 3 ? tint : 0xffbc26,
        );
        tracks.push((t) => {
          fire.position.y = 0.26 * t;
          fire.position.x = 0.12 * sin(12 * t + i) * t;
        });
      }
      break;
    case 'bq': // Hooked scythes arrive in staggered beats.
      for (const s of [-1, 1]) {
        const delay = s > 0 ? -0.16 : -0.046;
        stroke(
          (u) => [
            s * (0.88 * cos(u * 3.87) - 0.05),
            0.91 - 1.62 * u,
            0.41 + 0.11 * sin(4 * u),
          ],
          0.151,
          delay,
          0.195,
          delay + 0.59,
          [s, -1, 0],
          s > 0 ? tint : 0xff4198,
        );
        stroke(
          (u) => [s * (-0.72 + 0.41 * u), -0.71 + 0.44 * u * u, 0.39],
          0.056,
          delay + 0.14,
          0.11,
          0.47,
        );
      }
      break;
    case 'bb': // Forked storm and suspended crystal splinters.
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        const bolt = stroke(
          (u) => [
            0.11 * sin(u * 49 + i) * wave(u) + cos(a) * u * (i ? 0.97 : 0),
            i ? 0.51 - u * 1.15 : 1.7 - 1.96 * u,
            0.28 + sin(a) * u * 0.56,
          ],
          i ? 0.044 : 0.125,
          -0.08 + i * 0.009,
          0.084,
          0.44,
          X,
          tint,
          19,
        );
        tracks.push((t) => {
          if (!reduced)
            bolt.material.opacity *= 0.72 + 0.28 * cos(39 * t + i * 0.35);
        });
      }
      shards(
        18,
        [0.046, 0.17, 0.046],
        (u, i) => [
          0.9 * cos(i) * wave(u),
          0.13 + salt(i) * u,
          0.72 * sin(i) * wave(u),
        ],
        (i) => i,
      );
      break;
    case 'bn': // Lance and burning mane leave a long wake.
      for (let i = 0; i < 10; i++) {
        const wake = stroke(
          (u) => [
            -2.58 + 3.36 * u,
            0.54 * (1 - u) * sin(9 * u + i) + 0.08 * i - 0.46,
            -0.39 + 0.087 * i,
          ],
          0.052,
          -0.32 + i * 0.012,
          0.25,
          0.39 + salt(i) * 0.15,
          undefined,
          i % 2 ? tint : 0xff4223,
        );
        tracks.push((t) => {
          wake.position.x = t * 2.6;
        });
      }
      shards(
        30,
        [0.19, 0.012, 0.01],
        (u, i) => [
          -1.8 + u * 4,
          0.72 * sin(i) * u + 0.48 * cos(i),
          0.44 * sin(i),
        ],
        (i) => 0.15 * cos(i),
        -0.18,
      );
      break;
    case 'br': {
      // Pressure shell compresses and explodes forward.
      const shell = new T.Mesh(
        new T.IcosahedronGeometry(1, 1),
        new T.MeshBasicMaterial({ ...blend, wireframe: true, color: 0xff7247 }),
      );
      root.add(shell);
      tracks.push((t) => {
        shell.visible = t > -0.31 && t < 0.25;
        shell.scale.setScalar(
          t < 0 ? 0.64 - 0.56 * ramp(1 + t / 0.31) : 0.08 + 4 * t,
        );
        shell.material.opacity =
          intensity * (t < 0 ? 0.36 : 0.82) * (1 - ramp(t / 0.25));
        shell.rotation.z = t * 3;
      });
      shards(
        54,
        [0.18, 0.049, 0.049],
        (u, i) => [
          u * (0.6 + salt(i) * 2.9),
          u * sin(i) * 1.35 - u * u,
          u * cos(i) * 1.42,
        ],
        (i) => sin(i) * 0.62,
      );
      for (let i = 0; i < 8; i++)
        stroke(
          (u) => [
            1.56 * u,
            u * sin((i * PI) / 4) * 0.86,
            u * cos((i * PI) / 4) * 0.86,
          ],
          0.062,
          0,
          0.12,
          0.37,
        );
      break;
    }
    case 'bp': // Axe hooks back towards the shield.
      stroke(
        (u) => [
          0.62 * sin(u * 4.76),
          0.81 - 1.35 * u + 0.21 * cos(u * 5),
          0.41,
        ],
        0.17,
        -0.175,
        0.29,
        0.46,
        [1, 0.6, 0],
      );
      shards(
        26,
        [0.085, 0.012, 0.012],
        (u, i) => [
          0.48 - 1.76 * u,
          0.2 + salt(i) * wave(u) - 1.27 * u,
          0.53 * sin(i) * u,
        ],
        (i) => 0.58 - salt(i),
      );
      break;
  }
  const flare = new T.Sprite(
    new T.SpriteMaterial({ ...blend, map: spark, color: tint }),
  );
  root.add(flare);
  return {
    tint,
    reduced,
    update(t: number) {
      root.visible = t > -0.45 && t < 0.9;
      if (!root.visible) return;
      for (const tick of tracks) tick(t);
      if (t < 0)
        root.worldToLocal(
          actor.grip.localToWorld(flare.position.set(0, tip, 0)),
        );
      else flare.position.set(0, 0, 0.27);
      flare.scale.setScalar(
        t < 0 ? 0.67 * ramp(1 + t / 0.4) : 2.52 * Math.exp(-t * 11),
      );
      flare.material.opacity = intensity;
    },
    dispose() {
      scene.remove(root);
      for (const o of root.children) {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      }
      flare.material.dispose();
    },
  };
}
