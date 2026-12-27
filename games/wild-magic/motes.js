const { sin, cos, PI } = Math;

// Reuse the same instance budget for every landscape.
export function moveMote(o, id, j, age, phase) {
  const a = j * 2.4 + phase;
  const t = (age * (0.24 + 0.04 * sin(a)) + j * 0.618 + phase) % 1;
  const r = 2.4 + 0.75 * sin(a * 7);
  const size = sin(PI * t);
  const x = r * cos(a),
    z = r * sin(a);
  o.rotation.set(0, 0, 0, "YXZ");
  switch (id) {
    case 0: // Rising sparks, narrowing as they cool.
      o.position.set(
        x + 0.25 * sin(7 * t + a),
        0.72 + 2.3 * t,
        z + 0.2 * cos(9 * t + a),
      );
      o.scale.set(0.048, 0.16 - t * 0.09, 0.048).multiplyScalar(size);
      o.rotation.z = cos(a + t * 7) * 0.32;
      break;
    case 1: // Frost glints above the ice.
      o.position.set(x, 0.34 + 0.18 * sin(a + age), z);
      o.rotation.y = age + a;
      o.scale
        .set(0.055, 0.15, 0.055)
        .multiplyScalar(0.1 + Math.pow(sin(a + age * 1.6), 8));
      break;
    case 2: {
      // Pairs of wings pivot about the same moving body.
      const side = j % 2 ? 1 : -1;
      const seed = (j >> 1) * 2.4 + phase;
      const theta = seed + age * (0.57 + 0.14 * sin(seed));
      const flap = 0.35 + 0.86 * sin(age * (13 + 2 * cos(seed)) + seed);
      const orbit = 2.55 + 0.45 * sin(theta * 3 + seed);
      o.position.set(
        orbit * cos(theta),
        1.65 + 0.42 * sin(3 * theta + age + seed),
        orbit * sin(theta),
      );
      o.rotation.set(0, -theta, side > 0 ? flap : PI - flap, "YXZ");
      o.scale.set(0.32, 1, 0.2);
      break;
    }
    case 3: {
      // Orbiting satellites on inclined paths.
      const theta = a + age * (j % 2 ? 0.54 : -0.38);
      o.position.set(
        r * cos(theta),
        1.9 + 0.8 * sin(theta * 2 + j),
        r * sin(theta),
      );
      o.rotation.set(age + a, theta, 0.35);
      o.scale.set(0.075, 0.14, 0.075);
      break;
    }
    case 4: // Tumbling leaves drift downwind.
      o.position.set(
        x + 0.6 * t + 0.42 * sin(t * 9 + a),
        2.45 - 2.3 * t,
        z + 0.35 * cos(t * 8 + a),
      );
      o.rotation.set(a + 5 * t, a + 3 * t, sin(12 * t + a));
      o.scale.set(0.14, 0.025, 0.082).multiplyScalar(size);
      break;
    case 5: // Spores rise slowly from the mushroom caps.
      o.position.set(
        x + 0.18 * sin(5 * t + a),
        0.9 + 1.23 * t,
        z + 0.2 * cos(6 * t + a),
      );
      o.scale.setScalar(0.072 * size);
  }
}
