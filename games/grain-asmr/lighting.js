import * as T from 'three';

// Bake both stationary dishes with the same cameras' light rig. Only their
// surfaces are cached; all the food and the sticks are still live 3D meshes.
export function bakeDishes(renderer, scene, zones) {
  const stage = new T.Scene();
  for (const item of scene.children) if (item.isLight) stage.add(item.clone());
  for (const z of zones) stage.add(z.clone());
  const camera = new T.OrthographicCamera(-4.1, 4.1, 2.05, -2.05, 0.1, 40);
  camera.position.set(0, -2.14, 20);
  const target = new T.WebGLRenderTarget(1536, 768, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const alpha = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  renderer.setRenderTarget(target);
  renderer.render(stage, camera);
  renderer.setRenderTarget(null);
  renderer.setClearAlpha(alpha);
  for (const z of zones) z.visible = false;
  const base = new T.Mesh(
    new T.PlaneGeometry(8.2, 4.1),
    new T.MeshBasicMaterial({ map: target.texture, alphaTest: 0.4 }),
  );
  base.position.set(0, -2.14, 0.002);
  scene.add(base);
}

// Project the long axis and short radius of each rigid grain onto the
// tabletop. This avoids an extra pass over all geometry for the shadow map.
export function projectShadows(scene, grains, sticks) {
  const quad = new T.PlaneGeometry(2, 2);
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
 varying vec2 local;
 varying float opacity;
 void main(){
   local=position.xy;
   vec3 centre=instanceMatrix[3].xyz;
   vec2 axis=instanceMatrix[0].xy;
   float halfWidth=length(instanceMatrix[1].xyz);
   float len=length(axis);
   vec2 along=len>.0001?axis/len:vec2(1.,0.);
   float spread=min(.09,centre.z*.17);
   vec2 offset=local.x*along*(max(len,halfWidth)+spread)+local.y*vec2(-along.y,along.x)*(halfWidth+spread);
   opacity=.57/(1.+centre.z*2.);
   vec2 p=centre.xy+offset+centre.z*vec2(.38,-.45);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,.008,1.);
 }`,
    fragmentShader: `
 varying vec2 local;
 varying float opacity;
 void main(){gl_FragColor=vec4(.045,.025,.01,opacity*(1.-smoothstep(.16,1.,dot(local,local))));}`,
  });
  const drops = grains.map((m) => {
    const shadow = new T.InstancedMesh(quad, mat, 1);
    shadow.instanceMatrix = m.instanceMatrix;
    shadow.frustumCulled = false;
    shadow.renderOrder = -2;
    scene.add(shadow);
    return shadow;
  });
  const wood = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
 varying vec2 v;
 void main(){
   v=uv;
   float t=1.-uv.y;
   vec3 p=(modelMatrix*vec4(0.,-t*13.6,0.,1.)).xyz;
   p.xy+=p.z*vec2(.38,-.45);
   p.x+=position.x*(.085+t*.23);
   gl_Position=projectionMatrix*viewMatrix*vec4(p.xy,.009,1.);
 }`,
    fragmentShader: `varying vec2 v;
 void main(){gl_FragColor=vec4(.07,.04,.02,.42*v.y*(1.-smoothstep(.17,.49,abs(v.x-.5))));}`,
  });
  for (const stick of sticks) {
    const m = new T.Mesh(quad, wood);
    m.frustumCulled = false;
    m.renderOrder = -1;
    stick.add(m);
  }
  return () => {
    for (let i = 0; i < grains.length; i++) {
      drops[i].count = grains[i].count;
      drops[i].visible = grains[i].visible;
    }
  };
}

// Both cameras look straight down. Use one texture fetch and the actual
// inverse-transpose normal of the scaled, rotating kernel for its glints.
export function kernelMaterial(color, detail, corn) {
  return new T.ShaderMaterial({
    transparent: true,
    defines: detail ? { GRAIN_DETAIL: 1 } : {},
    uniforms: {
      base: { value: new T.Color(detail ? 0xffffff : color) },
      albedo: { value: detail },
      wax: { value: corn ? 0.58 : 0.24 },
    },
    vertexShader: `
    varying vec3 n; varying vec2 v; varying vec3 tint;
    void main(){
      mat3 m=mat3(instanceMatrix);
      vec3 sizes=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
      n=normalize(m*(normal/max(sizes,vec3(.00001))));
      tint=instanceColor; v=uv;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform vec3 base;
    uniform sampler2D albedo;
    uniform float wax;
    varying vec3 n; varying vec2 v; varying vec3 tint;
    void main(){
      vec3 c=base*tint;
      #ifdef GRAIN_DETAIL
        c*=texture2D(albedo,v).rgb;
      #endif
      vec3 N=normalize(n);
      float facing=abs(N.z);
      float coverage=smoothstep(0.,clamp(fwidth(facing),.08,.65),facing);
      float key=max(dot(N,vec3(-.42,.50,.76)),0.);
      float shine=pow(max(dot(N,vec3(-.224,.265,.938)),0.),44.);
      vec3 light=vec3(.46,.393,.348)+vec3(.86,.795,.67)*key;
      vec3 rim=vec3(.1,.064,.03)*pow(1.-facing,3.);
      gl_FragColor=vec4(c*light+rim+shine*wax*vec3(1.,.98,.87),coverage);
      #include <colorspace_fragment>
    }`,
  });
}
