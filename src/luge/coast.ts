import * as T from "three";

// World-space rays keep the sky and sea aligned when the camera changes.
const noise = new Uint8Array(256 * 256);
let state = 9214;
for (let i = 0; i < noise.length; i++) {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  noise[i] = state >>> 24;
}
const field = new T.DataTexture(noise, 256, 256, T.RedFormat);
field.wrapS = field.wrapT = T.RepeatWrapping;
field.generateMipmaps = true;
field.minFilter = T.LinearMipmapLinearFilter;
field.magFilter = T.LinearFilter;
field.needsUpdate = true;
const uniforms = {
  field: { value: field },
  elapsed: { value: 0 },
  zenith: { value: new T.Color() },
  horizon: { value: new T.Color() },
  deep: { value: new T.Color() },
  lightDir: { value: new T.Vector3() },
  glow: { value: new T.Color() },
};
const material = new T.ShaderMaterial({
  uniforms,
  depthWrite: false,
  side: T.BackSide,
  vertexShader: `
 varying vec3 ray;
 void main(){
 ray=position;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position.z=gl_Position.w;
 }`,
  fragmentShader: `
 uniform sampler2D field;
 uniform float elapsed;
 uniform vec3 horizon,zenith,lightDir,glow,deep;
 varying vec3 ray;
 float grain(vec2 p){return texture2D(field,p/256.).r;}
 void main(){
 vec3 d=normalize(ray);
 float facing=max(0.,dot(d,lightDir));
 vec3 sky;
 if(d.y>=0.){
 sky=mix(horizon,zenith,smoothstep(-.02,.5,d.y));
 vec2 uv=d.xz*3./max(.06,d.y+.04)+vec2(elapsed*.038,0.);
 float cloud=grain(uv)*.53+grain(uv*2.17)*.27+grain(uv*4.51)*.14+grain(uv*9.4)*.06;
 float mask=smoothstep(.44,.68,cloud)*smoothstep(.018,.23,d.y);
 sky=mix(sky,mix(horizon,vec3(1.),cloud*.78),mask*.75);
 sky+=glow*(.38*pow(facing,20.)+.95*pow(facing,410.)+3.*smoothstep(.9993,.99955,facing));
 } else {
 float dist=(-152.5-cameraPosition.y)/min(d.y,-.001);
 vec2 ocean=cameraPosition.xz+dist*d.xz;
 vec2 p=ocean*vec2(.15,.64);
 float swell=grain(p*.22+elapsed*vec2(.07,.42));
 float ripple=grain(p+elapsed*vec2(-.13,.84));
 float glitter=grain(vec2(d.x*85.,d.y*235.)+elapsed*vec2(.8,1.8));
 float wave=(swell-.5)*.22+(ripple-.5)*.34+(glitter-.5)*.12;
 vec3 normal=normalize(vec3(wave*.6,1.,wave));
 float light=max(0.,dot(reflect(d,normal),lightDir));
 vec3 water=mix(deep,horizon,.13+.22*swell+.09*ripple);
 water+=glow*(.38*pow(light,28.)+2.1*pow(light,240.));
 float rim=smoothstep(0.,.17,-d.y);
 float shine=pow(max(dot(normalize(d.xz),normalize(lightDir.xz)),0.),160.);
 water+=glow*shine*(.08+smoothstep(.56,.75,glitter)*1.1);
 sky=mix(horizon,water,.38+.62*rim);
 }
 gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
});
export const coast = new T.Group();
// The water plane covers most of the frame downhill. Let opaque objects
// populate depth before running its wave and reflection shader. The dome
// remains last within this group, and transparent effects still follow it.
coast.renderOrder = 1;
const dome = new T.Mesh(new T.BoxGeometry(2, 2, 2), material);
dome.frustumCulled = false;
dome.renderOrder = 10;
// Also draw the sea at its physical depth, so submerged rocks and cliffs
// disappear below the waterline. The dome continues it to the horizon.
const sea = new T.Mesh(
  new T.PlaneGeometry(3000, 3000),
  new T.ShaderMaterial({
    uniforms,
    fragmentShader: material.fragmentShader,
    vertexShader: `
 varying vec3 ray;
 void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 ray=world.xyz-cameraPosition;
 gl_Position=projectionMatrix*viewMatrix*world;
 }`,
  }),
);
sea.rotation.x = -Math.PI / 2;
sea.position.set(0, -152.5, -500);
coast.add(dome, sea);
export function atmosphere(theme: number, haze: number) {
  uniforms.horizon.value.set(haze);
  uniforms.zenith.value.set([0x187ade, 0x683f91, 0x527ba3][theme]);
  uniforms.deep.value.set([0x006a8e, 0x21456b, 0x184f74][theme]);
  uniforms.lightDir.value.set(0.39, [0.32, 0.095, 0.23][theme], -1).normalize();
  uniforms.glow.value.set([0xfff5ce, 0xff993f, 0xfff9e7][theme]);
}
export function weatherTime(seconds: number) {
  uniforms.elapsed.value = seconds;
}
