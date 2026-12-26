import * as THREE from 'three';
import { EngineSnapshot } from '../../engine';
import { GameSceneAdapter, SkinItemVisual } from '../types';
import { SNACK_ITEM_MAP } from './tuning';

const FLOOR_Y = -1.15;
const TEACHER_Y = -0.35;

/**
 * Classroom placeholder 3D scene for Skin #2: Snack Sneak (上課偷吃零食).
 * Demonstrates swapping the entire game (Teacher + Blackboard + School Desk + Snacks)
 * while running on the exact same HideSightEngine without touching a single line of engine code.
 */
export class SnackGameScene implements GameSceneAdapter {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private teacherGroup = new THREE.Group();
  private teacherYaw = Math.PI;
  private teacherHead = new THREE.Group();
  private teacherRightArm = new THREE.Group();
  private teacherVisionCone!: THREE.Mesh;

  private snackMesh!: THREE.Mesh;
  private snackShadow!: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  private snackRestHeight = 0;
  private snackLift = 0;
  private fallSpeed = 0;
  private notebookMesh!: THREE.Mesh;
  private currentSnackId = '';
  private time = 0;
  private shake = 0;
  private onCrashImpact?: (spec: SkinItemVisual) => void;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    onCrashImpact?: (spec: SkinItemVisual) => void
  ) {
    this.container = container;
    this.onCrashImpact = onCrashImpact;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xedf4ec);

    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 40);
    this.camera.position.set(0, 2.2, 5.4);
    this.camera.lookAt(0, 0.9, -0.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.handleResize();
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5c0, 1.0));
    const dir = new THREE.DirectionalLight(0xfff6e5, 1.2);
    dir.position.set(-3, 6, 4);
    this.scene.add(dir);

    this.buildClassroom();
    this.buildTeacher();
    this.buildStudentDesk();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
  }

  private buildClassroom(): void {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 14),
      new THREE.MeshStandardMaterial({ color: 0xb3ad99, roughness: 0.94 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = FLOOR_Y;
    this.scene.add(floor);

    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 11),
      new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.9 })
    );
    wall.position.set(0, 2.8, -4.6);
    this.scene.add(wall);

    // Classic green chalkboard
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 2.6, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x22543d, roughness: 0.85 })
    );
    board.name = 'Blackboard';
    board.position.set(0, 2.25, -4.5);
    this.scene.add(board);

    const chalkLedge = new THREE.Mesh(
      new THREE.BoxGeometry(7.0, 0.14, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xb7791f, roughness: 0.65 })
    );
    chalkLedge.position.set(0, 0.92, -4.42);
    this.scene.add(chalkLedge);
  }

  private buildTeacher(): void {
    const suit = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xfad2b4, roughness: 0.65 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.7 });

    this.teacherGroup.position.set(0, TEACHER_Y, -3.55);
    this.teacherGroup.rotation.y = Math.PI;

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.52, 1.45, 16), suit);
    body.position.y = 0.75;
    this.teacherGroup.add(body);
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 24),
      new THREE.MeshBasicMaterial({ color: 0x302314, transparent: true, opacity: 0.16, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = FLOOR_Y - TEACHER_Y + 0.001;
    this.teacherGroup.add(shadow);

    for (const x of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.8, 12), suit);
      leg.position.set(x, -0.28, 0);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.14, 0.4), hair);
      shoe.position.set(x, FLOOR_Y - TEACHER_Y + 0.07, 0.06);
      this.teacherGroup.add(leg, shoe);
    }

    this.teacherHead.position.y = 1.85;
    this.teacherGroup.add(this.teacherHead);
    this.teacherHead.add(new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), skin));

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
      hair
    );
    hairCap.position.y = 0.025;
    this.teacherHead.add(hairCap);

    // Glasses on teacher face (+Z)
    for (const ex of [-0.14, 0.14]) {
      const frame = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.018, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0x111827 })
      );
      frame.position.set(ex, 0.03, 0.36);
      this.teacherHead.add(frame);
    }

    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.7, 8, 8), suit);
    leftArm.position.set(0.51, 0.92, 0);
    this.teacherGroup.add(leftArm);

    // The chalk tip stays in the board plane (z = -4.45) as the shoulder swings.
    // Putting the right arm on local -X makes it swing away from the board on a turn.
    this.teacherRightArm.position.set(-0.46, 1.27, 0.05);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.7, 8, 8), suit);
    arm.rotation.x = Math.atan2(0.64, 0.4);
    arm.position.set(0, 0.2, 0.32);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), skin);
    hand.position.set(0, 0.4, 0.64);
    const chalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0xfffef8 })
    );
    chalk.name = 'Chalk';
    chalk.rotation.x = Math.PI / 2;
    chalk.position.set(0, 0.4, 0.77);
    this.teacherRightArm.add(arm, hand, chalk);
    this.teacherGroup.add(this.teacherRightArm);

    const coneGeom = new THREE.ConeGeometry(1.8, 4.4, 22, 1, true);
    coneGeom.translate(0, -2.2, 0);
    coneGeom.rotateX(-Math.PI / 2);
    this.teacherVisionCone = new THREE.Mesh(
      coneGeom,
      new THREE.MeshBasicMaterial({
        color: 0xe63946,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.teacherVisionCone.position.set(0, 1.85, 0.35);
    this.teacherGroup.add(this.teacherVisionCone);

    this.scene.add(this.teacherGroup);
  }

  private buildStudentDesk(): void {
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.2, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xd8b080, roughness: 0.65 })
    );
    desk.position.set(0, -0.1, 0.65);
    this.scene.add(desk);
    const legHeight = -0.2 - FLOOR_Y;
    const leg = new THREE.BoxGeometry(0.14, legHeight, 0.14);
    for (const x of [-2, 2]) {
      for (const z of [-0.1, 1.35]) {
        const support = new THREE.Mesh(leg, desk.material);
        support.position.set(x, FLOOR_Y + legHeight / 2, z);
        this.scene.add(support);
      }
    }

    // Open notebook (used when acting innocent!)
    this.notebookMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.05, 0.78),
      new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.85 })
    );
    this.notebookMesh.position.set(-0.6, 0.025, 0.45);
    this.scene.add(this.notebookMesh);

    // Placeholder snack pouch/bite
    this.snackMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.4 })
    );
    // Rest on a flat face rather than balancing on a single edge.
    const geometry = this.snackMesh.geometry;
    const normal = new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal, 0);
    geometry.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(normal.normalize(), new THREE.Vector3(0, -1, 0))
    );
    geometry.computeBoundingBox();
    this.snackRestHeight = -geometry.boundingBox!.min.y;
    this.snackMesh.position.set(0.65, this.snackRestHeight, 0.45);
    this.scene.add(this.snackMesh);
    this.snackShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.26, 24),
      new THREE.MeshBasicMaterial({ color: 0x302314, transparent: true, depthWrite: false })
    );
    this.snackShadow.rotation.x = -Math.PI / 2;
    this.snackShadow.position.set(0.65, 0.001, 0.45);
    this.scene.add(this.snackShadow);
  }

  launchCompletedItem(itemId: string): void {
    const spec = SNACK_ITEM_MAP.get(itemId);
    if (spec) this.onCrashImpact?.(spec);
    this.shake = 0.09;
  }

  triggerCaughtShake(): void {
    this.shake = 0.24;
  }

  clearFallingFX(): void {
    this.shake = 0;
    this.snackLift = this.fallSpeed = 0;
  }

  render(dtSec: number, snap: EngineSnapshot): void {
    const dt = Math.min(dtSec, 0.05);
    this.time += dt;

    // Color-code placeholder snack by item type
    if (this.currentSnackId !== snap.currentItem.id) {
      this.currentSnackId = snap.currentItem.id;
      const spec = SNACK_ITEM_MAP.get(this.currentSnackId);
      const color = spec?.shardColors[0] ?? 0xf4c430;
      (this.snackMesh.material as THREE.MeshStandardMaterial).color.setHex(color);
    }

    // Teacher animation driven by exact same 5-state watcher machine!
    const isCaught = snap.status === 'ended' && snap.endReason === 'caught';
    const turnAngle = snap.turnOutcome === 'fake_turn' ? Math.PI / 2 : Math.PI;
    const warningAngle = 0.85;
    let targetYaw = Math.PI;
    let coneOpacity = 0;
    if (isCaught || snap.watcherState === 'look') {
      targetYaw = 0;
      coneOpacity = 0.22;
    } else if (snap.watcherState === 'tell') {
      targetYaw = Math.PI - (0.4 + snap.watcherStateProgress * (warningAngle - 0.4));
    } else if (snap.watcherState === 'turning') {
      targetYaw = Math.PI - THREE.MathUtils.lerp(warningAngle, turnAngle, snap.watcherStateProgress);
    } else if (snap.watcherState === 'return') {
      targetYaw = Math.PI - turnAngle * (1 - snap.watcherStateProgress);
    }

    const inDangerZone = snap.status === 'playing' && snap.triggerLevel >= 0.7;
    // Teacher slightly twitches head when chewing noise enters the 70%+ danger zone!
    const teacherNoiseTwitch =
      inDangerZone && snap.watcherState === 'work'
        ? Math.sin(this.time * 28) * 0.14 * snap.triggerLevel
        : 0;

    this.teacherYaw += (targetYaw - this.teacherYaw) * Math.min(1, dt * 16);
    this.teacherGroup.rotation.y = this.teacherYaw;
    this.teacherHead.rotation.y = teacherNoiseTwitch;
    this.teacherRightArm.rotation.z =
      snap.watcherState === 'work' ? Math.sin(this.time * 10) * 0.25 : 0;
    const coneMat = this.teacherVisionCone.material as THREE.MeshBasicMaterial;
    coneMat.opacity += (coneOpacity - coneMat.opacity) * Math.min(1, dt * 14);

    // Snack shrinks/chomps while eating; vibrates intensely inside the 70%+ danger bonus zone!
    const eating = snap.status === 'playing' && snap.acting && snap.spawnCooldownMs === 0;
    const dangerJitter = eating && inDangerZone ? (Math.random() - 0.5) * 0.09 : 0;
    const targetScale = Math.max(0.28, 1 - snap.itemProgress * 0.72);
    this.snackMesh.scale.setScalar(targetScale);
    this.snackMesh.position.x = 0.65 + dangerJitter;
    const restY = this.snackRestHeight * targetScale;
    if (eating) {
      const biteY = 0.52 + Math.sin(this.time * 26) * 0.08;
      this.snackLift = THREE.MathUtils.damp(this.snackLift, biteY - restY, 22, dt);
      this.fallSpeed = 0;
      this.snackMesh.rotation.y += dt * (inDangerZone ? 11 : 6);
    } else if (snap.spawnCooldownMs > 0) {
      // A new snack starts on the desk even when the button stays held.
      this.snackLift = this.fallSpeed = 0;
    } else if (this.snackLift > 0) {
      this.fallSpeed += 9.81 * dt;
      this.snackLift = Math.max(0, this.snackLift - this.fallSpeed * dt);
    }
    this.snackMesh.position.y = restY + this.snackLift;
    this.snackShadow.position.x = this.snackMesh.position.x;
    this.snackShadow.scale.setScalar(targetScale);
    this.snackShadow.material.opacity = 0.26 / (1 + 6 * this.snackLift);

    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    this.shake *= Math.pow(0.02, dt);
    this.camera.position.set(sx, 2.2 + sy, 5.4);
    this.camera.lookAt(0, 0.9, -0.5);

    this.renderer.render(this.scene, this.camera);
  }

  private handleResize(): void {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.75 ? 56 : 44;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose(): void {
    this.resizeObserver.disconnect();
    this.renderer.dispose();
  }
}
