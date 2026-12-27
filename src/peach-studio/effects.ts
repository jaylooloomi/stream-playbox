import * as T from 'three';

type Bit = {
  x: number; y: number; vx: number; vy: number; gravity: number;
  w: number; h: number; angle: number; spin: number; grow: number;
  age: number; life: number; color: T.Color; kind: number;
};
const capacity = 128;

// One pooled draw call. It is hidden whenever nothing is in flight.
export class Effects {
  private bits: Bit[] = [];
  private look = new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
  private mesh: T.InstancedMesh;
  private place = new T.Object3D();

  constructor(parent: T.Object3D, private calm: () => boolean) {
    const geometry = new T.PlaneGeometry(2, 2);
    geometry.setAttribute('look', this.look);
    this.mesh = new T.InstancedMesh(geometry, new T.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      vertexShader: `
      attribute vec2 look; varying vec2 vLook; varying vec2 q; varying vec3 tint;
      void main(){
        q=position.xy; vLook=look; tint=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 vLook; varying vec2 q; varying vec3 tint;
      void main(){
        float r=length(q),a=1.; vec3 color=tint;
        if(vLook.x<.5){
          // Expanding ring of displaced air around a pressed sticker.
          a=smoothstep(.66,.88,r)*(1.-smoothstep(.88,1.,r));
        }else if(vLook.x<1.5){
          // A lit water bead.
          a=1.-smoothstep(.86,1.,r);
          color=mix(tint,vec3(1.),.85*(1.-smoothstep(.12,.4,length(q-vec2(-.3,.35)))));
          color*=1.-.3*smoothstep(.5,1.,r);
        }else color*=.86+.14*q.y;
        gl_FragColor=vec4(color,a*vLook.y);
        #include <colorspace_fragment>
      }`,
    }), capacity);
    this.mesh.setColorAt(0, new T.Color());
    this.mesh.layers.set(1);
    this.mesh.renderOrder = 220;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    parent.add(this.mesh);
  }
  private add(bit: Bit) {
    if (this.bits.length < capacity) this.bits.push(bit);
  }
  press(x: number, y: number, r: number, color: string) {
    if (this.calm()) return;
    const c = new T.Color(color);
    this.add({ x, y, vx: 0, vy: 0, gravity: 0, w: r, h: r, angle: 0, spin: 0, grow: 1.7,
      age: 0, life: 0.34, color: new T.Color('#fff'), kind: 0 });
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + Math.random() * 0.5, speed = 250 + Math.random() * 190;
      this.add({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, gravity: 0,
        w: 9, h: 9, angle: 0, spin: 0, grow: -0.9, age: 0, life: 0.4, color: c, kind: 1 });
    }
  }
  splash(x: number, y: number, r: number) {
    if (this.calm()) return;
    const side = Math.sign(x) || 1;
    for (let i = 0; i < 5; i++) {
      const size = 5 + r * (0.22 + Math.random() * 0.4);
      this.add({ x, y, vx: side * (90 + Math.random() * 330), vy: 60 + Math.random() * 330,
        gravity: 1150, w: size, h: size, angle: 0, spin: 0, grow: -0.4,
        age: 0, life: 0.5 + Math.random() * 0.2, color: new T.Color('#c9f0ff'), kind: 1 });
    }
  }
  celebrate(colors: string[], amount: number, spread: number) {
    if (this.calm()) return;
    for (let i = 0; i < amount; i++) {
      const side = i % 2 ? 1 : -1;
      this.add({ x: side * spread, y: -430 + Math.random() * 120,
        vx: -side * (60 + Math.random() * 620), vy: 900 + Math.random() * 850,
        gravity: 1350, w: 9 + Math.random() * 7, h: 14 + Math.random() * 12,
        angle: Math.random() * 6, spin: Math.random() * 16 - 8, grow: 0,
        age: -Math.random() * 0.25, life: 1.7 + Math.random() * 0.6,
        color: new T.Color(colors[i % colors.length]), kind: 2 });
    }
  }
  hide() { this.mesh.visible = false; }
  clear() { this.bits.length = 0; }
  // Returns true while the picture is still changing, including its last frame.
  step(dt: number) {
    if (!this.bits.length && !this.mesh.visible) return false;
    this.bits = this.bits.filter(b => (b.age += dt) < b.life);
    let n = 0;
    for (const b of this.bits) {
      if (b.age < 0) continue;
      b.vy -= b.gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.spin * dt;
      const f = b.age / b.life, scale = Math.max(0.01, 1 + b.grow * f);
      this.place.position.set(b.x, b.y, 0);
      this.place.rotation.z = b.angle;
      // Paper turns edge-on as it falls.
      const turn = b.kind === 2 ? Math.max(0.15, Math.abs(Math.cos(b.age * 9 + b.w))) : 1;
      this.place.scale.set(b.w * scale, b.h * scale * turn, 1);
      this.place.updateMatrix();
      this.mesh.setMatrixAt(n, this.place.matrix);
      this.mesh.setColorAt(n, b.color);
      this.look.setXY(n++, b.kind, b.kind === 0 ? 0.75 * (1 - f) : Math.min(1, (1 - f) * 3));
    }
    this.mesh.count = n;
    this.mesh.visible = this.bits.length > 0;
    this.mesh.instanceMatrix.needsUpdate = this.look.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    return true;
  }
}
