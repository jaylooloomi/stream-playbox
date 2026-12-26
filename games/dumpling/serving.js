import * as T from "three";
import { contact } from "./food.js";

// All props are made once and kept outside the playable meshes.
export function tableSetting(scene) {
  const root = new T.Group();
  scene.add(root);
  root.visible = false;
  const bowl = new T.Group(),
    sticks = new T.Group();
  root.add(bowl, sticks);
  const ceramic = new T.MeshStandardMaterial({
    color: 0xffefca,
    roughness: 0.25,
  });
  const gold = new T.MeshStandardMaterial({
    color: 0xe7b35d,
    roughness: 0.32,
    metalness: 0.32,
  });
  const wood = new T.MeshStandardMaterial({ color: 0x572314, roughness: 0.33 });
  function piece(group, geometry, material, x, y, z) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  }
  const profile = [
    [0, 0.01],
    [0.71, 0.01],
    [0.79, 0.045],
    [1.04, 0.45],
    [1.045, 0.49],
    [0.986, 0.49],
    [0.751, 0.127],
    [0, 0.127],
  ];
  piece(
    bowl,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      72,
    ),
    ceramic,
    0,
    0,
    0,
  );
  piece(
    bowl,
    new T.TorusGeometry(1.015, 0.021, 8, 72),
    gold,
    0,
    0.492,
    0,
  ).rotation.x = Math.PI / 2;
  piece(
    bowl,
    new T.CylinderGeometry(0.907, 0.762, 0.22, 72),
    new T.MeshStandardMaterial({ color: 0x461509, roughness: 0.18 }),
    0,
    0.239,
    0,
  );
  const glaze = new T.MeshStandardMaterial({
    color: 0xc1390d,
    roughness: 0.15,
  });
  const drop = new T.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      r = 0.44 + 0.33 * Math.sin(i * 79),
      s = 0.025 + 0.045 * (1 + Math.cos(i * 19));
    piece(bowl, drop, glaze, r * Math.cos(a), 0.35, r * Math.sin(a)).scale.set(
      s,
      0.012,
      s,
    );
  }
  const ginger = new T.MeshStandardMaterial({
    color: 0xffda88,
    roughness: 0.28,
  });
  for (let i = 0; i < 9; i++) {
    const a = i * 4.8;
    const curve = new T.QuadraticBezierCurve3(
      new T.Vector3(-0.48, 0.01, 0.09 * Math.cos(a)),
      new T.Vector3(0, 0.1, 0.06),
      new T.Vector3(0.45, 0.01, -0.09),
    );
    const strand = piece(
      bowl,
      new T.TubeGeometry(curve, 10, 0.022, 5),
      ginger,
      0.14 * Math.sin(a),
      0.34 + i * 0.008,
      0.21 * Math.cos(a),
    );
    strand.rotation.y = 0.53 + 0.64 * Math.sin(a * 3);
  }
  const shadow = contact(bowl);
  shadow.position.y = 0.012;
  shadow.scale.set(1.32, 1.32, 1);
  for (const side of [-1, 1]) {
    const shaft = new T.Group();
    sticks.add(shaft);
    shaft.position.x = side * 0.155;
    shaft.position.y = 0.08;
    shaft.rotation.y = side * 0.019;
    const rod = piece(
      shaft,
      new T.CylinderGeometry(0.093, 0.038, 5.6, 12),
      wood,
      0,
      0.15,
      0,
    );
    rod.rotation.x = Math.PI / 2;
    for (const z of [1.88, 1.97, 2.66])
      piece(
        shaft,
        new T.CylinderGeometry(0.096, 0.096, 0.041, 12),
        gold,
        0,
        0.15,
        z,
      ).rotation.x = Math.PI / 2;
  }
  piece(
    sticks,
    new T.CylinderGeometry(0.14, 0.14, 0.94, 16),
    ceramic,
    0,
    0.07,
    -1.47,
  ).rotation.z = Math.PI / 2;
  return {
    root,
    arrange(portrait, wide, aspect) {
      if (portrait || aspect < 1.28) {
        bowl.position.set(-2.08, 0, -6.22);
        sticks.position.set(1.73, 0, -6.21);
        sticks.rotation.y = 1.47;
        sticks.scale.setScalar(0.82);
      } else {
        bowl.position.set(wide ? 1.3 : -5.2, 0, wide ? -3.45 : -0.5);
        sticks.position.set(wide ? 4.35 : 4.89, 0, wide ? -3.5 : 0.38);
        sticks.rotation.y = wide ? 1.43 : -0.19;
        sticks.scale.setScalar(wide ? 0.56 : 1);
      }
    },
  };
}

