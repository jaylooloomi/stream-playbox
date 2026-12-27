import * as T from 'three';

// Every breakable item must show how close it is to failing, because the run
// hides the last stretch of the gauge. Two warped ridge lines are far cheaper
// than cellular noise and cost nothing visible until stress passes 0.55.
export function crackable(material: T.MeshStandardMaterial) {
  const stress = { value: 0 },
    seed = { value: 0 },
    squash = { value: 1 },
    frost = { value: 0 },
    ink = { value: new T.Color(0x160d08) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uStress: stress,
      uSeed: seed,
      uSquash: squash,
      uInk: ink,
      uFrost: frost,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vRest;\nuniform float uSquash;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvRest = vec3(position.x, position.y / uSquash, position.z);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRest;
uniform float uStress, uSeed, uFrost;
uniform vec3 uInk;
// Triangle waves keep the path straight between sharp turns, like a fracture.
float zig(float x) { return abs(fract(x * .159) * 4. - 2.) - 1.; }
float ridge(vec3 p, float s) {
  float w = zig(p.y * 5.1 + s) * .5 + zig(p.z * 6.3 - s * 1.7) * .36 + zig(p.x * 13.7 + p.y * 17.9) * .13 + zig(p.y * 31. + p.z * 23.) * .05;
  return abs(sin(p.x * 2.3 + p.z * 1.9 + w + s));
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
// Uneven pigment keeps large plain surfaces from looking like plastic.
float grain = zig(vRest.x * 9. + zig(vRest.y * 7.) * 2.) * zig(vRest.z * 8. + zig(vRest.x * 11.) * 2.) + .5 * zig(vRest.y * 23. + vRest.x * 17.);
diffuseColor.rgb *= 1. + .045 * grain;
if (uFrost > 0.) {
  // Clear core, cloudy veins and a bright skin at grazing angles.
  float edge = 1. - abs(dot(normalize(vViewPosition), normalize(vNormal)));
  float cloud = smoothstep(.1, 1.4, sin(vRest.x * 3.1 + sin(vRest.y * 4.3) * 1.4) + sin(vRest.z * 3.7 + vRest.y * 5.1) * .8);
  diffuseColor.rgb = mix(vec3(.2, .56, .74), vec3(.86, .98, 1.), clamp(.12 + cloud * .5 + edge * edge * 1.1, 0., 1.));
}
if (uStress > .55) {
  float grow = (uStress - .55) / .45;
  float limit = mix(.75, -1.1, grow);
  float reach = smoothstep(limit, limit + .12, vRest.y * .6 + .22 * sin(vRest.x * 5. + vRest.z * 4. + uSeed));
  float line = ridge(vRest * 1.35, uSeed);
  float fork = ridge(vRest.zyx * 2.1 + .7, uSeed + 2.4);
  float wide = (.03 + .11 * grow * grow) * (.3 + .7 * abs(sin(vRest.y * 2.7 + vRest.x * 1.9 + uSeed)));
  float c = (1. - smoothstep(wide * .6, wide, line)) * reach;
  c = max(c, (1. - smoothstep(wide * .5, wide * .85, fork)) * reach * step(.3, grow));
  // A chipped, lighter lip gives the split some depth.
  float lip = (1. - smoothstep(wide, wide * 1.9 + .012, line)) * reach;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), lip * (1. - c) * .35);
  diffuseColor.rgb = mix(diffuseColor.rgb, uInk, c * .92);
}`,
      );
  };
  return {
    reset(value: number, color: T.Color, wet: boolean, icy = false) {
      frost.value = icy ? 1 : 0;
      stress.value = 0;
      squash.value = 1;
      seed.value = value * 6.28;
      // Wet flesh shows through a split. Everything else opens to dark, unless
      // the item is already dark.
      const light = color.r * 0.3 + color.g * 0.59 + color.b * 0.11;
      if (icy) ink.value.setHex(0xf4fdff);
      else if (wet) ink.value.copy(color).multiplyScalar(0.28);
      else ink.value.setHex(light < 0.06 ? 0xe8f2f5 : 0x160d08);
    },
    set(value: number, compression: number) {
      stress.value = value;
      squash.value = Math.max(0.05, 1 - compression);
    },
  };
}
