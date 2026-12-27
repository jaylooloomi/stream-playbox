// Browser probe appended only by playtest.py. No module imports this in production.
window.dense = () => {
  renderer.setAnimationLoop(null);
  seed = 719;
  changeMode("play");
  const original = tray;
  const previous = new Float64Array(particles.length * 6);
  const rows = [];
  const failures = [];
  const contacts = { carried: 0, loose: 0, deepest: {} };
  const rods = tray.tips.map((b) => b.collider(0));
  const grains = new Map(particles.map((p) => [p, p.body.collider(0)]));
  let steps = 0,
    crossings = 0,
    lifted = 0,
    misses = 0,
    peakSpeed = 0;
  // Step the real handler and physics without a countdown or a new board.
  // Every attempt starts at a different grain, sweeping to a bowl in one event.
  canvas.setPointerCapture = () => {};
  const send = (name, x, y) =>
    canvas.dispatchEvent(
      new PointerEvent("pointer" + name, {
        pointerId: 71,
        buttons: name === "up" ? 0 : 1,
        clientX: (0.5 + x / (2 * camera.right)) * innerWidth,
        clientY: (0.5 - y / (2 * camera.top)) * innerHeight,
      }),
    );
  for (let i = 0; i < 105; i++) advance();
  function sample(first) {
    const tips = tray.tips.map((b) => b.translation());
    for (const tip of tray.tips) {
      const v = tip.linvel();
      peakSpeed = Math.max(peakSpeed, Math.hypot(v.x, v.y, v.z));
    }
    let j = 0;
    for (const p of particles) {
      const q = p.body.translation();
      if (!Number.isFinite(q.x + q.y + q.z) || q.z < 0)
        throw Error("Invalid grain");
      for (const tip of tips) {
        const x = tip.x - q.x,
          y = tip.y - q.y,
          z = tip.z - q.z;
        const a = previous[j],
          b = previous[j + 1],
          c = previous[j + 2];
        // Query both full rod capsules against the actual rotated colliders.
        // Exclude only pairs outside the rod length plus a grain radius.
        if (x * x + y * y + z * z < 16 && z < 0.4 && y > -0.4) {
          const hit = rods[(j / 3) % 2].contactCollider(grains.get(p), 0);
          if (hit && hit.distance < 0) {
            const key = grip?.items.includes(p) ? "carried" : "loose";
            contacts[key]++;
            const depth = -hit.distance;
            if (depth > (contacts.deepest[key]?.depth ?? 0))
              contacts.deepest[key] = {
                depth,
                step: steps,
                attempt: rows.length + 1,
                x,
                y,
                z,
                size: p.size,
                age: grip?.age,
              };
          }
        }
        if (!first && a * x + b * y + c * z < 0) {
          const dx = x - a,
            dy = y - b,
            dz = z - c;
          const t = clamp(
            -(a * dx + b * dy + c * dz) / (dx * dx + dy * dy + dz * dz),
          );
          if (Math.hypot(a + t * dx, b + t * dy, c + t * dz) < 0.025) {
            crossings++;
            failures.push({
              step: steps,
              index: rows.length + 1,
              carried: !!grip?.items.includes(p),
              from: [a, b, c],
              to: [x, y, z],
              tip,
              grain: q,
            });
          }
        }
        previous[j++] = x;
        previous[j++] = y;
        previous[j++] = z;
      }
    }
  }
  sample(true);
  const used = new Set();
  for (let index = 0; index < 200; index++) {
    const target =
      particles.find(
        (p) =>
          !used.has(p) && p.k === index % 2 && p.body.translation().y > 0.05,
      ) || particles.find((p) => !used.has(p) && p.body.translation().y > 0.05);
    if (!target) throw Error("Ran out of unpicked grains");
    used.add(target);
    const q = target.body.translation();
    const destX = (target.k ? 1 : -1) * (1.5 + (index % 9) * 0.135),
      destY = -1.5 - (index % 11) * 0.13;
    const lastCross = crossings,
      first = steps;
    send("down", q.x, q.y);
    send("move", destX, destY);
    send("up", destX, destY);
    let picked = false;
    while (drag || releaseSteps) {
      if (++steps - first > 260) throw Error("Stalled stroke");
      advance();
      sample(false);
      const g = target.body.translation();
      if (
        grip?.items.includes(target) &&
        g.z > 0.3 &&
        Math.hypot(g.x - cursor.x, g.y - cursor.y) < 0.19
      )
        picked = true;
    }
    if (picked) lifted++;
    else misses++;
    rows.push([
      index + 1,
      target.k,
      steps - first,
      Number(picked),
      crossings - lastCross,
    ]);
  }
  if (original !== tray) throw Error("Unexpected reset");
  return {
    summary: {
      attempts: rows.length,
      lifted,
      misses,
      crossings,
      steps,
      peakSpeed,
      grains: particles.length,
      contacts,
    },
    failures,
    columns: ["attempt", "kind", "steps", "lift", "crossings"],
    rows,
  };
};
