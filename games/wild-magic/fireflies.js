import { stream } from "./seasons.js";

// Sample by area so the centre of the valley stays as clear as the edges.
export function scatterLights(positions, seed) {
  const random = stream(seed, 31);
  for (let i = 0; i < positions.length; i += 3) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 32;
    positions[i] = radius * Math.cos(angle);
    positions[i + 1] = 0.62 + random() ** 2 * 4.6;
    positions[i + 2] = radius * Math.sin(angle);
  }
}

export function fireflyMotion(material) {
  const clock = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.flight = clock;
    shader.vertexShader =
      "uniform float flight; varying float glowStrength;\n" +
      shader.vertexShader
        .replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        float phase = position.x * 3.17 + position.z * 5.9;
        float t = flight * (.68 + .27 * sin(phase)) + phase;
        transformed += vec3(.7*sin(t),.28*cos(1.63*t),.53*sin(.81*t));
      `,
        )
        .replace(
          "#include <project_vertex>",
          `
        #include <project_vertex>
        float pulse = .5 + .5*sin(2.4*t);
        glowStrength = smoothstep(2., 6., -mvPosition.z) * (.16 + .84*pulse*pulse);
      `,
        )
        .replace(
          "#include <logdepthbuf_vertex>",
          `
        gl_PointSize = min(gl_PointSize, scale * .115);
        #include <logdepthbuf_vertex>
      `,
        );
    shader.fragmentShader =
      "varying float glowStrength;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
        #include <color_fragment>
        diffuseColor.a *= glowStrength;
      `,
      );
  };
  return clock;
}
