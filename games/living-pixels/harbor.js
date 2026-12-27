import * as T from "three";

// Warm both caches on scene changes, then refresh the older pass first.
export function harborPasses() {
  let shadow, mirror, previous;
  return (time, sceneKey, reflect) => {
    if (sceneKey !== previous || shadow === undefined) {
      previous = sceneKey;
      shadow = time;
      mirror = reflect ? time : -Infinity;
      return { shadow: true, mirror: reflect };
    }
    if (!reflect) mirror = -Infinity;
    const drawMirror = reflect && time - mirror >= 1 / 24 && mirror <= shadow;
    const drawShadow = !drawMirror && time - shadow >= 1 / 24;
    if (drawMirror) mirror = time;
    if (drawShadow) shadow = time;
    return { shadow: drawShadow, mirror: drawMirror };
  };
}

// Orthographic mirror pass. Only reflect objects above the river surface.
export function createRiver(scene, renderer) {
  const water = [0x152f4c, 0x153f60, 0x362e57, 0x074443].map(c => new T.Color(c));
  const target = new T.WebGLRenderTarget(192, 108);
  const mirror = new T.OrthographicCamera();
  const matrix = new T.Matrix4();
  const surface = new T.Mesh(
    new T.PlaneGeometry(160, 160),
    new T.ShaderMaterial({
      uniforms: {
        amount: { value: 1 },
        water: { value: water[0] },
        image: { value: target.texture },
        reflection: { value: matrix },
        time: { value: 0 },
      },
      vertexShader: `
 varying vec3 w;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   w=p.xyz;
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,
      fragmentShader: `
 uniform sampler2D image;
 uniform vec3 water;
 uniform mat4 reflection;
 uniform float time,amount;
 varying vec3 w;
 void main(){
   vec2 uv=(reflection*vec4(w,1.)).xy*.5+.5;
   float t=time;
   float a=sin(w.z*12.+t*1.7+sin(w.x*2.-t));
   float b=cos(w.z*23.-t*2.5+sin(w.x*3.+t*.7));
   float c=sin(w.z*4.+t*.75+w.x*.8);
   uv+=vec2(.003*(a+b),.006*(b+c));
   vec3 reflected=texture2D(image,uv).rgb;
   vec3 base=water*(1.+.17*(a+b+c));
   float glint=smoothstep(2.12,3.,a+b+c);
   gl_FragColor=vec4(base+amount*reflected*vec3(.44,.49,.55)+vec3(.19,.46,.53)*glint,1.);
 }`,
    }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = -0.3;
  scene.add(surface);
  const look = new T.Vector3();
  return (camera, time, lite, refresh, climate, reduced) => {
    surface.material.uniforms.water.value = water[climate];
    surface.material.uniforms.time.value = reduced ? 0 : time;
    surface.material.uniforms.amount.value = lite ? 0 : 1;
    if (lite || !refresh) return;
    mirror.copy(camera);
    // Keep a border for camera motion between reflection updates.
    mirror.zoom *= 0.92;
    mirror.updateProjectionMatrix();
    mirror.position.y = -0.6 - camera.position.y;
    camera.getWorldDirection(look);
    look.y *= -1;
    mirror.up.set(0, -1, 0);
    mirror.lookAt(look.add(mirror.position));
    mirror.updateMatrixWorld();
    matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    surface.visible = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, mirror);
    surface.visible = true;
  };
}

export function lightHarbor(scene, renderer, sun, hero) {
  const lamp = new T.PointLight(0xffa13b, 5, 4.5);
  lamp.position.set(0, -0.22, 0.11);
  hero.add(lamp);
  const lamps = Array.from(
    { length: 6 },
    () => new T.PointLight(0x54e9ff, 12, 6),
  );
  scene.add(...lamps);
  sun.position.set(-18, 35, 21);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 768);
  Object.assign(sun.shadow.camera, {
    left: -43,
    right: 43,
    top: 28,
    bottom: -28,
    near: 1,
    far: 100,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00045;
  sun.shadow.normalBias = 0.035;
  return (lights, t, lite, refresh) => {
    renderer.shadowMap.needsUpdate = !lite && refresh;
    sun.shadow.intensity = lite ? 0 : 1;
    lamp.intensity = 4.8 + 0.36 * Math.sin(t * 11) + 0.21 * Math.cos(t * 17);
    lights.forEach(({ x, z, caught }, i) => {
      lamps[i].position.set(x, 1.7, z);
      lamps[i].color.set(caught ? 0xff812e : 0x55ebff);
      lamps[i].intensity = caught ? 19 : 5 + Math.sin(t * 5);
    });
  };
}

// Staggered basalt blocks in world space, so joints stay still as the camera pans.
export function quay(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 paving;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n paving=(modelMatrix*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 paving;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec2 p=paving.xz*vec2(.86,1.57);
 p.x+=mod(floor(p.y),2.)*.5;
 vec2 edge=abs(fract(p)-.5);
 float seam=smoothstep(.43,.5,max(edge.x,edge.y));
 float stone=fract(sin(dot(floor(p),vec2(18.43,39.52)))*4312.);
 diffuseColor.rgb*=(.67+stone*.54)*(1.-.6*seam);
 `,
      );
  };
  material.customProgramCacheKey = () => "quay";
}
