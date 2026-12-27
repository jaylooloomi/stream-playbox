import * as T from "three";

const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (t) => Math.max(0, Math.min(1, t));

// Hold a wider view while the habitat grows, then return without a cut.
export function revealShot(age) {
  if (!(age >= 0 && age < 3.6)) return 0;
  return smooth(clamp(age / 0.7)) * (1 - smooth(clamp((age - 2) / 1.6)));
}
export function openingShot(age) {
  return 1 - smooth(clamp(age / 4.6));
}

// The payoff for a completed recipe: a light wave, flash and title.
export function habitatReveal(scene, banner) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: { tint: { value: new T.Color() }, age: { value: 0 } },
    vertexShader: `varying vec2 at;
void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 at;uniform vec3 tint;uniform float age;
void main(){
 float d=length(at),front=1.-pow(1.-min(age/1.25,1.),3.);
 float ring=smoothstep(front-.2,front,d)*(1.-smoothstep(front,front+.025,d));
 float pool=(1.-smoothstep(0.,.5,d))*exp(-age*3.2);
 gl_FragColor=vec4(tint*(ring*2.2+pool*1.3)*pow(1.-min(age/1.25,1.),.8),1.);
 #include <colorspace_fragment>
}`,
  });
  const wave = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  wave.rotation.x = -Math.PI / 2;
  wave.scale.setScalar(9);
  wave.visible = false;
  scene.add(wave);
  let born = -10;
  const [label, title, spells] = banner.children;
  return {
    start({ title: name, recipe, note, color }, pos, time) {
      born = time;
      wave.position.set(pos.x, 0.19, pos.z);
      material.uniforms.tint.value.set(color);
      label.textContent = note;
      title.textContent = name;
      spells.textContent = recipe;
      banner.style.setProperty(
        "--gem",
        "#" + color.toString(16).padStart(6, "0"),
      );
      banner.hidden = false;
      // Restart the title when players chain another recipe immediately.
      banner.classList.remove("show");
      void banner.offsetWidth;
      banner.classList.add("show");
    },
    clear() {
      born = -10;
      banner.hidden = true;
      wave.visible = false;
    },
    update(time, reduced) {
      const age = time - born;
      wave.visible = !reduced && age >= 0 && age < 1.25;
      material.uniforms.age.value = Math.max(0, age);
      if (!banner.hidden && age > 3.4) banner.hidden = true;
      return {
        shot: reduced ? 0 : revealShot(age),
        flash: reduced || age < 0 ? 0 : Math.exp(-age * 3),
        color: material.uniforms.tint.value,
      };
    },
  };
}
