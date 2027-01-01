import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { HideSightEngine } from '../../engine';
import { SnackGameScene } from './scene';
import { buildSnack } from './snackModels';
import { SNACK_ENGINE_CONFIG } from './tuning';

// Keep the real Three.js geometry and scene graph, skipping only the browser canvas.
const render = vi.hoisted(() => vi.fn());
vi.mock('three', async (original) => ({
  ...(await original<typeof THREE>()),
  WebGLRenderer: class {
    setPixelRatio() {}
    setSize() {}
    dispose() {}
    render = render;
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  render.mockClear();
});

function setup() {
  vi.stubGlobal('window', { devicePixelRatio: 1 });
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const container = { clientWidth: 390, clientHeight: 844, appendChild() {} };
  const scene = new SnackGameScene(container as unknown as HTMLElement);
  const engine = new HideSightEngine(SNACK_ENGINE_CONFIG);
  engine.start(42);
  const snap = engine.getSnapshot();
  scene.render(1 / 60, snap);
  const world: THREE.Scene = render.mock.calls[0][0];
  return { scene, snap, world };
}

it('grounds a full and partially eaten snack, including after releasing the input', () => {
  const { scene, snap, world } = setup();
  const food = world.getObjectByName('Snack')!;
  const frame = (itemProgress: number, acting: boolean) => {
    scene.render(1 / 60, { ...snap, itemProgress, acting });
    return new THREE.Box3().setFromObject(food, true).min.y;
  };
  expect(frame(0, false)).toBeCloseTo(0, 5);
  for (let i = 1; i <= 18; i++) expect(frame(i / 20, true)).toBeGreaterThan(0);
  const height = frame(0.9, false);
  expect(height).toBeGreaterThan(0);
  for (let i = 0; i < 30; i++) expect(frame(0.9, false)).toBeGreaterThanOrEqual(-1e-6);
  expect(frame(0.9, false)).toBeCloseTo(0, 5);
  scene.dispose();
});

it('reaches the board when writing and never faces the class on a half-turn', () => {
  const { scene, snap, world } = setup();
  const teacher = world.children.find(o => o instanceof THREE.Group)!;
  teacher.updateWorldMatrix(true, true);
  const chalk = teacher.getObjectByName('Chalk')!;
  const board = world.getObjectByName('Blackboard')!;
  const boardZ = new THREE.Box3().setFromObject(board).max.z;
  expect(new THREE.Box3().setFromObject(chalk, true).min.z).toBeCloseTo(boardZ, 5);
  for (const state of ['turning', 'return'] as const) {
    for (let i = 0; i <= 15; i++) {
      scene.render(1 / 60, {
        ...snap, watcherState: state, watcherStateProgress: i / 15, turnOutcome: 'fake_turn',
      });
      expect(teacher.rotation.y).toBeGreaterThanOrEqual(Math.PI / 2);
      expect(new THREE.Box3().setFromObject(chalk, true).min.z).toBeGreaterThanOrEqual(boardZ - 1e-5);
    }
  }
  scene.dispose();
});

it('gives every snack its own model that sits on the desk', () => {
  const size = (id: string) => {
    const box = new THREE.Box3().setFromObject(buildSnack(id), true);
    expect(box.min.y).toBeCloseTo(0, 5);
    expect(box.max.x - box.min.x).toBeGreaterThan(0.4);
    expect(box.max.x - box.min.x).toBeLessThan(0.75);
    return box.max.y.toFixed(3);
  };
  expect(new Set(['gummy', 'cookie', 'chips', 'seaweed'].map(size)).size).toBe(4);
});
