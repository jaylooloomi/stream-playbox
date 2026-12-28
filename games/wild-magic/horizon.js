import * as T from "three";
import { stream } from "./seasons.js";

// Closed strips avoid a visible seam when orbiting the valley.
export function ridge(layer) {
  const columns = 256,
    rows = 12;
  const geometry = new T.BufferGeometry();
  const xyz = new T.BufferAttribute(new Float32Array(columns * rows * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(columns * rows * 3), 3);
  geometry.setAttribute("position", xyz);
  geometry.setAttribute("color", colors);
  const faces = [];
  for (let x = 0; x < columns; x++)
    for (let y = 0; y < rows - 1; y++) {
      const a = x * rows + y,
        b = ((x + 1) % columns) * rows + y;
      faces.push(a, a + 1, b, b, a + 1, b + 1);
    }
  geometry.setIndex(faces);
  const low = new T.Color(layer ? 0x584d73 : 0x325552);
  const high = new T.Color(layer ? 0x877b97 : 0x627578);
  const ice = new T.Color(0xf4edff),
    shade = new T.Color();
  function rebuild(seed) {
    const random = stream(seed, 21 + layer);
    const phases = Array.from({ length: 7 }, () => random() * Math.PI * 2);
    const waves = [3, 5, 9, 14, 25, 42, 79];
    for (let x = 0; x < columns; x++) {
      const a = (x * Math.PI * 2) / columns;
      const peak = waves.reduce(
        (h, f, i) => h + Math.sin(f * a + phases[i]) * Math.pow(0.63, i),
        0,
      );
      const height = (layer ? 20 : 9) + (layer ? 5 : 2.3) * peak;
      for (let y = 0; y < rows; y++) {
        const t = y / (rows - 1),
          j = x * rows + y;
        const radius =
          (layer ? 51 : 36) +
          t * (layer ? 22 : 15) +
          1.3 * Math.sin(13 * a + t * 2) +
          random() * 0.8;
        const h = -1.8 + height * t + random() * 0.65;
        xyz.setXYZ(j, radius * Math.cos(a), h, radius * Math.sin(a));
        shade
          .copy(low)
          .lerp(high, t)
          .lerp(ice, T.MathUtils.smoothstep(h + random() * 2, 18, 22));
        colors.setXYZ(j, shade.r, shade.g, shade.b);
      }
    }
    xyz.needsUpdate = colors.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
  return { geometry, rebuild };
}
export function horizon(scene) {
  const layers = [ridge(0), ridge(1)];
  for (const layer of layers) {
    const m = new T.Mesh(
      layer.geometry,
      new T.MeshStandardMaterial({
        vertexColors: true,
        flatShading: true,
        side: T.DoubleSide,
      }),
    );
    scene.add(m);
  }
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      haze: { value: scene.fog.color },
      dark: { value: 0 },
      clock: { value: 0 },
    },
    vertexShader: `varying vec3 direction;
 void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 direction;
 uniform vec3 haze;
 uniform float dark,clock;
 float hash(vec2 p){return fract(sin(dot(p,vec2(71.7,139.3)))*4375.37);}
 float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
 void main(){
 vec3 d=normalize(direction);
 float elevation=max(0.,d.y);
 vec3 zenith=mix(vec3(.095,.37,.82),vec3(.005,.009,.046),dark);
 vec3 color=mix(haze,zenith,smoothstep(0.,.5,elevation));
 vec2 uv=d.xz/(.12+elevation)*2.+vec2(clock*.019,0.);
 float cloud=noise(uv)*.62+noise(uv*2.8)*.26+noise(uv*6.)*.12;
 color=mix(color,mix(vec3(1.,.91,.86),haze,dark),smoothstep(.45,.77,cloud)*smoothstep(.01,.19,elevation)*.78);
 float sun=max(0.,dot(d,normalize(vec3(-.72,.23,.46))));
 color+=vec3(1.,.69,.36)*pow(sun,40.)*(1.-dark);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(148, 32, 16), material);
  // Test against the opaque scene depth before running the cloud shader.
  sky.renderOrder = 1000;
  scene.add(sky);
  return {
    reset(seed) {
      layers.forEach((layer) => layer.rebuild(seed));
    },
    update(camera, time, night) {
      sky.position.copy(camera.position);
      material.uniforms.dark.value = night;
      material.uniforms.clock.value = time;
    },
  };
}
