import { tr } from './lang.js';

// Facts are sampled at the same instant as the scoring decision.
export function record(best, kind, grain, chain, time) {
  const rank =
    chain * 10 + { wrong: 5, out: 4, crush: 3, slip: 2, right: 1 }[kind];
  if (best && best.rank >= rank) return best;
  return { rank, kind, grain, chain, time };
}

export function describe(m) {
  if (!m) return tr('尚未落碗 · 先挑最外面一粒');
  const action = {
    wrong: tr('進了錯碗'),
    out: tr('落在碗外'),
    crush: tr('夾碎了'),
    slip: tr('滑走了'),
    right: tr('穩穩入碗'),
  };
  return (
    tr`${m.time.toFixed(1)} 秒 · ${m.grain ? tr('玉米') : tr('白米')}${action[m.kind]}` +
    (m.chain ? ' · ' + tr`${m.chain} 連中斷` : '')
  );
}

export function previewGroup(particles, hit, bundle) {
  const items = [hit.p];
  if (!bundle) return items;
  const others = [];
  for (const p of particles) {
    if (p === hit.p || p.broken || p.k !== hit.p.k) continue;
    const q = p.body.translation();
    const d = Math.hypot(q.x - hit.v.x, q.y - hit.v.y);
    if (d < 0.78) others.push({ p, d });
  }
  others.sort((a, b) => a.d - b.d);
  return items.concat(others.slice(0, 4).map((o) => o.p));
}
