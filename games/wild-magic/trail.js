import * as T from "three";

// Sample backwards from the destination so the lights stay planted as the player moves.
export function trail(scene, texture) {
  const points = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(128 * 3), 3);
  points.setAttribute("position", positions);
  const lights = new T.Points(
    points,
    new T.PointsMaterial({
      map: texture,
      color: 0xffefbd,
      size: 0.56,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  lights.frustumCulled = false;
  const marker = new T.Mesh(
    new T.RingGeometry(0.39, 0.47, 32),
    new T.MeshBasicMaterial({
      color: 0xffecac,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  marker.rotation.x = -Math.PI / 2;
  scene.add(lights, marker);
  return (pos, path, time, reduced) => {
    const goal = path?.at(-1);
    const active = !!goal && Math.hypot(goal.x - pos.x, goal.z - pos.z) > 0.35;
    lights.visible = marker.visible = active;
    if (!active) return;
    marker.position.set(goal.x, 0.18, goal.z);
    marker.scale.setScalar(reduced ? 1 : 1 + 0.13 * Math.sin(time * 5));
    let offset = 0.8,
      count = 0;
    for (let i = path.length - 1; i >= 0; i--) {
      const a = path[i],
        b = i ? path[i - 1] : pos;
      const dx = b.x - a.x,
        dz = b.z - a.z,
        length = Math.hypot(dx, dz);
      for (; offset < length && count < positions.count; offset += 0.8) {
        if (!i && length - offset < 0.7) break;
        positions.setXYZ(
          count++,
          a.x + (dx * offset) / length,
          0.26,
          a.z + (dz * offset) / length,
        );
      }
      offset -= length;
    }
    points.setDrawRange(0, count);
    positions.needsUpdate = true;
  };
}
