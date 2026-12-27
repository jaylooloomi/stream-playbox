import * as T from "three";

const quad = `varying vec2 at;
void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const levels = 5;

function pass(uniforms, fragmentShader, blending = T.NoBlending) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: quad,
    fragmentShader,
    blending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

// Draw in linear HDR so only light sources brighter than paper white bloom,
// then grade once. The HUD is DOM and stays untouched.
export function finish(renderer) {
  const size = new T.Vector2();
  const options = { type: T.HalfFloatType, depthBuffer: false };
  const smooth = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: 4,
  });
  // Overloaded devices skip multisampling but keep the same colours.
  const plain = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
  const chain = Array.from(
    { length: levels },
    () => new T.WebGLRenderTarget(1, 1, options),
  );
  const shrink = pass(
    {
      map: { value: null },
      texel: { value: new T.Vector2() },
      first: { value: 0 },
    },
    `varying vec2 at;uniform sampler2D map;uniform vec2 texel;uniform float first;
vec3 tap(vec2 o){
 vec3 c=min(texture2D(map,at+o*texel).rgb,vec3(12.));
 if(first<.5)return c;
 float peak=max(c.r,max(c.g,c.b));
 return c*smoothstep(.92,1.7,peak);
}
void main(){
 vec3 c=tap(vec2(0.))*.25;
 c+=(tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.)))*.125;
 c+=(tap(vec2(-2.,0.))+tap(vec2(2.,0.))+tap(vec2(0.,-2.))+tap(vec2(0.,2.)))*.0625;
 gl_FragColor=vec4(c,1.);
}`,
  );
  const spread = pass(
    { map: { value: null }, texel: { value: new T.Vector2() } },
    `varying vec2 at;uniform sampler2D map;uniform vec2 texel;
void main(){
 vec3 c=texture2D(map,at).rgb*.25;
 for(int i=0;i<4;i++){
  float s=i<2?-1.:1.,t=i==0||i==2?-1.:1.;
  c+=texture2D(map,at+vec2(s,t)*texel).rgb*.0625;
 }
 c+=(texture2D(map,at+vec2(texel.x,0.)).rgb+texture2D(map,at-vec2(texel.x,0.)).rgb
  +texture2D(map,at+vec2(0.,texel.y)).rgb+texture2D(map,at-vec2(0.,texel.y)).rgb)*.125;
 gl_FragColor=vec4(c,1.);
}`,
    T.AdditiveBlending,
  );
  const grade = pass(
    {
      map: { value: null },
      glow: { value: null },
      night: { value: 0 },
      texel: { value: new T.Vector2() },
    },
    `varying vec2 at;uniform sampler2D map,glow;uniform float night;uniform vec2 texel;
float luma(vec3 c){return sqrt(dot(min(c,1.),vec3(.299,.587,.114)));}
// Smooth only high-contrast stair steps when multisampling is off.
vec3 edges(){
 vec3 m=texture2D(map,at).rgb;
 if(texel.x==0.)return m;
 float nw=luma(texture2D(map,at-texel*.5).rgb),se=luma(texture2D(map,at+texel*.5).rgb);
 float ne=luma(texture2D(map,at+texel*vec2(.5,-.5)).rgb),sw=luma(texture2D(map,at+texel*vec2(-.5,.5)).rgb);
 float mid=luma(m);
 float low=min(mid,min(min(nw,ne),min(sw,se))),high=max(mid,max(max(nw,ne),max(sw,se)));
 if(high-low<max(.045,high*.12))return m;
 vec2 d=vec2((sw+se)-(nw+ne),(nw+sw)-(ne+se));
 d/=min(abs(d.x),abs(d.y))+max((nw+ne+sw+se)*.03,.008);
 d=clamp(d,-6.,6.)*texel;
 vec3 a=.5*(texture2D(map,at-d/6.).rgb+texture2D(map,at+d/6.).rgb);
 vec3 b=.5*a+.25*(texture2D(map,at-d*.5).rgb+texture2D(map,at+d*.5).rgb);
 float l=luma(b);
 return l<low||l>high?a:b;
}
void main(){
 vec3 c=edges()+texture2D(glow,at).rgb*.2;
 // Leave midtones alone and roll only highlights towards white.
 vec3 over=max(c-.72,0.);
 c=min(c,.72)+.28*(1.-exp(-over/.28));
 float l=dot(c,vec3(.2126,.7152,.0722));
 // Vibrance lifts muted grass and haze more than the already vivid gems.
 float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
 c=mix(vec3(l),c,1.27-.2*smoothstep(.1,.6,chroma));
 c*=mix(vec3(.94,.985,1.07),vec3(1.05,1.01,.95),smoothstep(.03,.55,l));
 c=pow(max(c,0.),vec3(mix(1.13,1.04,night)))*1.07;
 vec2 edge=at-.5;
 c*=1.-.62*smoothstep(.2,.95,dot(edge,edge)*1.7);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 // One 8-bit step of noise prevents banding in the misty sky.
 gl_FragColor.rgb+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;
}`,
  );
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), grade);
  screen.frustumCulled = false;
  const stage = new T.Scene();
  stage.add(screen);
  const lens = new T.Camera();
  function blit(material, target) {
    screen.material = material;
    renderer.setRenderTarget(target);
    renderer.render(stage, lens);
  }
  return {
    render(scene, camera, low = false, night = 0) {
      renderer.getDrawingBufferSize(size);
      const world = low ? plain : smooth;
      world.setSize(size.x, size.y);
      // A softer quarter-size glow frees fill rate on overloaded devices.
      const shift = low ? 2 : 1;
      const used = chain.slice(0, low ? 3 : levels);
      used.forEach((target, i) =>
        target.setSize(
          Math.max(1, size.x >> (i + shift)),
          Math.max(1, size.y >> (i + shift)),
        ),
      );
      renderer.setRenderTarget(world);
      renderer.render(scene, camera);
      const autoClear = renderer.autoClear;
      const shadows = renderer.shadowMap.enabled;
      renderer.autoClear = false;
      renderer.shadowMap.enabled = false;
      let source = world;
      for (const [i, target] of used.entries()) {
        shrink.uniforms.map.value = source.texture;
        shrink.uniforms.texel.value.set(1 / source.width, 1 / source.height);
        shrink.uniforms.first.value = i ? 0 : 1;
        blit(shrink, target);
        source = target;
      }
      for (let i = used.length - 1; i > 0; i--) {
        spread.uniforms.map.value = chain[i].texture;
        spread.uniforms.texel.value.set(
          1 / chain[i].width,
          1 / chain[i].height,
        );
        blit(spread, chain[i - 1]);
      }
      grade.uniforms.map.value = world.texture;
      grade.uniforms.glow.value = chain[0].texture;
      grade.uniforms.night.value = night;
      if (low) grade.uniforms.texel.value.set(1 / size.x, 1 / size.y);
      else grade.uniforms.texel.value.set(0, 0);
      blit(grade, null);
      renderer.autoClear = autoClear;
      renderer.shadowMap.enabled = shadows;
    },
  };
}
