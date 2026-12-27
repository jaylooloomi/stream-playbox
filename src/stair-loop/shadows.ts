import * as T from "three";

// Two clipped footprints let a jump cast on both sides of a riser.
// On the return track the same mesh is tangent to the local deck.
export function footprintShadows(scene: T.Scene, capacity: number) {
  const geometry = new T.PlaneGeometry(1, 1);
  const mask = new T.InstancedBufferAttribute(
    new Float32Array(capacity * 3 * 4),
    4,
  );
  geometry.setAttribute("clipShade", mask);
  const mesh = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
    attribute vec4 clipShade;
    varying vec2 local;
    varying vec4 limits;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);
      local=position.xy*2.;
      limits=vec4(p.x,clipShade.xyz);
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
      fragmentShader: `
    varying vec2 local;
    varying vec4 limits;
    void main(){
      if(limits.x<limits.y || limits.x>limits.z)discard;
      float falloff=max(0.,1.-dot(local,local));
      gl_FragColor=vec4(.025,.105,.20,limits.w*falloff*falloff);
    }`,
    }),
    capacity * 3,
  );
  mesh.material.forceSinglePass = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const stamp = new T.Object3D();
  function add(
    p: T.Vector3,
    height: number,
    tilt: number,
    heading: number,
    ground: number,
    left = -20,
    right = 20,
  ) {
    const spread = Math.min(1.4, height);
    stamp.position.set(
      p.x + 0.075 + spread * 0.19,
      ground + 0.013,
      p.z - 0.045 - spread * 0.09,
    );
    stamp.rotation.set(-Math.PI / 2 + tilt, heading, 0, "YXZ");
    stamp.scale.set(0.88 + spread * 0.19, 1.08 + spread * 0.21, 1);
    stamp.updateMatrix();
    mask.setXYZW(mesh.count, left, right, 0.53 / (1 + spread * 1.9), 0);
    mesh.setMatrixAt(mesh.count++, stamp.matrix);
  }
  return {
    begin() {
      mesh.count = 0;
    },
    stairs(p: T.Vector3) {
      const nearest = Math.round((p.x + 4) / 0.8);
      for (
        let k = Math.max(0, nearest - 1);
        k <= Math.min(nearest + 1, 10);
        k++
      ) {
        const h = p.y - k * 0.32,
          x = k * 0.8 - 4;
        if (h < -0.001 || Math.abs(p.x - x) > 0.99) continue;
        add(p, Math.max(0, h), 0, 0, k * 0.32, x - 0.395, x + 0.395);
      }
    },
    slide(p: T.Vector3, heading: number, slope: number, height: number) {
      add(p, height, slope, heading, p.y);
    },
    end() {
      mask.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
