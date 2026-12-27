import * as T from "three";

// The camera only moves on resize. Cache colour AND depth at drawing-buffer
// resolution so a moving glove can still pass behind a bowl or a plated piece.
export function tableLayers(
  renderer,
  scene,
  camera,
  sun,
  live,
  plates,
  tray,
  incoming,
) {
  const layer = () =>
    new T.WebGLRenderTarget(1, 1, {
      colorSpace: T.SRGBColorSpace,
      depthTexture: new T.DepthTexture(1, 1),
    });
  const bench = layer(),
    sides = layer();
  const uniforms = {
    bench: { value: bench.texture },
    dishes: { value: sides.texture },
    benchZ: { value: bench.depthTexture },
    dishesZ: { value: sides.depthTexture },
    shift: { value: 0 },
    lightSpace: { value: new T.Matrix4() },
    shadows: { value: null },
  };
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
      varying vec2 coord;
      void main(){ coord = uv; gl_Position = vec4(position.xy,0.,1.); }
    `,
      fragmentShader: `
      uniform highp sampler2DShadow shadows;
      varying vec2 coord;
      uniform sampler2D bench, dishes, benchZ, dishesZ;
      uniform mat4 lightSpace;
      uniform float shift;
      void main(){
        vec2 uv = coord;
        float z = texture2D(benchZ,uv).x;
        bool onPlate = false;
        float side = sign(uv.x-.5);
        vec2 src = uv - vec2(side*shift,0.);
        if ((src.x-.5)*side>0.) {
          float dz = texture2D(dishesZ,src).x;
          if (dz<z) {
            onPlate = true;
            z = dz;
          }
        }
        gl_FragDepth = z;
        vec4 pos = lightSpace * vec4(uv*2.-1.,z*2.-1.,1.);
        vec3 p = pos.xyz/pos.w;
        vec3 colour = onPlate ? texture2D(dishes,src).rgb : texture2D(bench,uv).rgb;
        float fraction = texture(shadows, vec3(p.xy,p.z-.0015));
        gl_FragColor = vec4(colour * mix(.53,1.,fraction),1.);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  quad.frustumCulled = false;
  quad.renderOrder = -100;
  quad.visible = false;
  quad.onBeforeRender = () => {
    uniforms.shadows.value = sun.shadow.map.depthTexture;
    uniforms.lightSpace.value
      .copy(sun.shadow.matrix)
      .multiply(camera.matrixWorld)
      .multiply(camera.projectionMatrixInverse);
  };
  scene.add(quad);
  const props = scene.children.filter(
    (o) => !o.isLight && !live.includes(o) && !plates.includes(o) && o !== quad,
  );
  let previousBench, previousSides;
  const invalidate = () => {
    previousBench = previousSides = null;
  };
  renderer.domElement.addEventListener("webglcontextrestored", invalidate);
  const projection = new T.Vector3();
  return function draw(piece, stock, home) {
    // Keep Three's packed colour shadow for the meshes. Sample its actual
    // depth attachment with hardware PCF when shading the cached background.
    if (!sun.shadow.map?.depthTexture) {
      sun.shadow.map?.dispose();
      sun.shadow.camera.updateProjectionMatrix();
      const side = sun.shadow.mapSize.x;
      const depthTexture = new T.DepthTexture(side, side);
      depthTexture.compareFunction = T.LessEqualCompare;
      depthTexture.minFilter = depthTexture.magFilter = T.LinearFilter;
      sun.shadow.map = new T.WebGLRenderTarget(side, side, {
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
        depthTexture,
      });
    }
    const { width, height } = renderer.domElement;
    if (bench.width !== width || bench.height !== height) {
      for (const pass of [bench, sides]) pass.setSize(width, height);
      invalidate();
    }
    const moving = incoming.visible;
    const key = moving ? "exchange" : piece;
    const visible = scene.children.filter((o) => o.visible && !o.isLight);
    const show = (group) => {
      for (const object of visible) object.visible = group.includes(object);
    };
    try {
      if (key !== previousBench) {
        show(props);
        if (moving) tray.visible = incoming.visible = false;
        renderer.setRenderTarget(bench);
        renderer.render(scene, camera);
        previousBench = key;
      }
      const delta = plates[1].position.x - home;
      if (stock !== previousSides) {
        show(plates);
        plates[0].position.x += delta;
        plates[1].position.x -= delta;
        renderer.setRenderTarget(sides);
        renderer.render(scene, camera);
        plates[0].position.x -= delta;
        plates[1].position.x += delta;
        previousSides = stock;
      }
      uniforms.shift.value =
        0.5 *
        projection.set(delta, 0.7, plates[1].position.z).project(camera).x;
      show(live);
      if (moving) tray.visible = incoming.visible = true;
      quad.visible = true;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    } finally {
      for (const object of visible) object.visible = true;
      quad.visible = false;
      renderer.setRenderTarget(null);
    }
  };
}
