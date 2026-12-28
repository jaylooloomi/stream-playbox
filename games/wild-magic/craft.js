import * as T from "three";
import { stream } from "./seasons.js";

function shape(faces) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(faces.flat(2), 3));
  return g;
}

// A lumpy crown with loose sprays breaking its outline. Normals mostly point
// away from the centre, so separate leaves still read as one soft mass.
export function leafCrown() {
  const body = new T.IcosahedronGeometry(1, 1);
  const p = body.attributes.position;
  const v = new T.Vector3();
  const faces = [];
  // Vary by direction rather than index, so shared corners stay joined.
  const bump = ({ x, y, z }) =>
    0.93 +
    0.1 * Math.sin(x * 5.1 + 1) * Math.cos(z * 4.3) +
    0.05 * Math.sin(y * 7);
  for (let i = 0; i < p.count; i += 3)
    faces.push(
      [0, 1, 2].map((k) => {
        v.fromBufferAttribute(p, i + k).normalize();
        return v.multiplyScalar(bump(v)).toArray();
      }),
    );
  const side = new T.Vector3(),
    up = new T.Vector3();
  const count = 46;
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count,
      a = i * 2.39996,
      r = Math.sqrt(1 - y * y);
    v.set(r * Math.cos(a), y, r * Math.sin(a));
    side.set(-Math.sin(a), 0.35 * Math.sin(i * 1.7), Math.cos(a)).normalize();
    up.crossVectors(v, side);
    const size = 0.17 + 0.05 * Math.sin(i * 4.1);
    const at = (s, t, lift) =>
      v
        .clone()
        .multiplyScalar(bump(v) - 0.05 + lift)
        .addScaledVector(side, s * size)
        .addScaledVector(up, t * size)
        .toArray();
    faces.push([at(-1, 0.3, 0), at(1, 0.3, 0), at(0.2, -1, 0.17)]);
  }
  const g = shape(faces);
  const position = g.attributes.position;
  const normals = new Float32Array(position.count * 3);
  g.computeVertexNormals();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();
    side.fromBufferAttribute(g.attributes.normal, i);
    if (side.dot(v) < 0) side.negate();
    v.multiplyScalar(0.8).addScaledVector(side, 0.35).normalize();
    v.toArray(normals, i * 3);
  }
  g.setAttribute("normal", new T.BufferAttribute(normals, 3));
  return g;
}

// One tier of drooping boughs, sharing ConeGeometry's unit dimensions.
export function firTier(boughs = 9) {
  const faces = [],
    top = [0, 0.5, 0],
    under = [0, -0.2, 0];
  const rim = (i) => {
    const a = (i * Math.PI) / boughs;
    const tip = i % 2 === 0;
    const r = tip ? 1 + 0.07 * Math.sin(i * 2.6) : 0.67;
    return [r * Math.sin(a), tip ? -0.56 : -0.35, r * Math.cos(a)];
  };
  for (let i = 0; i < boughs * 2; i++) {
    const a = rim(i),
      b = rim((i + 1) % (boughs * 2));
    faces.push([top, a, b], [under, b, a]);
  }
  const g = shape(faces);
  g.computeVertexNormals();
  return g;
}

// Looking up baked noise costs one fetch. Computing it per pixel dominated the
// frame on entry-level GPUs once buildings and trees filled the view.
let noiseMap;
function bakedNoise() {
  if (noiseMap) return noiseMap;
  const size = 128,
    random = stream(17, 5),
    data = new Uint8Array(size * size * 4);
  // Red is smooth blotches, green is fine grain. Both tile without a seam.
  for (const [channel, cells] of [
    [0, 16],
    [1, 64],
  ]) {
    const lattice = Float32Array.from({ length: cells * cells }, () =>
      random(),
    );
    const at = (x, y) => lattice[(y % cells) * cells + (x % cells)];
    const ease = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x * cells) / size,
          v = (y * cells) / size,
          i = Math.floor(u),
          j = Math.floor(v),
          s = ease(u - i),
          t = ease(v - j);
        const top = at(i, j) * (1 - s) + at(i + 1, j) * s,
          bottom = at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s;
        data[(y * size + x) * 4 + channel] = 255 * (top * (1 - t) + bottom * t);
      }
  }
  noiseMap = new T.DataTexture(data, size, size);
  noiseMap.wrapS = noiseMap.wrapT = T.RepeatWrapping;
  noiseMap.magFilter = T.LinearFilter;
  noiseMap.minFilter = T.LinearMipmapLinearFilter;
  noiseMap.generateMipmaps = true;
  noiseMap.needsUpdate = true;
  return noiseMap;
}

