import * as T from "three";

// Each row of the atlas repeats around one shrine's middle step.
export function shrineBands(marks) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = marks.length * 128;
  const c = canvas.getContext("2d");
  marks.forEach((mark, i) => {
    c.setTransform(1, 0, 0, 1, 0, i * 128);
    c.fillStyle = "#382941";
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = "#d3995d";
    for (const y of [7, 115]) c.fillRect(0, y, 512, 6);
    for (const x of [0, 336]) c.fillRect(x, 62, 176, 4);
    c.translate(256, 64);
    c.scale(1.9, 1.9);
    c.strokeStyle = "#ffe7a5";
    c.lineWidth = 4;
    c.lineCap = c.lineJoin = "round";
    c.stroke(mark);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.repeat.x = 7;
  map.anisotropy = 4;
  const material = new T.MeshBasicMaterial({ map });
  material.onBeforeCompile = (shader) => {
    // CanvasTexture flips Y, so the first spell occupies the top UV row.
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>
       vMapUv.y = 1.0 - (float(gl_InstanceID) + mix(0.98, 0.02, vMapUv.y)) / ${marks.length}.0;`,
    );
  };
  return new T.InstancedMesh(
    new T.CylinderGeometry(1.09, 1.09, 0.24, 16, 1, true),
    material,
    marks.length,
  );
}
