import * as T from "three";

// Render-only dressing: sparks, spray, wind streaks, confetti and the crowd.
// Nothing here reads or writes race state, and it keeps its own random source,
// so courses and finishing times are unaffected.
let noise = 7;
const rand = () => {
  noise = (Math.imul(1664525, noise) + 1013904223) >>> 0;
  return noise / 4294967296;
};
const spread = (n: number) => (rand() * 2 - 1) * n;

const capacity = 260;
type Particle = {
  p: T.Vector3;
  v: T.Vector3;
  axis: T.Vector3;
  color: T.Color;
  alpha: number;
  size: number;
  age: number;
  life: number;
  gravity: number;
  flutter: number;
};
const pool: Particle[] = [];
const quad = new T.InstancedBufferGeometry();
quad.setAttribute(
  "position",
  new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
);
quad.setIndex([0, 1, 2, 0, 2, 3]);
const attribute = (name: string, size: number) => {
  const a = new T.InstancedBufferAttribute(
    new Float32Array(capacity * size),
    size,
  ).setUsage(T.DynamicDrawUsage);
  quad.setAttribute(name, a);
  return a;
};
const origins = attribute("origin", 4),
  axes = attribute("axis", 4),
  tints = attribute("tint", 4);
quad.instanceCount = 0;
export const particles = new T.Mesh(
  quad,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
 attribute vec4 origin,axis,tint;
 varying vec4 paint;varying vec2 uvp;varying float hard;
 void main(){
 vec3 a=mat3(viewMatrix)*axis.xyz;
 vec4 p=viewMatrix*vec4(origin.xyz,1.);
 float l=length(a.xy);
 vec2 n=l>.0001?a.xy/l:vec2(0.,1.);
 p.xyz+=a*position.y+vec3((n*position.y+vec2(-n.y,n.x)*position.x)*origin.w,0.);
 paint=tint;uvp=position.xy;hard=axis.w;
 // Fade out anything about to fill the lens.
 paint.a*=smoothstep(1.6,3.4,-p.z);
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 varying vec4 paint;varying vec2 uvp;varying float hard;
 void main(){
 float soft=1.-smoothstep(.15,1.,length(uvp));
 gl_FragColor=vec4(paint.rgb,paint.a*mix(soft,1.,hard));
 #include <colorspace_fragment>
 }`,
  }),
);
particles.frustumCulled = false;
particles.renderOrder = 3;

function emit(
  p: T.Vector3,
  v: T.Vector3,
  color: T.ColorRepresentation,
  options: Partial<
    Pick<Particle, "axis" | "alpha" | "size" | "life" | "gravity" | "flutter">
  > = {},
) {
  if (pool.length >= capacity) return;
  pool.push({
    p: p.clone(),
    v,
    color: new T.Color(color),
    axis: options.axis ?? new T.Vector3(),
    alpha: options.alpha ?? 1,
    size: options.size ?? 0.1,
    life: options.life ?? 0.5,
    gravity: options.gravity ?? 0,
    flutter: options.flutter ?? 0,
    age: 0,
  });
}
export function clearEffects() {
  pool.length = 0;
  quad.instanceCount = 0;
}
export type Trail = {
  position: T.Vector3;
  forward: T.Vector3;
  color: string;
  speed: number;
  boost: number;
  slip: number;
  scrape: number;
};
// Emission is per second, so every frame rate shows the same density.
const chance = (rate: number, dt: number) => rand() < rate * dt;
export function trail(t: Trail, theme: number, dt: number) {
  const { position: p, forward: f } = t;
  const side = new T.Vector3(-f.z, 0, f.x);
  const at = (x: number, y: number, z: number) =>
    p
      .clone()
      .addScaledVector(side, x)
      .addScaledVector(f, z)
      .add(new T.Vector3(0, y, 0));
  if (t.boost > 0)
    for (const k of [-0.34, 0.34])
      if (chance(38, dt))
        emit(
          at(k + spread(0.08), 0.4 + spread(0.08), -1.25),
          f.clone().multiplyScalar(t.speed * 0.55),
          rand() < 0.4 ? "#ffffff" : rand() < 0.5 ? "#7dfff0" : t.color,
          {
            axis: f.clone().multiplyScalar(0.5 + 0.5 * t.boost),
            size: 0.075,
            alpha: 0.85,
            life: 0.24,
          },
        );
  const slide = Math.max(0, Math.abs(t.slip) - 0.45);
  const dust = theme === 2 ? 16 + slide * 40 : slide * 60;
  if (t.speed > 12 && chance(dust, dt))
    emit(
      at((rand() < 0.5 ? -1 : 1) * 0.6, 0.16, -0.8),
      f
        .clone()
        .multiplyScalar(t.speed * 0.3)
        .addScaledVector(side, spread(1.2))
        .add(new T.Vector3(0, 0.9 + rand(), 0)),
      ["#d9d4c4", "#e6c3a4", "#ffffff"][theme],
      {
        // Smear spray along the road instead of leaving round puffs.
        axis: f.clone().multiplyScalar(0.25 + t.speed * 0.022),
        size: 0.1 + rand() * 0.13,
        alpha: 0.42,
        life: 0.5,
        gravity: 1.2,
      },
    );
  if (t.scrape && chance(70, dt))
    emit(
      at(t.scrape * 0.66, 0.35, 0.3 + spread(0.6)),
      f
        .clone()
        .multiplyScalar(t.speed * 0.62)
        .addScaledVector(side, -t.scrape * (1 + rand() * 3))
        .add(new T.Vector3(0, 1.5 + rand() * 2.5, 0)),
      rand() < 0.5 ? "#ffe07a" : "#ff8a2b",
      {
        axis: f.clone().multiplyScalar(0.16),
        size: 0.028,
        life: 0.4,
        gravity: 9,
      },
    );
}
export function wind(eye: T.Vector3, f: T.Vector3, speed: number, dt: number) {
  const strength = Math.min(1, Math.max(0, (speed - 17) / 12));
  if (!strength || !chance(18 + strength * 62, dt)) return;
  const side = new T.Vector3(-f.z, 0, f.x);
  const k = rand() < 0.5 ? -1 : 1;
  emit(
    eye
      .clone()
      .addScaledVector(f, 15 + rand() * 9)
      .addScaledVector(side, k * (2.4 + rand() * 3))
      .add(new T.Vector3(0, spread(1.3) - 0.3, 0)),
    new T.Vector3(),
    "#ffffff",
    {
      axis: f.clone().multiplyScalar(1.6 + strength * 3.4),
      size: 0.05 + 0.03 * strength,
      alpha: 0.6 + 0.35 * strength,
      life: 0.7,
    },
  );
}
export function confetti(origin: T.Vector3, accent: string, amount = 80) {
  for (let i = 0; i < amount; i++)
    emit(
      origin
        .clone()
        .add(new T.Vector3(spread(4.6), 2.6 + rand() * 2.6, spread(2.4))),
      new T.Vector3(spread(2.6), 0.6 + rand() * 3.4, spread(2.6)),
      i % 2
        ? accent
        : ["#ffffff", "#ddff56", "#58d9ff", "#ff7fae"][(i >> 1) % 4],
      {
        size: 0.05 + rand() * 0.045,
        life: 3 + rand() * 2.6,
        gravity: 1.7,
        flutter: 1,
      },
    );
}
// The drawn rider sits under a private rain cloud, in tears.
export function weep(eyes: T.Vector3[], dt: number) {
  for (const eye of eyes)
    if (chance(17, dt))
      emit(
        eye,
        new T.Vector3(
          (eye.x > eyes[0].x ? 1 : -1) * (0.5 + rand() * 0.5),
          0.5 + rand() * 0.4,
          -0.5 - rand() * 0.5,
        ),
        "#a9e2ff",
        {
          axis: new T.Vector3(0, 0.035, 0),
          size: 0.026,
          life: 0.5,
          gravity: 5,
        },
      );
}
// One hard-edged low-poly cloud, shown only over the drawn rider.
export const cloud = new T.InstancedMesh(
  new T.IcosahedronGeometry(0.5, 1),
  new T.MeshLambertMaterial({ color: "#5d6a82", flatShading: true }),
  5,
);
for (const [i, [x, y, z, r]] of [
  [0, 0, 0, 0.62],
  [-0.38, -0.05, 0.02, 0.44],
  [0.4, -0.04, 0, 0.48],
  [-0.17, 0.15, 0.04, 0.42],
  [0.2, 0.17, -0.02, 0.38],
].entries())
  cloud.setMatrixAt(
    i,
    new T.Matrix4().makeScale(r, r * 0.72, r).setPosition(x, y, z),
  );
cloud.frustumCulled = false;
cloud.visible = false;
export function gloom(head: T.Vector3, dt: number) {
  // Rain falls around the helmet, never across the face.
  if (chance(46, dt)) {
    const k = rand() < 0.5 ? -1 : 1;
    emit(
      head
        .clone()
        .add(new T.Vector3(k * (0.36 + rand() * 0.24), 0.42, spread(0.3))),
      new T.Vector3(0, -3.4, 0),
      "#8fd0ff",
      { axis: new T.Vector3(0, 0.1, 0), size: 0.018, life: 0.46 },
    );
  }
}
export function updateEffects(dt: number) {
  for (let i = pool.length - 1; i >= 0; i--) {
    const q = pool[i];
    q.age += dt;
    if (q.age >= q.life) {
      pool[i] = pool[pool.length - 1];
      pool.pop();
      continue;
    }
    q.v.y -= q.gravity * dt;
    if (q.flutter) {
      q.v.multiplyScalar(Math.exp(-dt * 1.1));
      const a = q.age * 7 + q.size * 900;
      q.axis.set(Math.sin(a) * 0.06, Math.cos(a) * 0.06, 0);
    }
    q.p.addScaledVector(q.v, dt);
  }
  pool.forEach((q, i) => {
    const fade = Math.min(1, (1 - q.age / q.life) * 3);
    origins.setXYZW(i, q.p.x, q.p.y, q.p.z, q.size);
    axes.setXYZW(i, q.axis.x, q.axis.y, q.axis.z, q.flutter);
    tints.setXYZW(i, q.color.r, q.color.g, q.color.b, q.alpha * fade);
  });
  quad.instanceCount = pool.length;
  for (const a of [origins, axes, tints]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, pool.length * a.itemSize);
    a.needsUpdate = pool.length > 0;
  }
}

// A pulsing ring marks whoever is currently last.
export const danger = new T.Mesh(
  new T.RingGeometry(1.32, 1.56, 32).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    color: "#ff6a1f",
    transparent: true,
    depthWrite: false,
  }),
);
danger.renderOrder = 2;
danger.visible = false;

// The host's favourite gets a quieter lime ring.
export const favourite = new T.Mesh(
  new T.RingGeometry(1.34, 1.44, 32).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    color: "#ddff56",
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  }),
);
favourite.renderOrder = 2;
favourite.visible = false;

const seats = 240;
const cheer = { value: 0 };
function bobbing(material: T.MeshLambertMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.cheer = cheer;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float cheer;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 float beat=cheer*(6.+fract(instanceMatrix[3].x*7.3)*2.5)+instanceMatrix[3].z*2.1;
 transformed.y+=.24*abs(sin(beat));`,
      );
  };
  return material;
}
function person() {
  const shapes = [
    new T.CylinderGeometry(0.17, 0.29, 0.8, 6).translate(0, 0.52, 0),
    new T.BoxGeometry(0.11, 0.55, 0.11).rotateZ(-0.4).translate(0.33, 1.1, 0),
    new T.BoxGeometry(0.11, 0.55, 0.11).rotateZ(0.4).translate(-0.33, 1.1, 0),
  ];
  const position: number[] = [],
    normal: number[] = [];
  for (const g of shapes) {
    const flat = g.toNonIndexed();
    position.push(...flat.getAttribute("position").array);
    normal.push(...flat.getAttribute("normal").array);
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  out.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  return out;
}
const bodies = new T.InstancedMesh(
  person(),
  bobbing(new T.MeshLambertMaterial()),
  seats,
);
// Two dots for eyes, facing the riders coming down the hill.
function face() {
  const position: number[] = [],
    normal: number[] = [],
    color: number[] = [];
  for (const [g, shade] of [
    [new T.IcosahedronGeometry(0.23, 1), 1],
    // Hair or a cap, then a cheering mouth.
    [
      new T.SphereGeometry(0.255, 8, 4, 0, Math.PI * 2, 0, 1.25).translate(
        0,
        0.02,
        -0.02,
      ),
      0.22,
    ],
    [new T.BoxGeometry(0.1, 0.06, 0.04).translate(0, -0.085, 0.205), 0.1],
    [new T.BoxGeometry(0.05, 0.08, 0.04).translate(-0.085, 0.02, 0.21), 0.04],
    [new T.BoxGeometry(0.05, 0.08, 0.04).translate(0.085, 0.02, 0.21), 0.04],
  ] as const) {
    const flat = (g.index ? g.toNonIndexed() : g).translate(0, 1.18, 0);
    position.push(...flat.getAttribute("position").array);
    normal.push(...flat.getAttribute("normal").array);
    for (let i = 0; i < flat.getAttribute("position").count * 3; i++)
      color.push(shade);
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  out.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  out.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  return out;
}
const heads = new T.InstancedMesh(
  face(),
  bobbing(new T.MeshLambertMaterial({ vertexColors: true })),
  seats,
);
export const crowd = new T.Group();
crowd.add(bodies, heads);
for (const m of [bodies, heads]) m.frustumCulled = false;
export const crowded = (s: number) =>
  (s > -14 && s < 24) || (s > 856 && s < 932);
export function seatCrowd(ground: (s: number, x: number) => T.Vector3) {
  const shirts = [
    // Muted, so the three team colours stay the loudest thing on screen.
    "#c9757c",
    "#7296bd",
    "#cdb478",
    "#d5d9de",
    "#7db8a0",
    "#a48fc4",
  ];
  const skin = ["#f3c9a5", "#c98d62", "#8a5a3c", "#ffdcbf"];
  const m = new T.Matrix4(),
    color = new T.Color();
  let n = 0;
  for (let s = -12; s < 930 && n < seats; s += 1.45) {
    if (!crowded(s)) continue;
    for (const k of [-1, 1])
      for (const row of [6.35, 7.35]) {
        if (n >= seats || rand() < 0.16) continue;
        const p = ground(s + spread(0.4), k * (row + spread(0.18)));
        const size = 0.92 + rand() * 0.3;
        m.makeRotationY(spread(0.5)).scale(new T.Vector3(size, size, size));
        m.setPosition(p);
        bodies.setMatrixAt(n, m);
        heads.setMatrixAt(n, m);
        bodies.setColorAt(
          n,
          color.set(shirts[Math.floor(rand() * shirts.length)]),
        );
        heads.setColorAt(
          n++,
          color.set(skin[Math.floor(rand() * skin.length)]),
        );
      }
  }
  for (const mesh of [bodies, heads]) {
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }
}
export function crowdAt(s: number, seconds: number) {
  crowd.visible = s < 60 || s > 560;
  cheer.value = seconds;
}
