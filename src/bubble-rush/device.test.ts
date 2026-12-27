import * as THREE from 'three';
import { expect, it, vi } from 'vitest';
import { buildDevice, supportHeight } from './device';
import { designShell } from './shells';

it('keeps the actual shell or handle in contact with the mat at different tilts', () => {
  // 圖示貼圖不影響機身幾何。
  const noop = () => {};
  const ctx = { beginPath: noop, moveTo: noop, lineTo: noop, arc: noop, closePath: noop, stroke: noop, fill: noop };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
  try {
    for (const shape of ['bear', 'pad', 'dino', 'robot'] as const) {
      const device = buildDevice({ ...designShell(13, 0), shape });
      for (const [tilt, roll, yaw] of [[0.16, 0, 0.12], [0.46, -0.04, -0.1], [0.38, 1.57, 0.05]]) {
        const body = device.group;
        body.rotation.set(-Math.PI / 2 + tilt, roll, yaw);
        body.position.y = 0.03 + supportHeight(body, body.rotation);
        expect(new THREE.Box3().setFromObject(body, true).min.y).toBeCloseTo(0.03, 5);
      }
      device.dispose();
    }
  } finally {
    vi.unstubAllGlobals();
  }
});
