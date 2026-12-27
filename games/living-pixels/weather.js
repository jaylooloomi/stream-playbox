import * as T from "three";
import { makeRandom } from "./night.js";

const colors = [0xff853a, 0xdaf6ff, 0xff94c0, 0xc3ff69];

export function createWeather(scene) {
  const geometry = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(300 * 3), 3);
  geometry.setAttribute("position", points);
  const uniforms = {
    age: { value: 0 },
    climate: { value: 0 },
    finale: { value: -1 },
    tone: { value: new T.Color() },
    size: { value: 1 },
  };
  const particles = new T.Points(geometry, new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float age, finale, size;
      uniform int climate;
      varying float brightness;
      void main() {
        vec3 p = position;
        float phase = position.z * 4. + position.x;
        float speed = .8 + .25 * cos(phase);
        float t = age * speed;
        float diameter = 1.;
        brightness = 1.;
        if (climate == 3) {
          p.z = sign(p.z) * (2.6 + abs(p.z) * .34) + sin(t + phase);
          p.x += 1.15 * cos(t * .76 + phase);
          p.y = 1.1 + .55 * sin(t * 1.3 + phase) + p.y * .09;
          brightness = .07 + .93 * pow(.5 + .5 * sin(phase + t * 3.), 3.);
        } else if (climate == 1) {
          p.y -= .72 * t;
          p.x += .36 * sin(phase + t) + .18 * t;
        } else if (climate == 2) {
          p.y -= t + .24 * sin(phase + t * 2.);
          p.x -= 1.45 * t + .8 * cos(t * 1.4 + phase);
          p.z += .65 * sin(phase + t * 1.7);
          diameter = 1. + .45 * sin(phase + 4. * t);
        } else {
          float gust = sin(age * 1.4 + position.z * .2);
          p.x += 1.1 * t + gust + .47 * cos(phase + t * 3.);
          p.y -= 1.45 * t + .38 * sin(phase + t * 3.);
          brightness = .62 + .38 * cos(phase + t * 5.);
        }
        if (finale >= 0.) {
          p.y = position.y + 4. * finale;
          brightness = 1.;
          diameter = 1.;
        }
        p.y = mod(p.y, 10.);
        p.x = mod(p.x + 38., 76.) - 38.;
        gl_PointSize = max(1., size * diameter);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      uniform vec3 tone;
      varying float brightness;
      void main() { gl_FragColor = vec4(tone * brightness, 1.); }
    `,
  }));
  particles.frustumCulled = false;
  scene.add(particles);
  let start = 0;
  return {
    reset(seed, clock) {
      start = clock;
      const random = makeRandom(seed ^ 0x672fe0);
      uniforms.climate.value = seed & 3;
      for (let i = 0; i < points.count; i++)
        points.setXYZ(i, random() * 76 - 38, random() * 10, random() * 20 - 10);
      points.needsUpdate = true;
    },
    update(clock, win, spark, lite, reduced) {
      particles.visible = !reduced;
      uniforms.age.value = clock - start;
      uniforms.finale.value = win ? clock - win : -1;
      uniforms.tone.value.set(win ? spark : colors[uniforms.climate.value]);
      uniforms.size.value = lite ? 1 : 1.65;
    },
  };
}
