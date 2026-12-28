import { tr } from './lang.js';
const $ = (id) => document.getElementById(id);
const banners = ['霜月', '赤焰'].map((name) => {
  const banner = document.createElement('section');
  banner.className = 'banner';
  banner.innerHTML =
    '<div class="cloth"><div class="portrait"></div><small>HP</small><div class="total"></div><div class="pair"></div><div class="pair"></div><div class="crest">❧ ✦ ☙</div></div>';
  $('standards').append(banner);
  return {
    banner,
    name: tr(name),
    total: banner.querySelector('.total'),
    pair: banner.querySelectorAll('.pair'),
  };
});
banners[1].banner.append($('rune'));
export function standards(s) {
  $('standards').hidden = !s.duel;
  if (!s.duel) return;
  banners.forEach(({ banner, name, total, pair }, team) => {
    const army = s.units.filter((u) => u.team === team);
    banner.classList.toggle('lit', team === s.side && !s.win);
    total.textContent = name + ' ' + army.reduce((sum, u) => sum + u.hp, 0);
    pair.forEach((row, mage) => {
      const u = army.find((u) => Number(u.mage) === mage);
      row.textContent =
        (mage ? '✧ ' : '⚔ ') + tr(mage ? '術士' : '劍士') + '  ' + (u?.hp || 0);
      row.style.opacity = u ? '1' : '.45';
    });
  });
}
export function wound(team, delta) {
  const { banner } = banners[team];
  const hit = document.createElement('b');
  hit.textContent = delta;
  banner.append(hit);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    banner.animate(
      [
        { translate: '0px' },
        { translate: '-6px' },
        { translate: '5px' },
        { translate: '0px' },
      ],
      300,
    );
    hit.animate(
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(-35px)', opacity: 0 },
      ],
      900,
    );
  }
  setTimeout(() => hit.remove(), 900);
}
