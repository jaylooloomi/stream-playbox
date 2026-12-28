import * as T from "three";

const life = 0.75;
// One burst: flour skids outward along the board, slows in the air and settles.
// Positions depend only on age, so a dropped frame never changes the shape.
export function flight(speed, age) {
  const travel = (1 - Math.exp(-5 * age)) / 5;
  return {
    out: speed.out * travel,
    up: Math.max(0, speed.up * travel - 0.5 * age * age),
    fade: Math.max(0, 1 - age / life) ** 1.5,
  };
}
// Dough springs back after a press. Volume is kept as the height dips.
export function bounce(age, strength) {
  const y = 1 - strength * Math.exp(-7 * age) * Math.cos(24 * age);
  return { y, side: 1 / Math.sqrt(y) };
}

export function flourPuff(scene, count = 72) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.35, "#fff7");
  grad.addColorStop(1, "#fff0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false,
    }),
    count,
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  // Bunch the flour into uneven wisps. An even spiral reads as a halo.
  const grains = Array.from({ length: count }, (_, i) => ({
    angle: i * 2.39996 + 0.9 * Math.sin(i * 2.39996 * 3 + 1) + 0.3 * Math.sin(i * 7.1),
    from: 0.62 + 0.5 * ((i * 0.533) % 1),
    out: 1.6 + 4.4 * ((i * 0.618) % 1),
    up: 0.5 + 3.2 * ((i * 0.377) % 1) ** 2,
    // A few broad clouds between many fine specks.
    size: i % 3 ? 0.03 + 0.045 * ((i * 0.271) % 1) : 0.5 + 0.45 * ((i * 0.731) % 1),
  }));
  const o = new T.Object3D();
  let age = life, power = 1, radius = 1;
  return {
    mesh,
    get active() { return age < life; },
    get age() { return age; },
    burst(position, amount, from = 1) {
      mesh.position.copy(position);
      age = 0;
      power = amount;
      radius = from;
    },
    stop() { age = life; mesh.visible = false; },
    // A suspended table gets its airborne flour back exactly as it was.
    save: () => ({ age, power, radius, position: mesh.position.clone() }),
    restore(saved) {
      ({ age, power, radius } = saved);
      mesh.position.copy(saved.position);
      mesh.visible = age < life;
    },
    update(dt, camera) {
      if (age >= life) return;
      age += dt;
      mesh.visible = age < life;
      if (!mesh.visible) return;
      o.quaternion.copy(camera.quaternion);
      grains.forEach((g, i) => {
        const { out, up, fade } = flight(g, age);
        const r = radius * g.from + out * power;
        o.position.set(r * Math.cos(g.angle), up * power, 0.86 * r * Math.sin(g.angle));
        // Shrinking stands in for a per-particle opacity.
        o.scale.setScalar(g.size * power * (i % 3 ? fade : (0.6 + 1.6 * age) * fade));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.material.opacity = 0.42 * Math.max(0, 1 - age / life);
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
