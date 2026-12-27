import { Box3, Texture } from 'three';
import { expect, it, vi } from 'vitest';
import { THEME_COUNT } from '../config';
import { Simulation, initialState } from '../simulation';
import { PlatformViews } from './platforms';

// These tests only need the geometry. Skip the conveyor's canvas in Node.
vi.mock('./geo', async (original) => ({
  ...await original<typeof import('./geo')>(),
  canvasTexture: () => new Texture(),
}));

it('各主題的最高刺尖都與腳底受傷判定線齊平', () => {
  const views = new PlatformViews();
  const p = { ...new Simulation(1).tower.rows[0].platforms[0], kind: 'spike' as const };
  for (let theme = 0; theme < THEME_COUNT; theme++) {
    views.show(p, theme);
    expect(new Box3().setFromObject(views.group).max.y).toBeCloseTo(-p.y, 5);
    views.clear();
  }
});

it('落地造成的下沉會同步反映在角色和陰影所用的接觸面', () => {
  const views = new PlatformViews();
  const p = new Simulation(1).tower.rows[0].platforms[0];
  views.show(p, 0);
  views.kick(p.id, 1);
  views.update(1 / 60, 0, initialState());
  const offset = views.surfaceOffset(p.id, p.x);
  expect(offset).toBeLessThan(0);
  expect(new Box3().setFromObject(views.group).max.y).toBeCloseTo(-p.y + offset, 5);
});
