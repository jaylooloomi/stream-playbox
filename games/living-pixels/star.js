import * as T from "three";
import { makeRandom } from "./night.js";

export function shootingStar(scene, button, audio) {
  const tail = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.5),
    new T.MeshBasicMaterial(),
    56,
  );
  scene.add(tail);
  tail.frustumCulled = false;
  const beacon = new T.Group();
  const bright = new T.MeshBasicMaterial({ color: 0xffffe9 });
  const bar = new T.BoxGeometry();
  for (const turn of [0, Math.PI / 2]) {
    const axis = new T.Mesh(bar, bright);
    axis.scale.set(0.14, 0.89, 0.12);
    axis.rotation.z = turn;
    beacon.add(axis);
  }
  beacon.rotation.x = -0.67;
  scene.add(beacon);
  const pose = new T.Object3D(),
    color = new T.Color();
  const points = Array.from({ length: 56 }, () => new T.Vector3());
  let at = 0,
    pausedAt = null,
    hit = null,
    left = false,
    high = 0,
    now = 0,
    quiet = false;
  function reset(seed, time) {
    const random = makeRandom(seed ^ 0x57a179);
    at = time + 1.5 + random() * 3.5;
    pausedAt = null;
    left = random() < 0.5;
    high = random() * 0.06;
    hit = null;
    button.hidden = true;
    tail.count = 0;
    beacon.visible = false;
  }
  function catchStar() {
    if (
      button.hidden ||
      button.disabled ||
      hit !== null ||
      now < at ||
      now >= at + 6
    )
      return;
    hit = now;
    button.hidden = true;
    audio.play("lamp");
  }
  // Resolve contact while the moving button is still under the pointer.
  button.onpointerdown = (event) => {
    if (event.button === 0) catchStar();
  };
  button.onclick = catchStar;
  function update(time, player, reduced, blocked, clean = false, finale = false) {
    now = time;
    quiet = reduced;
    // Pause only the incoming star. A caught star keeps its original lifetime.
    if (blocked && hit === null && time < at + 6 && pausedAt === null)
      pausedAt = time;
    if (!blocked && pausedAt !== null) {
      at += time - pausedAt;
      pausedAt = null;
    }
    const phase = (time - at) / 6;
    const falling = !quiet && phase >= 1 && phase < 1.22;
    const visible =
      phase >= 0 && (phase < 1 || falling) && hit === null && !blocked && !finale;
    if (button.disabled !== (falling || clean)) button.disabled = falling || clean;
    button.classList.toggle("falling", falling);
    if (button.hidden !== !visible) button.hidden = !visible;
    if (visible) {
      const t = Math.min(1, phase);
      // Use game time so opening a panel freezes the six one-second steps.
      const remaining = Math.ceil((1 - t) * 6);
      button.style.setProperty("--remaining", String(remaining / 6));
      const u = quiet ? 0.5 : left ? 1 - t : t;
      const drop = Math.max(0, (phase - 1) / 0.22);
      button.style.opacity = String(1 - drop);
      button.style.setProperty("--burst", String(1 + drop * 3));
      const y = quiet
        ? 35
        : 35 + high * 100 - 9 * Math.sin(Math.PI * t) + t * 5 + drop * 16;
      button.style.transform = `translate3d(${15 + 70 * u}vw, calc(${y}vh + var(--star-offset, 0px)), 0) translate(-50%, -50%)`;
      button.classList.toggle("left", left);
      button.classList.toggle("still", quiet);
    }
    tail.count = 0;
    beacon.visible = hit !== null && time - hit < 9;
    if (!beacon.visible) return;
    const age = time - hit;
    const fade = Math.min(1, 9 - age);
    beacon.position.copy(player);
    beacon.position.y += 3.24 + (quiet ? 0 : 0.13 * Math.sin(age * 4));
    beacon.scale.setScalar(fade);
    // Sample in world space so a stationary walker gains a small halo.
    if (!Number.isFinite(tail.userData.last) || tail.userData.last < hit) {
      points.forEach((p) => p.copy(player));
    }
    // Keep a similar trail length at 20 and 60 frames per second.
    let sampleTime = Math.max(hit, tail.userData.last ?? hit);
    while (time - sampleTime >= 1 / 30) {
      const sample = points
        .pop()
        .copy(points[0])
        .lerp(player, 1 / 30 / (time - sampleTime));
      points.unshift(sample);
      sampleTime += 1 / 30;
    }
    tail.userData.last = sampleTime;
    const n = quiet ? 6 : points.length;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const a = k * 12.57 + (quiet ? 0 : age * 4);
      const radius = quiet
        ? 0.8
        : 0.35 + k * 0.66 + Math.max(0, 1 - age) * 1.65;
      pose.position.copy(quiet ? player : points[i]);
      pose.position.x += Math.cos(a) * radius;
      pose.position.z += Math.sin(a) * radius;
      pose.position.y += quiet ? 1.1 : 1.15 + 0.68 * Math.sin(a * 1.5) + k;
      pose.scale.setScalar((0.25 - 0.12 * k) * fade);
      pose.updateMatrix();
      tail.setMatrixAt(i, pose.matrix);
      tail.setColorAt(i, color.set(i % 3 === 0 ? 0xffe383 : 0xaeffff));
    }
    tail.count = n;
    tail.instanceMatrix.needsUpdate = true;
    tail.instanceColor.needsUpdate = true;
  }
  return {
    reset,
    update,
    catchStar,
    get caught() {
      return hit !== null && now - hit < 2.35;
    },
  };
}
