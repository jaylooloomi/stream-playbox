import * as T from "three";

// Periodic turf texture, generated once so no external images or seams are needed.
export function meadowTexture() {
  const size = 512,
    bytes = new Uint8Array(size * size * 4);
  let seed = 571;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const layers = [3, 8, 18, 55, 124].map((n) => {
    const values = Array.from({ length: n * n }, random);
    const val = (i, j) => values[(i % n) + (j % n) * n];
    return (x, y) => {
      const u = (x / size) * n,
        v = (y / size) * n,
        i = Math.floor(u),
        j = Math.floor(v),
        mix = T.MathUtils.lerp;
      return mix(
        mix(val(i, j), val(i + 1, j), u - i),
        mix(val(i, j + 1), val(i + 1, j + 1), u - i),
        v - j,
      );
    };
  });
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const k = 4 * (y * size + x);
      const brightness =
        70 +
        layers[0](x, y) * 85 +
        layers[1](x, y) * 40 +
        layers[2](x, y) * 32 +
        layers[3](x, y) * 25 +
        layers[4](x, y) * 18 +
        random() * 36;
      bytes[k] = Math.min(255, brightness * 1.1);
      bytes[k + 1] = Math.min(255, brightness);
      bytes[k + 2] = Math.min(255, brightness * 0.88);
      bytes[k + 3] = 255;
    }
  const map = new T.DataTexture(bytes, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(7, 7);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Blend the worn track into the turf before lighting, so rain and cast shadows
// affect both surfaces. Use world coordinates to keep the edge continuous.
export function meadowPath(material, walker) {
  const offset = { value: new T.Vector2() };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.walker = { value: walker };
    shader.uniforms.trackOffset = offset;
    shader.vertexShader =
      "varying vec2 meadowXZ;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
    meadowXZ=(modelMatrix*vec4(position,1.)).xz;`,
      );
    shader.fragmentShader =
      "varying vec2 meadowXZ; uniform vec2 trackOffset; uniform vec3 walker;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
    float radius=length(meadowXZ);
    if(abs(radius-14.)<2.1) {
      vec2 uv = meadowXZ*.096+trackOffset;
      float soil = texture2D(map,uv).g;
      float grit = texture2D(map,uv*6.7).g;
      float drift = (soil-.65)*1.8;
      float edge = abs(radius-14.+drift)+(grit-.65)*.85;
      float worn = 1.-smoothstep(.77,1.56,edge);
      float centre=1.-smoothstep(.2,1.23,edge);
      vec3 clay=mix(vec3(.39,.216,.095),vec3(.72,.457,.245),centre);
      clay*=max(.42,.08+.62*soil+.76*grit);
      diffuseColor.rgb=mix(diffuseColor.rgb,clay,worn);
    }
    vec2 delta=meadowXZ-walker.xz;
    float contact=1.-smoothstep(0.,.49,dot(delta,delta));
    diffuseColor.rgb*=1.-.42*contact*(1.-smoothstep(.1,1.55,walker.y));`,
      );
  };
  return (random) => offset.value.set(random(), random());
}
