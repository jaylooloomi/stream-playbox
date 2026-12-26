import * as THREE from 'three';

/** 果塊正下方的柔和接觸陰影，讓水果看起來真的壓在砧板上。 */
export class ContactShadows {
  private readonly mesh: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();
  private readonly center = new THREE.Vector3();

  constructor(scene: THREE.Scene, private readonly max: number) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const g = canvas.getContext('2d')!;
    const fade = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    fade.addColorStop(0, 'rgba(30,36,24,1)');
    fade.addColorStop(0.55, 'rgba(30,36,24,.6)');
    fade.addColorStop(1, 'rgba(30,36,24,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 64, 64);
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, opacity: 0.45, depthWrite: false }),
      max,
    );
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 60;
    scene.add(this.mesh);
  }

  update(pieces: readonly THREE.Mesh[]): void {
    const count = Math.min(this.max, pieces.length);
    for (let i = 0; i < count; i++) {
      const { geometry, position, quaternion } = pieces[i];
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      const { center, radius } = geometry.boundingSphere!;
      this.center.copy(center).applyQuaternion(quaternion).add(position);
      // 離板越高陰影越小，飛起來就消失
      const near = THREE.MathUtils.clamp(1.9 - this.center.y / radius, 0, 1);
      this.dummy.position.set(this.center.x, 0.006, this.center.z);
      this.dummy.scale.setScalar(Math.max(0.001, radius * 1.75 * near));
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.count = count;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
