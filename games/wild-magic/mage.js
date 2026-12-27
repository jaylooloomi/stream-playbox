import * as T from "three";

// Equal-length links in the sagittal plane, with a level shoe at touchdown.
const link = 0.285;
export function footPose(phase, speed, weight) {
  const distance = Math.max(1.15, speed / 3.1);
  const stance = 0.45 / distance;
  const swing = Math.max(0, (phase - stance) / (1 - stance));
  // Match the ground's relative velocity on both ends of the swing.
  // Faster strides need a steeper heel lift to keep the ankle within reach.
  const arc = Math.sin(Math.PI * swing);
  const travel = distance - 0.45;
  const height =
    0.178 * arc * (1 + Math.min(1.2, travel * 0.6) * (1 - arc)) * weight;
  const forward =
    weight *
    (phase <= stance
      ? 0.225 - phase * distance
      : -0.225 * Math.cos(Math.PI * swing) -
        (travel * Math.sin(2 * Math.PI * swing)) /
          (2 * Math.PI * (1 + 3 * arc * arc)));
  const down = 0.514 - height;
  const bend = Math.acos(Math.min(1, Math.hypot(down, forward) / (2 * link)));
  const hip = -Math.atan2(forward, down) - bend;
  return { hip, knee: 2 * bend, ankle: -hip - 2 * bend, forward };
}

// At most one contact per frame: dt is capped at 80ms in the game loop.
export function advanceStride(stride, dt, speed, glide) {
  const next = stride + dt * Math.min(3.1, speed / 1.15);
  const landed = Math.floor(next * 2) !== Math.floor(stride * 2);
  return {
    stride: next % 1,
    foot: landed && !glide && speed > 0.3 ? (next >= 1 ? -1 : 1) : 0,
  };
}

