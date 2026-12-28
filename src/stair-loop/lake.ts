import { tr } from "./lang";
import * as T from "three";
import { nightfall } from "./enamel";
import { smooth } from "./motion";

const palettes = [
  // water, haze, key, sky, bounce
  [0x6abecf, 0xcceff5, 0xffeed4, 0xfffeff, 0xbedeff],
  [0xc79baf, 0xffdac3, 0xffac6b, 0xffe4ee, 0x9898ee],
  [0x234887, 0x203363, 0x94bbff, 0x889ee8, 0x797ab0],
].map((row) => row.map((hex) => new T.Color(hex)));
export function lightCycle(seconds: number) {
  const phase = (seconds / 36) % 3;
  const index = Math.floor(phase);
  return {
    index,
    next: (index + 1) % 3,
    weight: smooth((phase - index - 0.66) / 0.34),
  };
}

// The lake has no texture. Convert both ends of the haze gradient once
// per frame instead of evaluating a colour curve at every water pixel.
export function lakeSurface() {
  return new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      nearColor: { value: new T.Color() },
      mist: { value: new T.Color() },
      nearPlane: { value: 0 },
    },
    vertexShader: `
      uniform float nearPlane;
      uniform vec3 nearColor,mist;
      varying vec3 waterTint;
      void main() {
        // The camera has no roll. Crop the quad at the first row where
        // distance fog affects the water. Clear colour fills the near lake.
        float slope=max(.00001,viewMatrix[1][1]/projectionMatrix[1][1]);
        // Sample at uniform depth intervals, concentrating rows where
        // the horizon compresses the fog gradient. The last strip is sky.
        float depth=nearPlane+23.*min(1.,uv.y*65./64.);
        float y=(viewMatrix[1][2]-(cameraPosition.y+.85)/depth)/slope;
        if(uv.y==1.)y=1.;
        waterTint=mix(nearColor,mist,smoothstep(nearPlane,nearPlane+23.,depth));
        gl_Position=vec4(position.x,y,0.,1.);
      }`,
    fragmentShader: `
      varying vec3 waterTint;
      void main() {
        gl_FragColor=vec4(waterTint,1.);
      }`,
  });
}

