import * as T from 'three';
import type { Point } from './design';

// The pull runs from the tabbed top-right corner to the bottom-left one.
const pull = new T.Vector2(-0.55, -0.835).normalize();
const reach = 700;

// How far a drag has moved the fold. The fold sits halfway between the corner
// and the finger, with some help so one thumb-length is enough.
export function peelAmount(from: Point, to: Point) {
  const along = (to.x - from.x) * pull.x - (to.y - from.y) * pull.y;
  return Math.max(0, Math.min(1, (along * 0.95) / (reach * 2)));
}

// The factory liner over a finished screen film. One transparent quad folds
// the sheet across a moving line, so there is no mesh to deform or upload.
export function protectiveLiner(stage: T.Group) {
  const fold = { value: -reach }, fade = { value: 0 };
  const mesh = new T.Mesh(new T.PlaneGeometry(2200, 2600), new T.ShaderMaterial({
    uniforms: { fold, fade, pull: { value: pull } },
    transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `
    varying vec2 p;
    void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
    varying vec2 p; uniform float fold,fade; uniform vec2 pull;
    float box(vec2 q,vec2 size,float r){ q=abs(q)-size+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
    float tab(vec2 q){ return box(q-vec2(214.,622.),vec2(66.,58.),24.); }
    float sheet(vec2 q){ return min(box(q,vec2(300.,600.),56.),tab(q)); }
    float inside(vec2 q){ float d=sheet(q),aa=max(fwidth(d),.75); return 1.-smoothstep(-aa,aa,d); }
    vec4 over(vec4 a,vec4 b){ float o=a.a+b.a*(1.-a.a); return vec4((a.rgb*a.a+b.rgb*b.a*(1.-a.a))/max(o,.001),o); }
    vec4 film(vec2 q){
      if(tab(q)<0.){
        vec2 a=q-vec2(214.,640.);
        // A small arrow points into the pull.
        float shaft=abs(a.x-a.y)*.7071,along=(a.x+a.y)*.7071;
        float mark=step(shaft,4.)*step(abs(along),22.)
          +step(abs(a.x+15.),4.)*step(abs(a.y+4.),15.)+step(abs(a.y+15.),4.)*step(abs(a.x+4.),15.);
        return vec4(mix(vec3(1.,.42,.28),vec3(1.),min(1.,mark)),.96);
      }
      float haze=.5+.5*sin((q.x+q.y)*.011);
      float weave=step(.93,fract((q.x-q.y)/92.))*step(.5,fract((q.x+q.y)/46.));
      return vec4(mix(vec3(.60,.80,.97),vec3(.86,.94,1.),haze),.30+.12*haze+.20*weave);
    }
    void main(){
      float d=dot(p,pull)-fold;
      vec4 result=vec4(0.);
      if(d>0.){
        float body=inside(p);
        result=film(p); result.a*=body;
        vec2 mirrored=p-2.*d*pull;
        float flap=inside(mirrored);
        // Shade the still-flat sheet and phone under the lifted flap.
        float under=inside(mirrored+pull*34.+vec2(-10.,16.));
        result=over(vec4(.20,.16,.30,.26*under*exp(-d/420.)),result);
        // Cylindrical bend near the fold, then a flat, frosted back.
        float bend=clamp(d/92.,0.,1.);
        float light=.80+.20*sin(bend*1.5708)+.16*exp(-pow((d-34.)/15.,2.));
        vec4 back=film(mirrored);
        vec3 frosted=mix(back.rgb,vec3(.96,.98,1.),tab(mirrored)<0.?.25:.55)*light;
        result=over(vec4(frosted,flap*(tab(mirrored)<0.?.98:.80)),result);
      }else{
        // Freshly exposed glass catches the light beside the fold.
        result=vec4(1.,1.,1.,box(p,vec2(300.,600.),56.)<0.?.42*exp(d/26.):0.);
      }
      gl_FragColor=vec4(result.rgb,result.a*fade);
      #include <colorspace_fragment>
    }`,
  }));
  mesh.layers.set(1);
  mesh.position.z = 120;
  mesh.renderOrder = 205;
  mesh.visible = false;
  stage.add(mesh);
  let amount = 0, target = 0, base = 0, held = false, age = 0;
  const liner = {
    active: false,
    get amount() { return amount; },
    get held() { return held; },
    show() {
      liner.active = true;
      amount = target = age = 0;
      held = false;
    },
    clear() {
      liner.active = held = false;
      mesh.visible = false;
    },
    hide() { mesh.visible = false; },
    // A new grip continues from the current fold. Once committed it runs free.
    grab() {
      if (!liner.active || held || target === 1) return false;
      base = amount;
      held = true;
      return true;
    },
    drag(distance: number) { if (held) amount = target = Math.min(1, base + distance); },
    // A short tug settles back. A committed pull finishes by itself.
    release(cancelled = false) {
      if (!held) return;
      held = false;
      target = !cancelled && amount > 0.16 ? 1 : 0;
    },
    set(value: number) { amount = target = value; },
    // Returns true on the frame the sheet comes free.
    step(dt: number) {
      if (!liner.active) return false;
      age += dt;
      if (!held && amount !== target) {
        const speed = (target ? 1.5 + amount * 1.6 : 2.4) * dt;
        amount += Math.max(-speed, Math.min(speed, target - amount));
      }
      // Lift the tab slightly while it waits to be noticed.
      const beckon = amount || held ? 0 : 0.035 + 0.02 * Math.sin(age * 4);
      fold.value = -reach + (amount + beckon) * reach * 2;
      fade.value = Math.min(1, age * 5) * Math.min(1, (1 - amount) * 5);
      mesh.visible = true;
      if (amount < 1) return false;
      liner.clear();
      return true;
    },
  };
  return liner;
}
