import { tr } from "./lang.js";
import { discoveries } from "./discoveries.js";
import * as T from "three";
import { climates, forecast, stream } from "./seasons.js";
const { sin, cos, PI } = Math;
const mod = (n, span) => n - span * Math.floor(n / span);
// Integrate the gust analytically so a replay is independent of frame rate.
const drift = (t, phase) => t + 0.65 * (cos(phase) - cos(phase + t * 0.8));
export function weather(scene) {
  const dummy = new T.Object3D(),
    wind = new T.Vector4(),
    points = [],
    found = discoveries("wild-magic.weather.v1", climates.length);
  function cloud(geometry, count) {
    const m = new T.InstancedMesh(
      geometry,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      count,
    );
    m.frustumCulled = false;
    scene.add(m);
    return m;
  }
  const drops = cloud(new T.OctahedronGeometry(), 1200);
  const ripples = cloud(new T.RingGeometry(0.84, 1, 12), 120);
  ripples.material.forceSinglePass = true;
  const frustum = new T.Frustum(),
    projection = new T.Matrix4(),
    bounds = new T.Sphere();
  // Compact only after simulation: drop i determines ripple i, even if the
  // drop is behind the camera while its impact point is on screen.
  function compact(mesh, radius) {
    if (!mesh.visible) return;
    const attr = mesh.instanceMatrix,
      data = attr.array;
    bounds.radius = radius;
    let count = 0;
    for (let i = 0; i < mesh.count; i++) {
      bounds.center.fromArray(data, 16 * i + 12);
      if (!frustum.intersectsSphere(bounds)) continue;
      if (count !== i) data.copyWithin(count * 16, i * 16, i * 16 + 16);
      count++;
    }
    mesh.count = count;
    attr.clearUpdateRanges();
    if (count) attr.addUpdateRange(0, count * 16);
  }
  function cullPrecipitation(camera) {
    if (!drops.visible) return;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    compact(drops, 0.28);
    compact(ripples, 0.23);
  }
  const embers = cloud(new T.IcosahedronGeometry(1, 0), 180);
  // Avoid screen-filling streaks as particles pass the camera's near plane.
  drops.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
    #include <begin_vertex>
    float depth = -(modelViewMatrix * instanceMatrix[3]).z;
    transformed *= smoothstep(1.25,3.8,depth);`,
    );
  };
  const arc = new T.RingGeometry(2.58, 3.76, 64, 10, 0, PI);
  const bands = [
    0x9b77ff, 0x9653ff, 0x586bff, 0x5ddfff, 0x60f7b3, 0x87eb78, 0xffec68,
    0xffbc57, 0xff7170, 0xff9fa4, 0xffb1ab,
  ];
  const rgba = [];
  for (const [row, hex] of bands.entries()) {
    const color = new T.Color(hex);
    for (let column = 0; column <= 64; column++) {
      const edge = Math.min(1, row / 2, (10 - row) / 2);
      const foot = Math.min(1, column / 6, (64 - column) / 6);
      rgba.push(color.r, color.g, color.b, edge * foot);
    }
  }
  arc.setAttribute("color", new T.Float32BufferAttribute(rgba, 4));
  const rainbow = new T.Mesh(
    arc,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  );
  scene.add(rainbow);
  let seed,
    windStart,
    windPhase,
    event = -1,
    preview = false,
    age = 0,
    current,
    elapsed = 0;
  function reset(value) {
    seed = value;
    elapsed = 0;
    event = -1;
    current = forecast(seed, 0);
    const random = stream(seed, 3);
    const windRandom = stream(seed, 18);
    windPhase = windRandom() * 2 * PI;
    windStart = windRandom() * 2 * PI;
    points.length = 0;
    for (let i = 0; i < 1200; i++)
      points.push([random() * 24, random() * 24, random() * 10, random()]);
  }
  function activate(id, pos, angle, demonstration = false) {
    if (
      id !== current.spell ||
      !current.canCast ||
      (event === current.index && age < 1 && (!preview || demonstration))
    )
      return;
    const following =
      preview && event === current.index && age < 6 && !demonstration;
    event = current.index;
    if (!following) age = 0;
    preview = demonstration;
    if (!preview) found.add(event);
    if (following) return;
    rainbow.rotation.y = angle;
    rainbow.position.set(pos.x - 4 * sin(angle), 0.12, pos.z - 4 * cos(angle));
    embers.position.copy(pos);
  }
  function update(dt, pos, inside) {
    elapsed += dt;
    age += dt;
    current = forecast(seed, elapsed);
    const { index } = current;
    // Keep the forecast available for the player's spell during a preview.
    const clearing =
      event === 0 && index === 0
        ? T.MathUtils.smoothstep(age, 0, 1.35) *
          (1 - T.MathUtils.smoothstep(age, 5, 7))
        : 0;
    const intensity = current.intensity * (1 - clearing);
    const rain = index === 0,
      snow = index === 1;
    const amount = inside ? 0 : intensity;
    drops.visible = amount > 0.01;
    drops.count = rain ? 1200 : snow ? 660 : 360;
    ripples.count = ripples.instanceMatrix.count;
    drops.material.opacity = amount * (rain ? 0.52 : 0.87);
    drops.material.color.set(rain ? 0xc7eaff : snow ? 0xfaffff : 0xff9dc7);
    ripples.visible = rain && drops.visible;
    ripples.material.opacity = amount * 0.53;
    // Turn through the three clear seconds, even when no drops are drawn.
    const turn =
      Math.floor(elapsed / 18) + T.MathUtils.smoothstep(elapsed % 18, 15, 18);
    const bearing = windStart + turn * 2.4;
    const dx = cos(bearing),
      dz = sin(bearing);
    const gust = 1 + 0.52 * sin(windPhase + elapsed * 0.8);
    wind.set(dx, dz, gust, elapsed);
    if (drops.visible) {
      const rate = rain ? 2.4 : snow ? 0.8 : 1.2;
      const travel = rate * drift(elapsed, windPhase);
      const velocity = rate * gust;
      for (let i = 0; i < drops.count; i++) {
        const [u, v, w, k] = points[i];
        const speed = rain ? 13 + k * 3 : snow ? 1.35 + k : 1 + k;
        const y = mod(w - speed * elapsed, 10);
        const sway = rain ? 0 : sin(w + elapsed * 1.6) * 0.55;
        const x = pos.x + mod(u + travel * dx - sway * dz - pos.x, 24) - 12;
        const z = pos.z + mod(v + travel * dz + sway * dx - pos.z, 24) - 12;
        dummy.position.set(x, y, z);
        dummy.rotation.set(
          rain ? 0 : elapsed * 2 + u,
          rain ? -bearing : w + elapsed,
          rain ? Math.atan(velocity / speed) : sway,
        );
        if (rain) dummy.scale.set(0.016, 0.28, 0.016);
        else if (snow) dummy.scale.setScalar(0.024 + 0.035 * k);
        else dummy.scale.set(0.068, 0.034, 0.115);
        dummy.updateMatrix();
        drops.setMatrixAt(i, dummy.matrix);
        if (rain && i < ripples.count) {
          const a = 1 - y / 10;
          const impact = rate * drift(elapsed - (a * 10) / speed, windPhase);
          dummy.position.set(
            pos.x + mod(u + impact * dx - pos.x, 24) - 12,
            0.035,
            pos.z + mod(v + impact * dz - pos.z, 24) - 12,
          );
          dummy.rotation.set(-PI / 2, 0, 0);
          dummy.scale.setScalar(0.04 + 0.19 * a);
          dummy.updateMatrix();
          ripples.setMatrixAt(i, dummy.matrix);
        }
      }
      drops.instanceMatrix.needsUpdate = true;
      if (rain) ripples.instanceMatrix.needsUpdate = true;
    }
    const fade = Math.max(0, Math.min(1, age * 3, (7 - age) / 1.5));
    rainbow.visible = event === 0 && fade > 0;
    if (rainbow.visible) {
      rainbow.material.opacity = 0.9 * fade;
      rainbow.scale.y = 0.35 + 0.65 * T.MathUtils.smoothstep(age, 0, 0.85);
    }
    embers.visible = event > 0 && fade > 0;
    if (embers.visible) {
      const butterfly = event === 2;
      embers.material.color.set(butterfly ? 0xffec85 : 0xff812c);
      embers.material.opacity = fade;
      for (let i = 0; i < embers.count; i++) {
        const [a, b, h, k] = points[butterfly ? i >> 1 : i];
        if (butterfly) {
          const side = i % 2 ? 1 : -1;
          const radius = 1 + k * 3,
            theta = a + age * 0.8;
          dummy.position.set(
            cos(theta) * radius + side * 0.085,
            1.7 + sin(b + age * 2),
            sin(theta) * radius,
          );
          dummy.rotation.set(0, 0, side * sin(age * 17 + b));
          dummy.scale.set(0.104, 0.025, 0.135);
        } else {
          // Three staggered launches. Stretch each spark along its velocity.
          const t = mod(age, 2.2) - k * 0.32;
          const vy = 6 + 0.33 * h,
            speed = 1 + b * 0.082;
          const y = 0.2 + vy * t - 4.905 * t * t;
          dummy.position.set(cos(a) * speed * t, y, sin(a) * speed * t);
          dummy.rotation.set(
            0,
            PI / 2 - a,
            Math.atan2(vy - 9.81 * t, speed),
            "YXZ",
          );
          if (t < 0 || y <= 0) dummy.scale.setScalar(0);
          else
            dummy.scale.set(
              0.075 + Math.abs(vy - 9.81 * t) * 0.014,
              0.023,
              0.023,
            );
        }
        dummy.updateMatrix();
        embers.setMatrixAt(i, dummy.matrix);
      }
      embers.instanceMatrix.needsUpdate = true;
    }
    return clearing > 0 ? { ...current, intensity } : current;
  }
  return {
    wind,
    cullPrecipitation,
    reset,
    update,
    activate,
    refreshDiscoveries: found.refresh,
    entries: () =>
      climates.map(
        (c, i) =>
          tr(c.name) +
          " ＋ " +
          tr("焰泉日星森夢"[c.spell]) +
          "　" +
          tr(found.has(i) ? c.discovery : "未發現"),
      ),
    get text() {
      const spell = tr("焰泉日星森夢"[current.spell]);
      const countdown =
        current.secondsLeft <= 3 ? " · " + tr`${current.secondsLeft} 秒` : "";
      if (event === current.index && age < 6) {
        if (!preview)
          return tr(climates[event].discovery) + " ✦ " + found.size + "/3";
        if (current.canCast)
          return countdown
            ? tr`試試「${spell}」` + countdown
            : tr(climates[event].discovery) + " · " + tr`試試「${spell}」`;
      }
      if (!current.canCast)
        return tr`${current.secondsLeft} 秒後 · ${tr(current.upcoming)}`;
      return tr`${tr(current.name)}中 · 點「${spell}」` + countdown;
    },
  };
}
