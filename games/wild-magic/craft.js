import * as T from "three";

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

const grain = `
float craftHash(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*4375.85);}
float craftNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(craftHash(i),craftHash(i+vec3(1,0,0)),f.x),mix(craftHash(i+vec3(0,1,0)),craftHash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(craftHash(i+vec3(0,0,1)),craftHash(i+vec3(1,0,1)),f.x),mix(craftHash(i+vec3(0,1,1)),craftHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}`;

// Add surface detail in the material, so distant scenery costs no geometry.
export function weathered(shader, paint) {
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
 float craftLeaf=craftNoise(craftAt*vec3(5.5,6.5,5.5));
 float craftHigh=smoothstep(.8,1.6,craftAt.y);
 float craftSky=normalize(craftUp).y*.5+.5;
 diffuseColor.rgb*=mix(.9+.2*craftLeaf,(.7+.42*craftLeaf)*mix(.72,1.16,craftSky),craftHigh);
 diffuseColor.rgb+=vec3(.05,.045,.0)*craftHigh*craftSky*step(.62,craftLeaf);`;

export const wallPaint = `
 float craftWood=1.-smoothstep(.16,.42,dot(diffuseColor.rgb,vec3(.3,.6,.1)));
 float craftPlaster=craftNoise(craftAt*2.6)*.6+craftNoise(craftAt*11.)*.4;
 float craftGrain=craftNoise(craftAt*vec3(19.,1.6,19.));
 diffuseColor.rgb*=mix(.84+.24*craftPlaster,.68+.6*craftGrain,craftWood);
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
 float craftTile=craftHash(vec3(floor(craftColumn),craftLine,3.));
 float craftNear=1.-smoothstep(22.,40.,length(vViewPosition));
 float craftShade=(.8+.36*craftTile)*mix(.55,1.,smoothstep(-.08,.2,craftEnd))*mix(1.,.72,smoothstep(.86,1.,craftAcross));
 diffuseColor.rgb*=mix(.9,craftShade,craftNear);`,
    );
  return material;
}
