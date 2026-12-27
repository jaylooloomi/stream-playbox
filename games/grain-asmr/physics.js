import R from '@dimforge/rapier3d-compat';

export const dt = 1 / 90;
export async function initPhysics() {
  await R.init();
}

export function makeTray() {
  const world = new R.World({ x: 0, y: 0, z: -26 });
  world.timestep = dt;
  world.numSolverIterations = 3;
  const fixed = (x, y, z, w, h, d) =>
    world.createCollider(
      R.ColliderDesc.cuboid(w, h, d).setTranslation(x, y, z).setFriction(0.52),
    );
  fixed(0, 0, -0.2, 5, 5, 0.2);
  for (const s of [-1, 1]) {
    fixed(s * 4.12, 0, 2, 0.1, 5, 3);
    fixed(0, s * 4.22, 2, 5, 0.1, 3);
  }
  const tips = [-1, 1].map((s) => {
    const body = world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased()
        .setCcdEnabled(true)
        .setTranslation(s * 0.4, 0, 1),
    );
    // Local -Y follows the wood from its rounded tip toward the handle.
    world.createCollider(
      R.ColliderDesc.capsule(1.78, 0.046)
        .setTranslation(0, -1.78, 0)
        .setFriction(0.54),
      body,
    );
    return body;
  });
  function add(k, [x, y, z], position, angle) {
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(...position)
        .setRotation({
          x: 0,
          y: 0,
          z: Math.sin(angle / 2),
          w: Math.cos(angle / 2),
        })
        .setLinearDamping(1.65)
        .setAngularDamping(4)
        .setCcdEnabled(true),
    );
    body.userData = k;
    const r = Math.min(x, y, z) * 0.76;
    const shape =
      k === 1 || k === 2
        ? R.ColliderDesc.roundCuboid(x - r, y - r, z - r, r)
        : R.ColliderDesc.capsule(x - y, y).setRotation({
            x: 0,
            y: 0,
            z: Math.SQRT1_2,
            w: Math.SQRT1_2,
          });
    world.createCollider(
      shape
        .setFriction(0.46)
        .setRestitution(0.09)
        .setDensity(k === 1 ? 1.2 : 1),
      body,
    );
    return body;
  }
  return { world, tips, add };
}

// A tray owns a fixed set of rigid bodies until reset. Register the initial
// handles once. Nothing can spawn, tear, or remove a body during a step
// (even crushed grains are just disabled). Keep Rapier's complete solver,
// including CCD and the sound event queue, without refreshing soft-body
// and joint maps for every grain at 90 Hz.
export function stepTray(tray, events) {
  const w = tray.world;
  if (!tray.registered) {
    w.step(events);
    tray.registered = true;
    return;
  }
  w.physicsPipeline.step(
    w.gravity,
    w.integrationParameters,
    w.islands,
    w.broadPhase,
    w.narrowPhase,
    w.bodies,
    w.colliders,
    w.softBodies,
    w.impulseJoints,
    w.multibodyJoints,
    w.ccdSolver,
    events,
  );
}

// Capsules never quite stop rolling on a flat plane: the solver keeps feeding
// them a few hundredths of a unit per second. Give a slow grain the rolling
// resistance a real one has, and hand its normal damping back once something
// moves it. Never call body.sleep() here: it drops the resting contacts and
// the grain sinks through the table.
export function settle(tray, particles) {
  tray.beat = (tray.beat ?? 0) + 1;
  for (let i = tray.beat % 3; i < particles.length; i += 3) {
    const p = particles[i],
      b = p.body;
    if (p.broken || b.isSleeping()) continue;
    const v = b.linvel();
    const calm =
      !tray.returning && v.x * v.x + v.y * v.y + v.z * v.z < 0.02;
    if (calm === (p.calm ?? false)) continue;
    p.calm = calm;
    b.setLinearDamping(calm ? 14 : 1.65);
    b.setAngularDamping(calm ? 60 : 4);
  }
}

export function scoreGrain(kind, x, y) {
  if (Math.hypot(Math.abs(x) - 2.04, y + 2.14) > 1.82) return 0;
  return (kind === 0) === x < 0 ? 2 : -1;
}

// A closed grip constrains the selected bodies until the fingers open.
export function setCarried(body, on) {
  body.setBodyType(
    on ? R.RigidBodyType.KinematicPositionBased : R.RigidBodyType.Dynamic,
    true,
  );
}

// Resolve residual overlap against both full capsules after the solver.
export function separateSticks(tray, particles, cursor) {
  const rods = (tray.rods ??= tray.tips.map((b) => b.collider(0)));
  for (const p of particles) {
    if (p.broken) continue;
    // Reuse the last solver sample for drawing. Sleeping grains still
    // participate in both capsule tests, even if their pose didn't change.
    const pos = (p.center ??= { x: 0, y: 0, z: 0 });
    const asleep = p.body.isSleeping();
    if (!p.asleep || !asleep) {
      p.body.translation(pos);
      p.poseDirty = true;
    }
    p.asleep = asleep;
    const dy = cursor.y - pos.y;
    if (
      dy < -0.35 ||
      dy > 3.95 ||
      cursor.z + dy * 0.32 > pos.z + 0.42 ||
      Math.abs(pos.x - cursor.x) > cursor.gap + 0.45 + Math.abs(dy) * 0.45
    )
      continue;
    const grain = p.body.collider(0);
    for (let i = 0; i < 20; i++) {
      let touching = false;
      for (const rod of rods) {
        const hit = rod.contactCollider(grain, 0);
        if (!hit || hit.distance >= 0) continue;
        const n = hit.normal1;
        const d = 0.001 - hit.distance;
        const floor = Math.min(...p.size);
        // The table blocks downward correction. Slide along the table
        // instead. Stay on the original side of the tip when pinched.
        if (i >= 5) {
          const slide = Math.max(0.035, d);
          const nextY = pos.y + (dy > 0 ? -slide : slide);
          if (Math.abs(cursor.y) > 3.8) pos.y -= Math.sign(cursor.y) * slide;
          else if (Math.abs(nextY) <= 4.12 - p.size[0]) pos.y = nextY;
          else pos.x += n.x < 0 ? -slide : slide;
        } else if (pos.z + n.z * d < floor) {
          const slide = d / Math.max(0.25, Math.hypot(n.x, n.y));
          pos.x += n.x * slide;
          pos.y += n.y * slide;
          pos.z = floor;
        } else {
          pos.x += n.x * d;
          pos.y += n.y * d;
          pos.z += n.z * d;
        }
        pos.x = Math.max(-4.02 + p.size[0], Math.min(4.02 - p.size[0], pos.x));
        pos.y = Math.max(-4.12 + p.size[0], Math.min(4.12 - p.size[0], pos.y));
        p.body.setTranslation(pos, true);
        tray.world.propagateModifiedBodyPositionsToColliders();
        p.asleep = false;
        p.poseDirty = true;
        touching = true;
      }
      if (!touching) break;
    }
  }
}
