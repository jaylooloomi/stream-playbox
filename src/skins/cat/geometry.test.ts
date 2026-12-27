import * as THREE from 'three';
import { expect, it, vi } from 'vitest';
import { createCatItemMesh } from './itemModels';
import { FloorShatterSystem } from './floorShatterSystem';
import { CAT_ITEM_MAP, CAT_ITEMS } from './tuning';

vi.mock('./proceduralMaps', () => ({
  createLiquidSplatterTexture: () => new THREE.Texture(),
  createCrackedScreenTexture: () => new THREE.Texture(),
  createCeramicBumpTexture: () => new THREE.Texture(),
  createMonitorScreenTexture: () => new THREE.Texture(),
}));

const bounds = (object: THREE.Object3D) => new THREE.Box3().setFromObject(object, true);

it('keeps glasses supported at the rims and the ends of both temples, with hinges attached', () => {
  const frame = createCatItemMesh('glasses').children[0];
  frame.updateWorldMatrix(true, true);
  for (const offset of [0, 4]) {
    const [rim, , hinge, arm] = frame.children.slice(offset, offset + 4);
    expect(bounds(rim).min.y).toBeCloseTo(0, 3);
    expect(bounds(hinge).containsPoint(arm.localToWorld(new THREE.Vector3(0, 0, 0.051)))).toBe(true);
    expect(bounds(arm).min.y).toBeCloseTo(0, 3);
  }
});

it('settles the broken mug handle, screen, keys and shards on the floor', () => {
  const world = new THREE.Scene();
  const drops = new FloorShatterSystem(world);
  const wreckage = world.getObjectByName('PersistentFloorWreckage')!;
  for (const id of ['mug', 'laptop']) {
    const item = createCatItemMesh(id);
    item.position.set(0.21, 0.74, 0.19);
    world.add(item);
    drops.launchItem(item, CAT_ITEM_MAP.get(id)!);
    for (let i = 0; i < 150; i++) drops.step(1 / 60);
    expect(wreckage.children.length).toBeGreaterThan(1);
    for (const piece of wreckage.children) {
      if (piece instanceof THREE.Mesh && piece.geometry instanceof THREE.PlaneGeometry) continue;
      expect(bounds(piece).min.y).toBeCloseTo(0, 4);
    }
    drops.clear();
  }
  drops.dispose();
});

it.each([false, true])('shatters only on first floor contact (Rapier = %s)', async (rapier) => {
  const world = new THREE.Scene();
  const impact = vi.fn();
  const drops = new FloorShatterSystem(world, impact);
  if (rapier) {
    drops.initLazy(0.74, 0.215);
    await vi.waitFor(() => expect(drops.isRapierReady()).toBe(true), { timeout: 5000 });
  }
  for (const item of CAT_ITEMS) {
    const mesh = createCatItemMesh(item.id);
    mesh.position.set(0.206, 0.74, 0.195);
    mesh.rotation.z = -0.32;
    world.add(mesh);
    drops.launchItem(mesh, item);
    for (let i = 0; drops.hasActiveDrops() && i < 120; i++) {
      drops.step(1 / 60);
      if (drops.hasActiveDrops()) expect(bounds(mesh).min.y, item.id).toBeGreaterThanOrEqual(-1e-5);
    }
    expect(impact, item.id).toHaveBeenCalledTimes(1);
    expect(bounds(mesh).min.y, item.id).toBeLessThanOrEqual(0.001);
    impact.mockClear();
    drops.clear();
  }
  drops.dispose();
});
