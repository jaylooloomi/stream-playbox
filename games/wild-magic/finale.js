import * as T from "three";
import { beaconMaterial } from "./crystal.js";
import { stream } from "./seasons.js";

export const finaleLength = 15;
const bursts = 9,
  sparks = 46,
  gap = 1.25;
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);

// Rise over the valley, hold through the fireworks, then return smoothly.
export function finaleShot(age) {
  return age >= 0 && age < finaleLength
    ? smooth(0.6, 3.4, age) * (1 - smooth(11.5, finaleLength, age))
    : 0;
}
// Seconds since a burst opened, or null while it is not visible.
export function burstAge(age, index) {
  const t = age - 2.2 - index * gap;
  return t >= 0 && t < 2.1 ? t : null;
}

export function valleyFinale(scene, gem, tube) {
  const random = stream(6, 91);
  const beams = Array.from({ length: 8 }, () => {
    const beam = new T.Mesh(tube, beaconMaterial(0xffffff));
    beam.visible = false;
    scene.add(beam);
    return beam;
  });
  const fire = new T.InstancedMesh(
    gem,
    new T.MeshBasicMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
    bursts * sparks,
  );
  fire.frustumCulled = false;
  fire.visible = false;
  scene.add(fire);
  const directions = Array.from({ length: sparks }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / sparks,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996;
    return new T.Vector3(r * Math.cos(a), y, r * Math.sin(a)).multiplyScalar(
      0.86 + 0.28 * random(),
    );
  });
  const centre = new T.Vector3(),
    dummy = new T.Object3D(),
    color = new T.Color();
  let born = -Infinity,
    sites = [],
    fired = 0;
  function clear() {
    born = -Infinity;
    fire.visible = false;
    for (const beam of beams) beam.visible = false;
  }
  return {
    clear,
    start(markers, time) {
      born = time;
      fired = 0;
      sites = markers.map(({ point, color }) => ({
        point: point.clone(),
        color,
      }));
      beams.forEach((beam, i) => {
        beam.visible = i < sites.length;
        if (beam.visible) beam.material.uniforms.tint.value.set(sites[i].color);
      });
    },
    // Returns camera and dusk weights. Calls onBurst once as each shell opens.
    update(time, angle, reduced, onBurst) {
      const age = time - born;
      if (!(age >= 0 && age < finaleLength)) {
        if (born > -Infinity) clear();
        return { shot: 0, dusk: 0 };
      }
      const strength =
        smooth(0, 1.4, age) * (1 - smooth(12.5, finaleLength, age));
      beams.forEach((beam, i) => {
        if (!beam.visible) return;
        beam.position.copy(sites[i].point).setY(11);
        beam.scale.set(0.26 * strength, 22, 0.26 * strength);
      });
      fire.visible = !reduced;
      if (fire.visible) {
        let count = 0;
        for (let i = 0; i < bursts; i++) {
          const t = burstAge(age, i);
          if (t === null) continue;
          if (i >= fired) {
            fired = i + 1;
            onBurst?.(i);
          }
          // Open ahead of the finale camera, spread across the upper frame.
          const side = ((i * 5) % 9) - 4;
          centre.set(
            side * 4.6 * Math.cos(angle) - 20 * Math.sin(angle),
            10.5 + ((i * 7) % 5) * 1.3,
            -side * 4.6 * Math.sin(angle) - 20 * Math.cos(angle),
          );
          const radius = 6.2 * (1 - Math.exp(-t * 2.4));
          color
            .set(sites[i % sites.length].color)
            .multiplyScalar(4 * (1 - t / 2.1) ** 1.3);
          for (const direction of directions) {
            dummy.position.copy(centre).addScaledVector(direction, radius);
            dummy.position.y -= 1.25 * t * t;
            dummy.scale.setScalar(0.3 * (1 - 0.5 * (t / 2.1)));
            dummy.updateMatrix();
            fire.setMatrixAt(count, dummy.matrix);
            fire.setColorAt(count++, color);
          }
        }
        fire.count = count;
        fire.instanceMatrix.needsUpdate = true;
        if (fire.instanceColor) fire.instanceColor.needsUpdate = true;
      }
      return { shot: reduced ? 0 : finaleShot(age), dusk: strength };
    },
  };
}
