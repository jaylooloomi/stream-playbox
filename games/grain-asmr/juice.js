import * as T from 'three';
import { tr } from './lang.js';

// Landing feedback. Two ring meshes and a small pool of DOM labels, so a
// burst of deliveries never allocates scene objects.
export function makeJuice(scene, camera, zones) {
  const geometry = new T.RingGeometry(1.77, 1.86, 96);
  const rings = zones.map((zone) => {
    const m = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false }),
    );
    m.position.copy(zone.position);
    m.position.z = 0.02;
    m.renderOrder = 2;
    m.visible = false;
    scene.add(m);
    return m;
  });
  const life = [0, 0];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const labels = Array.from({ length: 6 }, () => {
    const n = document.createElement('span');
    n.className = 'gain';
    n.setAttribute('aria-hidden', 'true');
    document.body.append(n);
    return n;
  });
  let next = 0;
  function glow(side, right, strength = 1) {
    life[side] = strength;
    rings[side].material.color.set(right ? 0xffe2a8 : 0xe0603a);
  }
  function show(n, at, text, kind, size) {
    n.textContent = text;
    n.dataset.kind = kind;
    n.style.left = 50 + (50 * at.x) / camera.right + '%';
    n.style.top = 50 - (50 * (at.y - camera.position.y)) / camera.top + '%';
    const rise = reduce.matches ? 0 : -46;
    for (const a of n.getAnimations()) a.cancel();
    n.animate(
      [
        { opacity: 0, transform: `translate(-50%,-50%) scale(${size * 0.6})` },
        { opacity: 1, transform: `translate(-50%,-90%) scale(${size * 1.15})`, offset: 0.18 },
        { opacity: 1, transform: `translate(-50%,-110%) scale(${size})`, offset: 0.6 },
        { opacity: 0, transform: `translate(-50%,calc(-110% + ${rise}px)) scale(${size})` },
      ],
      { duration: kind === 'wrong' ? 1100 : 820, easing: 'ease-out' },
    );
  }
  return {
    glow,
    say(at, text) {
      show(labels[next++ % labels.length], at, text, 'wrong', 1);
    },
    beat(node) {
      if (!reduce.matches)
        node.animate([{ scale: 1.1 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
    },
    // chain is the streak after a hit, or the streak a miss just ended.
    land(at, points, chain) {
      if (points) glow(at.x < 0 ? 0 : 1, points > 0);
      const text =
        points > 0
          ? '+' + points
          : (points ? tr('進錯碗 −1') : tr('落在碗外')) +
            (chain ? '\n' + tr`${chain} 連中斷` : '');
      const size =
        points > 0 ? 1 + Math.min(5, Math.max(0, chain - 2)) * 0.09 : 1;
      const kind = points > 0 ? (chain >= 3 ? 'chain' : 'right') : 'wrong';
      show(labels[next++ % labels.length], at, text, kind, size);
    },
    draw(seconds) {
      for (const [i, m] of rings.entries()) {
        life[i] = Math.max(0, life[i] - seconds * 2.2);
        m.visible = life[i] > 0;
        m.material.opacity = life[i] * 0.4;
      }
    },
  };
}