export function createMage(root, part, { gem, tube }) {
  const orb = new T.SphereGeometry(1, 16, 12);
  function joint(parent, x, y, z) {
    const group = new T.Group();
    parent.add(group);
    group.position.set(x, y, z);
    return group;
  }
  function fabric(parent, color, profile) {
    const geometry = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      32,
    );
    return part(parent, geometry, color, 0, 0, 0, 1);
  }
  const gold = new T.MeshStandardMaterial({
    color: 0xfcbf52,
    metalness: 0.35,
    roughness: 0.36,
  });
  const coat = 0x383068,
    trim = 0x633dac,
    leather = 0x452039;
  const torso = joint(root, 0, 0.68, 0),
    head = joint(torso, 0, 0.84, 0);
  const skirt = fabric(torso, coat, [
    [0.02, -0.22],
    [0.45, -0.22],
    [0.43, -0.12],
    [0.27, 0.16],
    [0.32, 0.49],
    [0.16, 0.62],
    [0, 0.62],
  ]);
  part(torso, tube, gold, 0, -0.19, 0, 0.45, 0.044);
  part(torso, tube, leather, 0, 0.1, 0, 0.306, 0.096);
  part(torso, orb, 0xbc4053, 0, 0.56, 0, 0.39, 0.116, 0.35);
  part(head, orb, 0xffc797, 0, 0, 0, 0.314, 0.345, 0.325);
  part(head, orb, 0x5b302b, 0, 0.012, -0.105, 0.353, 0.36, 0.315);
  const eyes = [];
  for (const side of [-1, 1]) {
    eyes.push(
      part(
        head,
        orb,
        0x1c1830,
        side * 0.124,
        -0.023,
        0.304,
        0.032,
        0.056,
        0.023,
      ),
    );
    part(head, orb, 0x713731, side * 0.29, -0.01, 0.082, 0.078, 0.22, 0.116);
  }
  const smile = part(
    head,
    new T.TorusGeometry(0.062, 0.011, 5, 12, 1.75),
    0x732f32,
    0,
    -0.068,
    0.306,
    1,
  );
  smile.rotation.z = 1.5 * Math.PI - 0.875;
  smile.rotation.x = 0.28;
  const hat = joint(head, 0, 0.178, 0);
  fabric(hat, coat, [
    [0, -0.044],
    [0.69, -0.012],
    [0.76, 0.05],
    [0.72, 0.075],
    [0.46, 0.044],
    [0.42, 0.1],
    [0, 0.11],
  ]);
  fabric(hat, trim, [
    [0.45, 0.075],
    [0.39, 0.17],
    [0.32, 0.37],
    [0.205, 0.59],
    [0.105, 0.78],
    [0.012, 0.96],
  ]);
  part(hat, tube, gold, 0, 0.15, 0, 0.42, 0.087);
  part(hat, gem, gold, 0, 0.19, 0.439, 0.091, 0.137, 0.05);
  const scarf = joint(torso, 0.12, 0.53, -0.27);
  const ribbon = part(
    scarf,
    new T.BoxGeometry(0.16, 0.66, 0.047),
    0xd34546,
    0,
    -0.29,
    0,
    1,
  );
  const limbs = [];
  for (const side of [-1, 1]) {
    const hip = joint(root, side * 0.174, 0.61, 0),
      knee = joint(hip, 0, -link, 0),
      ankle = joint(knee, 0, -link, 0);
    part(hip, orb, coat, 0, -0.125, 0, 0.107, 0.19, 0.105);
    part(knee, tube, leather, 0, -0.135, 0, 0.099, 0.29);
    part(ankle, orb, leather, 0, 0, 0.054, 0.123, 0.108, 0.184);
    const arm = joint(torso, side * 0.305, 0.454, 0);
    part(arm, orb, trim, 0, -0.17, 0, 0.139, 0.244, 0.14);
    part(arm, tube, gold, 0, -0.32, 0, 0.138, 0.049);
    part(arm, orb, leather, 0, -0.414, 0.032, 0.107, 0.127, 0.105);
    limbs.push({ hip, knee, ankle, arm, side });
  }
  const grip = joint(limbs[1].arm, 0, -0.415, 0.082);
  const staff = joint(grip, 0, 0.155, 0);
  part(staff, tube, 0x753f2f, 0, 0, 0, 0.037, 1.55);
  for (const y of [-0.73, 0.72]) part(staff, tube, gold, 0, y, 0, 0.066, 0.123);
  const jewel = part(
    staff,
    gem,
    new T.MeshBasicMaterial({ color: 0xffeda4 }),
    0,
    0.943,
    0,
    0.112,
    0.225,
  );
  const flash = new T.PointLight(0xffeda4, 0, 4);
  staff.add(flash);
  flash.position.y = 0.95;
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  let stride = 0,
    weight = 0;
  function pose(dt, time, speed, age, color, glide) {
    const { sin, cos, PI } = Math;
    const pulse = age < 0.8 ? sin((PI * age) / 0.8) : 0;
    weight = T.MathUtils.damp(
      weight,
      glide ? 0 : Math.min(1, speed / 3),
      12,
      dt,
    );
    const step = advanceStride(stride, dt, speed, glide);
    stride = step.stride;
    const cycle = stride * 2 * PI;
    torso.position.y =
      0.68 + 0.014 * sin(time * 3) + 0.065 * weight * Math.abs(cos(cycle));
    torso.rotation.x = 0.105 * weight - 0.14 * pulse;
    torso.rotation.y = 0.11 * weight * sin(cycle);
    head.rotation.y = -torso.rotation.y;
    head.rotation.x = -0.21 - torso.rotation.x - 0.12 * pulse;
    hat.rotation.x = -0.14;
    const blink = Math.abs((time % 4.7) - 3.9);
    for (const eye of eyes)
      eye.scale.y =
        0.056 * (0.09 + 0.91 * T.MathUtils.smoothstep(blink, 0, 0.09));
    hat.rotation.z = 0.115 + 0.039 * sin(2 * cycle) * weight;
    skirt.rotation.z = 0.05 * weight * sin(cycle);
    scarf.rotation.x = 0.43 + 0.75 * weight + 0.13 * sin(time * 7);
    ribbon.rotation.z = 0.16 * sin(time * 5);
    for (const { hip, knee, ankle, arm, side } of limbs) {
      const foot = footPose(
        (stride + (side === 1 ? 0.5 : 0)) % 1,
        speed,
        weight,
      );
      hip.rotation.x = foot.hip;
      knee.rotation.x = foot.knee;
      ankle.rotation.x = foot.ankle;
      const swing = -foot.forward / 0.225;
      arm.rotation.z = side * (0.24 + 0.15 * weight + 0.21 * pulse);
      arm.rotation.x = -0.42 * swing - (side === 1 ? 0.47 + 1.35 * pulse : 0);
    }
    grip.rotation.x = -limbs[1].arm.rotation.x - 0.14 + 0.88 * pulse;
    grip.rotation.z = -0.57 - 0.12 * weight;
    smile.scale.x = 1 + 0.28 * pulse;
    jewel.material.color.set(color);
    flash.color.set(color);
    flash.intensity = 14 * pulse;
    jewel.rotation.y = time * 3;
    return step.foot;
  }
  const crown = starCrown();
  hat.add(crown);
  return { pose, jewel, crown };
}

// Ten gold peaks, each capped by a four-point star. Share one draw call.
function starCrown() {
  const vertices = [],
    colors = [];
  function face(a, b, c, hex) {
    vertices.push(...a, ...b, ...c);
    const color = new T.Color(hex).toArray();
    colors.push(...color, ...color, ...color);
  }
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5;
    function point(turn, y, r = 0.47) {
      const a = angle + turn;
      return [r * Math.sin(a), y, r * Math.cos(a)];
    }
    const h = i % 2 ? 0.39 : 0.51;
    const tip = point(0, h, 0.53);
    const root = point(0, 0.15, 0.46);
    for (const side of [-1, 1]) {
      const edge = point((side * Math.PI) / 10, 0.25);
      face(root, edge, tip, side === 1 ? 0xffcf54 : 0xd77b1c);
      face(root, edge, point((side * Math.PI) / 10, 0.15, 0.46), 0xffdf83);
    }
    for (let j = 0; j < 4; j++) {
      const ray = (k, r) =>
        point(
          Math.cos((k * Math.PI) / 2) * r * 1.7,
          h + 0.035 + Math.sin((k * Math.PI) / 2) * r,
          0.54,
        );
      face(ray(j, 0.104), ray(j + 0.5, 0.032), ray(j - 0.5, 0.032), 0xffface);
      face(ray(j, 0), ray(j + 0.5, 0.032), ray(j - 0.5, 0.032), 0xffface);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  mesh.visible = false;
  return mesh;
}
