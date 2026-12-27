import * as T from "three";

// Separate vertices at each facet give a crisp cut without a texture or
// extra draw calls. The twisted waist catches light as the stone rotates.
export function shrineCrystal() {
  const vertices = [],
    colors = [];
  const tip = [0, 1, 0],
    base = [0, -1, 0];
  const ring = (i, y) => {
    const a = ((i + (y < 0 ? 0.5 : 0)) * Math.PI) / 3;
    return [Math.sin(a), y, Math.cos(a)];
  };
  function facet(a, b, c, light) {
    vertices.push(...a, ...b, ...c);
    for (const value of light) colors.push(value, value, value);
  }
  for (let i = 0; i < 6; i++) {
    const a = ring(i, 0.14),
      b = ring(i + 1, 0.14);
    const c = ring(i, -0.12),
      d = ring(i + 1, -0.12);
    const glint = i % 2 ? 0.62 : 1;
    facet(a, b, tip, [glint, 0.88, 1.45]);
    facet(a, c, b, [0.35, 1.3, 0.72]);
    facet(c, d, b, [1.15, 0.57, 1.32]);
    facet(c, base, d, [glint, 0.32, 1.12]);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// A soft column stays readable at distance and melts away beside the lens.
export function beaconMaterial(color) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color(color) } },
    vertexShader: `varying vec3 facing,eye;varying float height;
void main(){
 height=position.y+.5;
 facing=normalize(normalMatrix*normal);
 vec4 mv=modelViewMatrix*vec4(position,1.);
 eye=-mv.xyz;
 gl_Position=projectionMatrix*mv;
}`,
    fragmentShader: `varying vec3 facing,eye;varying float height;uniform vec3 tint;
void main(){
 float core=pow(abs(dot(normalize(facing),normalize(eye))),2.2);
 float veil=smoothstep(5.,13.,length(eye))*(1.-smoothstep(.35,1.,height));
 gl_FragColor=vec4(tint*core*veil*.85,1.);
 #include <colorspace_fragment>
}`,
  });
}

export function crystalMaterial(color) {
  return new T.MeshPhongMaterial({
    color,
    vertexColors: true,
    emissive: color,
    emissiveIntensity: 0.62,
    specular: 0xaaaaaa,
    shininess: 25,
  });
}
