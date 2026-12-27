import * as T from 'three'

// A single point cloud behind the toys. Each depth layer travels at its own
// speed. Only the clock, sound envelope and touch position change per frame.
export function atmosphere() {
  const geometry = new T.BufferGeometry()
  const seeds = new T.BufferAttribute(new Float32Array(144 * 3), 3)
  geometry.setAttribute('position', seeds)
  const uniforms = {
    clock: { value: 0 },
    energy: { value: 0 },
    touch: { value: new T.Vector2() },
    dpi: { value: 1 },
    kind: { value: 0 },
    tint: { value: new T.Color() },
    drift: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `
   uniform float clock,energy,dpi,kind,drift;
   uniform vec2 touch;
   varying float light;
   void main(){
     float layer=position.z;
     float phase=layer*93.17;
     float speed=.012+.032*layer;
     vec2 p=position.xy;
     p.x+=sin(phase+clock*.39)*.041+clock*drift*speed;
     p.y+=clock*speed*(kind==1.?1.6:1.)+.038*sin(phase+clock*.64);
     p=mod(p+1.1,2.2)-1.1;
     float aspect=projectionMatrix[1][1]/projectionMatrix[0][0];
     vec2 delta=(p-touch)*vec2(aspect,1.);
     p+=(p-touch)*energy*exp(-dot(delta,delta)*7.)*.54;
     float z=11.-layer*1.8;
     gl_Position=projectionMatrix*vec4(p*vec2(aspect,1.)*z/projectionMatrix[1][1],-z,1.);
     float pulse=.5+.5*sin(phase+clock*(1.3+layer));
     light=(.35+.62*pulse)*(.48+.52*layer)*(1.+energy*.28);
     gl_PointSize=dpi*(6.+layer*layer*18.)*(.82+.25*pulse);
   }`,
    fragmentShader: `
   uniform vec3 tint;
   uniform float kind;
   varying float light;
   void main(){
     vec2 p=gl_PointCoord*2.-1.;
     float r=length(p);
     if(r>1.) discard;
     float glow=exp(-r*r*5.);
     float core=1.-smoothstep(.04,.23,r);
     if(kind==1.){
       core=.48*(1.-smoothstep(.01,.12,abs(r-.6)))+
         .86*(1.-smoothstep(.04,.2,length(p+vec2(.24,.29))));
       glow*=.38;
     }else if(kind==2.){
       core+=pow(1.-r,2.)*exp(-min(abs(p.x),abs(p.y))*17.);
     }
     gl_FragColor=vec4(mix(tint,vec3(1.),min(1.,core)*.78),light*(core+.32*glow));
     #include <colorspace_fragment>
   }`,
  })
  const mesh = new T.Points(geometry, material)
  mesh.frustumCulled = false
  let touched = -Infinity
  function reset(sound) {
    touched = -Infinity
    uniforms.touch.value.set(0, 0)
    const water = sound.category === '水聲' || sound.model === 'w'
    const sparks = ['敲擊', '視覺', '日常', '解壓'].includes(sound.category)
    uniforms.kind.value = water ? 1 : sparks ? 2 : 0
    uniforms.tint.value.setHSL(
      water
        ? 0.51 + Math.random() * 0.08
        : sparks
          ? (sound.id * 0.618) % 1
          : 0.065 + Math.random() * 0.09,
      0.93,
      0.59,
    )
    uniforms.drift.value = Math.random() * 0.6 - 0.3
    for (let i = 0; i < seeds.count; i++)
      seeds.setXYZ(
        i,
        Math.random() * 2.2 - 1.1,
        Math.random() * 2.2 - 1.1,
        Math.random(),
      )
    seeds.needsUpdate = true
  }
  function stir(x, y, time) {
    touched = time
    uniforms.touch.value.set(x, 2 * y - 1)
  }
  function update(time, level, ratio, aspect) {
    uniforms.clock.value = time
    uniforms.energy.value = level + Math.exp(-Math.max(0, time - touched) * 3.7)
    uniforms.dpi.value = ratio
    geometry.setDrawRange(
      0,
      Math.min(seeds.count, Math.round(46 + aspect * 48)),
    )
  }
  return { mesh, reset, update, stir }
}