// Place a low, distant ring of ice floes around the play area. Only the
// far half is visible, so orbiting never takes the camera through a peak.
export function createLake(
  scene: T.Scene,
  sun: T.DirectionalLight,
  sky: T.HemisphereLight,
  floor: T.ShaderMaterial,
  lamps: T.MeshStandardMaterial,
) {
  const haze = new T.Color(0xcceff5);
  const fog = scene.fog as T.Fog;
  const water = scene.background as T.Color;
  water.setHex(0x6abecf);
  const fill = new T.PointLight(0xffa44d, 0, 7, 1.5);
  fill.position.set(1.4, 1.8, 1);
  scene.add(fill);
  const ribbon = new T.DirectionalLight(0x85fff3, 0);
  ribbon.position.set(2, 4, -6);
  scene.add(ribbon);
  const far = new T.Group();
  // The distant ice is matte, with one normal per facet. Evaluate the
  // moving sky and key at vertices and reuse the fogged colour per face.
  function ice(color: number) {
    return new T.ShaderMaterial({
      uniforms: {
        base: { value: new T.Color(color) },
        sky: { value: sky.color },
        sun: { value: sun.color },
        mist: floor.uniforms.mist,
        nearPlane: floor.uniforms.nearPlane,
      },
      vertexShader: `
        uniform vec3 base,sky,sun,mist;
        uniform float nearPlane;
        varying vec3 tint;
        void main(){
          mat3 basis=mat3(modelMatrix*instanceMatrix);
          vec3 n=normalize(basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
          vec3 light=sky*(.45+.16*n.y)+sun*.68*max(0.,dot(n,normalize(vec3(-1.,2.,1.))));
          vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
          vec3 rgb=1.055*pow(base*light,vec3(1./2.4))-.055;
          tint=mix(rgb,mist,smoothstep(nearPlane,nearPlane+23.,-p.z));
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:
        "varying vec3 tint; void main(){ gl_FragColor=vec4(tint,1.); }",
    });
  }
  const rockPaint = ice(0x94bad4);
  const icePaint = ice(0xe8fbff);
  const peak = new T.ConeGeometry(1, 1, 7).toNonIndexed();
  const floe = new T.CylinderGeometry(1, 1.06, 1, 7).toNonIndexed();
  peak.computeVertexNormals();
  floe.computeVertexNormals();
  const m = new T.Object3D();
  const rock = new T.InstancedMesh(peak, rockPaint, 19);
  const caps = new T.InstancedMesh(peak, icePaint, 19);
  const islands = new T.InstancedMesh(floe, icePaint, 49);
  for (let i = 0; i < 19; i++) {
    const x = (i - 9) * 3.6;
    const h = 2.5 + 1.2 * Math.cos(i * 1.8) + 0.7 * Math.sin(i * 4);
    m.rotation.y = i * 1.7;
    m.position.set(x, h / 2 - 0.85, -21 + 2 * Math.sin(i));
    m.scale.set(4.6, h, 4.1);
    m.updateMatrix();
    rock.setMatrixAt(i, m.matrix);
    m.position.y += h * 0.29;
    m.scale.multiplyScalar(0.43);
    m.scale.y = h * 0.42;
    m.updateMatrix();
    caps.setMatrixAt(i, m.matrix);
  }
  for (let i = 0; i < 49; i++) {
    const k = 0.32 + 0.22 * (1 + Math.cos(i * 7));
    // Keep only the part of each floe that was above the old depth plane.
    m.position.set(
      16 * Math.sin(i * 2.4),
      -0.85 + k * 0.18,
      -6 - ((i * 7) % 15),
    );
    m.scale.set(k * 1.8, k * 0.18, k);
    m.rotation.y = i;
    m.updateMatrix();
    islands.setMatrixAt(i, m.matrix);
  }
  far.add(rock, caps, islands);
  scene.add(far);
  const auroraPaint = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: { value: 0 }, strength: { value: 0 } },
    vertexShader: `
 varying vec2 vUv;
 uniform float clock;
 void main(){
   float x=uv.x*14.;
   float offset=.185+.057*sin(x*1.4+clock)+.06*sin(x*2.2-clock*.7);
   float y=uv.y*.68-.014;
   vUv=vec2(uv.x,y);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,(y+offset-.5)*19.,0.,1.);
 }`,
    fragmentShader: `
 varying vec2 vUv;
 uniform float clock,strength;
 void main(){
   float x=vUv.x*14.;
   float y=vUv.y;
   float edge=smoothstep(-.012,.03,y)*exp(-max(y,0.)*9.);
   float rays=.81+.11*sin(80.*x+clock)+.08*cos(173.*x-2.*clock);
   vec3 color=mix(vec3(.08,.91,.69),vec3(.45,.2,.93),smoothstep(0.,.25,y));
   float fade=smoothstep(0.,.12,vUv.x)*smoothstep(0.,.12,1.-vUv.x);
   gl_FragColor=vec4(color,edge*rays*fade*strength);
 }`,
  });
  const aurora = new T.Mesh(new T.PlaneGeometry(52, 19, 128), auroraPaint);
  aurora.position.set(0, 9, -29);
  far.add(aurora);

  // One transparent batch for the soft snowflakes.
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 32;
  const ctx = sprite.getContext("2d")!;
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, "white");
  gradient.addColorStop(0.46, "#ffffffed");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
  const snowPaint = new T.PointsMaterial({
    map: new T.CanvasTexture(sprite),
    size: 0.13,
    transparent: true,
    depthWrite: false,
  });
  const flakes = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(270 * 3), 3);
  flakes.setAttribute("position", points);
  const snow = new T.Points(flakes, snowPaint);
  snow.frustumCulled = false;
  scene.add(snow);
  let time = 0,
    mode = -1;
  const preset = new URLSearchParams(location.search).get("sky");
  if (preset) mode = ["day", "sunset", "night"].indexOf(preset);
  const button = document.getElementById("weather")!;
  function label() {
    button.querySelector("span")!.textContent = [
      tr("自動日夜"),
      tr("晴日"),
      tr("夕照"),
      tr("雪夜"),
    ][mode + 1];
  }
  button.onclick = () => {
    mode = ((mode + 2) % 4) - 1;
    label();
  };
  label();
  const goal = new T.Color();
  let night = 0;
  return (dt: number, camera: T.Camera, playing: boolean) => {
    time += dt;
    const cycle = lightCycle(time);
    const { index, next, weight } =
      mode < 0 ? cycle : { index: mode, next: mode, weight: 0 };
    const mix = dt === 0 ? 1 : 1 - Math.exp(-dt * 4);
    night +=
      ((index === 2 ? 1 - weight : 0) + (next === 2 ? weight : 0) - night) *
      mix;
    function tint(color: T.Color, column: number) {
      goal.copy(palettes[index][column]).lerp(palettes[next][column], weight);
      color.lerp(goal, mix);
    }
    tint(water, 0);
    tint(haze, 1);
    tint(sun.color, 2);
    tint(sky.color, 3);
    tint(sky.groundColor, 4);
    floor.uniforms.nearColor.value.copyLinearToSRGB(water);
    floor.uniforms.mist.value.copyLinearToSRGB(haze);
    fog.color.copy(haze);
    const distance = camera.position.length();
    fog.near = distance + 3;
    floor.uniforms.nearPlane.value = fog.near;
    fog.far = distance + 26;
    far.rotation.y = Math.atan2(camera.position.x, camera.position.z);
    aurora.visible = night > 0.01;
    auroraPaint.uniforms.clock.value = time * 0.19;
    auroraPaint.uniforms.strength.value = night * 0.68;
    nightfall.value = night;
    lamps.emissive.setHex(0xffb642);
    lamps.emissiveIntensity = 0.06 + night * 2;
    fill.intensity = night * 6;
    ribbon.intensity = night * 1.22;
    snowPaint.opacity = (0.07 + 0.78 * night) * (playing ? 0.3 : 1);
    for (let i = 0; i < points.count; i++) {
      const speed = 0.52 + (0.48 * (i % 11)) / 10;
      points.setXYZ(
        i,
        9 * Math.sin(i * 23.91) + Math.sin(i + time * 0.55) * 0.62,
        8 - ((i * 7.423 + time * speed) % 9),
        7 * Math.sin(i * 2.194) - 3,
      );
    }
    points.needsUpdate = true;
    return weight >= 0.5 ? next : index;
  };
}