const grain = `
uniform sampler2D craftNoise;
// Project along the axis each face looks down, so no slope smears the grain.
vec2 craftPlane(vec3 p){
 vec3 n=abs(craftUp);
 return n.y>max(n.x,n.z)?p.xz:n.x>n.z?p.zy:p.xy;
}
float craftHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85);}`;

// Add surface detail in the material, so distant scenery costs no geometry.
export function weathered(shader, paint) {
  shader.uniforms.craftNoise = { value: bakedNoise() };
  shader.vertexShader =
    "varying vec3 craftAt;varying vec3 craftUp;varying vec2 craftUv;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
 vec4 craftWorld=vec4(transformed,1.);
 vec3 craftTurn=objectNormal;
 #ifdef USE_INSTANCING
 craftWorld=instanceMatrix*craftWorld;
 craftTurn=mat3(instanceMatrix)*craftTurn;
 #endif
 craftAt=(modelMatrix*craftWorld).xyz;
 craftUp=craftTurn;
 craftUv=uv;`,
    );
  shader.fragmentShader =
    "varying vec3 craftAt;varying vec3 craftUp;varying vec2 craftUv;\n" +
    grain +
    "\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\n" + paint,
    );
}

export const leafPaint = `
 float craftLeaf=texture2D(craftNoise,craftPlane(craftAt)*.36).r;
 craftLeaf=clamp((craftLeaf-.5)*1.25+.5,0.,1.);
 float craftHigh=smoothstep(.8,1.6,craftAt.y);
 float craftSky=normalize(craftUp).y*.5+.5;
 diffuseColor.rgb*=mix(.9+.2*craftLeaf,(.7+.42*craftLeaf)*mix(.72,1.16,craftSky),craftHigh);
 diffuseColor.rgb+=vec3(.05,.045,.0)*craftHigh*craftSky*step(.62,craftLeaf);`;

export const wallPaint = `
 float craftWood=1.-smoothstep(.16,.42,dot(diffuseColor.rgb,vec3(.3,.6,.1)));
 // Stretch the same grain along timber, and keep it even across plaster.
 vec2 craftFrom=craftPlane(craftAt*mix(vec3(1.),vec3(3.2,.16,3.2),step(.5,craftWood)));
 vec2 craftGrain=texture2D(craftNoise,craftFrom*.17).rg;
 float craftPlaster=dot(craftGrain,vec2(.6,.4));
 diffuseColor.rgb*=mix(.84+.24*craftPlaster,.68+.6*craftGrain.g,craftWood);
 // Rain-darkened plaster where the wall meets the ground.
 diffuseColor.rgb*=mix(.74,1.,smoothstep(.35,1.25,craftAt.y+.3*craftPlaster));`;

export function tiledRoof(color) {
  const material = new T.MeshStandardMaterial({ color, roughness: 0.82 });
  material.onBeforeCompile = (shader) =>
    weathered(
      shader,
      `
 float craftRow=craftUv.y*13.;
 float craftLine=floor(craftRow);
 float craftColumn=craftUv.x*40.+mod(craftLine,2.)*.5;
 float craftAcross=abs(fract(craftColumn)-.5)*2.;
 // Rounded tile ends overlap the darker row below.
 float craftEnd=fract(craftRow)-.2*craftAcross*craftAcross;
 float craftTile=craftHash(vec2(floor(craftColumn),craftLine));
 float craftNear=1.-smoothstep(22.,40.,length(vViewPosition));
 float craftShade=(.8+.36*craftTile)*mix(.55,1.,smoothstep(-.08,.2,craftEnd))*mix(1.,.72,smoothstep(.86,1.,craftAcross));
 diffuseColor.rgb*=mix(.9,craftShade,craftNear);`,
    );
  return material;
}