// A small camera-facing density field over each serving. Fade the trails
// away after delivery so an unattended score screen can stop rendering.
export function steam(plate, servings) {
  const clock = { value: 0 },
    strength = { value: 0 };
  const geometry = new T.PlaneGeometry(1.8, 2.6);
  const plumes = servings.map((item, i) => {
    const shader = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock, strength, seed: { value: 2.17 * i } },
      vertexShader: `varying vec2 v;
   void main(){
    v=uv;
    vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy;
    gl_Position=projectionMatrix*p;
   }`,
      fragmentShader: `varying vec2 v;
   uniform float clock,strength,seed;
   void main(){
    float h=v.y;
    float t=clock+seed;
    float a=0.;
    for(int j=0;j<3;j++){
      float k=float(j);
      float phase=h*6.-t*2.+k*2.1;
      float x=v.x-.5+(k-1.)*.102+.085*sin(phase)+.06*h*sin(12.*h-t*2.7+k);
      float width=.037+.105*h;
      a+=exp(-x*x/(width*width))*(.53+.45*sin(phase*1.6-k));
    }
    float envelope=smoothstep(0.,.18,h)*(1.-smoothstep(.25,1.,h));
    gl_FragColor=vec4(1.,.963,.87,.145*strength*a*envelope);
   }`,
    });
    const m = new T.Mesh(geometry, shader);
    plate.add(m);
    m.position.copy(item.position);
    m.position.y += 1.86;
    return m;
  });
  return (time) => {
    clock.value = time;
    strength.value =
      T.MathUtils.smoothstep(time, 0, 0.65) *
      (1 - T.MathUtils.smoothstep(time, 2, 6));
    for (const m of plumes) m.visible = strength.value > 0;
  };
}

// Rest toasted sesame on the actual upper surface, including short folds.
// The same instance buffer serves each plated batch.
export function sesame(parent) {
  const seeds = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 6),
    new T.MeshStandardMaterial({ roughness: 0.48 }),
    12,
  );
  parent.add(seeds);
  seeds.castShadow = true;
  const seed = new T.Object3D(),
    normal = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    tint = new T.Color();
  return (spec) => {
    seeds.visible = !!spec.round;
    if (!seeds.visible) return;
    const p = parent.geometry.attributes.position;
    const n = parent.geometry.attributes.normal;
    const { widthSegments, heightSegments } = parent.geometry.parameters;
    for (let i = 0; i < 12; i++) {
      const row = Math.round(
        heightSegments *
          ((spec.rolled ? 0.78 : 0.84) + (0.115 * ((i * 13) % 11)) / 10),
      );
      const col = Math.floor(widthSegments * ((i * 0.382 + spec.seed) % 1));
      const idx = row * (widthSegments + 1) + col;
      normal.fromBufferAttribute(n, idx);
      if (normal.y < 0) normal.negate();
      seed.position.fromBufferAttribute(p, idx).addScaledVector(normal, 0.013);
      seed.quaternion.setFromUnitVectors(up, normal);
      seed.rotateY(i * 1.41);
      seed.scale.set(0.025, 0.015, 0.053);
      seed.updateMatrix();
      seeds.setMatrixAt(i, seed.matrix);
      const dark = spec.flavor !== 5 && i % 3 === 0;
      seeds.setColorAt(i, tint.setHex(dark ? 0x38241a : 0xffdfa1));
    }
    seeds.instanceMatrix.needsUpdate = seeds.instanceColor.needsUpdate = true;
    seeds.computeBoundingSphere();
  };
}
export function blossoms(plate) {
  const flowers = new T.Group();
  plate.add(flowers);
  const petal = new T.SphereGeometry(1, 12, 8);
  const part = new T.InstancedMesh(
    petal,
    new T.MeshStandardMaterial({ roughness: 0.34 }),
    48,
  );
  const obj = new T.Object3D(),
    color = new T.Color();
  part.count = 0;
  part.castShadow = true;
  flowers.add(part);
  function add(x, z, h, rotation, l, w, rise, tint) {
    obj.position.set(x, h, z);
    obj.rotation.set(0, -rotation, 0);
    obj.scale.set(l, rise, w);
    obj.updateMatrix();
    part.setMatrixAt(part.count, obj.matrix);
    part.setColorAt(part.count++, color.setHex(tint));
  }
  for (const side of [-1, 1]) {
    for (const j of [-1, 1]) {
      const x = side * (j > 0 ? 2.19 : 2.29),
        z = j * 0.195;
      add(
        x - 0.08 * side,
        z * 2.25,
        0.666,
        side * j * 0.84,
        0.27,
        0.088,
        0.035,
        0x6ea52c,
      );
      add(
        x + 0.11 * side,
        z * 1.87,
        0.668,
        side * j * 1.71,
        0.23,
        0.078,
        0.04,
        0x39702b,
      );
      for (let k = 0; k < 5; k++) {
        const a = (k * 2 * Math.PI) / 5 + j;
        add(
          x + 0.119 * Math.cos(a),
          z + 0.119 * Math.sin(a),
          0.69,
          a,
          0.115,
          0.08,
          0.066,
          j === 1 ? 0xff7731 : 0xffeee0,
        );
      }
      add(x, z, 0.747, 0, 0.076, 0.076, 0.05, 0xffcb33);
    }
  }
  return flowers;
}
