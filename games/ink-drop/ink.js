import { locale, tr } from './lang.js';
// Stroke outlines and pen paths are distributed separately under ARPHICPL.TXT.
import { createDeck, trace } from './pen.js';
const nextPhrase = createDeck();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let accent, width;
const ctx = document.querySelector('#ink').getContext('2d');
// Finished strokes are painted here once, then copied as one image.
const dried = document.createElement('canvas');
dried.width = 800;
dried.height = 180;
const dry = dried.getContext('2d');
let dryCount = 0;
let glyphs,
  priority = 0,
  queued,
  queuedAge = 0,
  queuedSide = -1,
  side = -1,
  age = 0,
  total = 0,
  strokes = [],
  held = false;
// The stroke data only covers Chinese. Other languages letter the same cheer in
// the arena typeface, revealed behind the same wet pen tip.
const lettered = locale !== 'zh-TW';
let lettering, letterSize;
if (lettered) glyphs = {};
else fetch(import.meta.env.BASE_URL + 'ink-drop/duel-strokes.json')
  .then((response) => response.json())
  .then((data) => {
    glyphs = data.glyphs;
  })
  .catch(() => {
    ctx.font = 'bold 120px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe97a';
    ctx.fillText(tr('加油！'), 400, 133);
  });
// Round starts and results cut in at once. Other cues wait for the current
// phrase, but expire instead of describing something already over.
export function cheer(text, who = -1, now = false) {
  const rank = now ? 4 : text === '最後衝' ? 3 : 1;
  if (!now && rank < priority) return;
  queued = text;
  queuedSide = who;
  queuedAge = 0;
  priority = rank;
  if (now) age = Infinity;
}
function write(mood) {
  const phrase = nextPhrase(queued, mood.words);
  side = phrase === queued ? queuedSide : mood.side;
  ctx.canvas.setAttribute('aria-label', tr(phrase));
  width = phrase.length * 156;
  accent = Math.random() < 0.55;
  priority = 0;
  queued = null;
  age = total = 0;
  held = false;
  strokes = [];
  dryCount = 0;
  dry.clearRect(0, 0, 800, 180);
  if (lettered) {
    lettering = tr(phrase);
    letterSize = 124;
    ctx.font = letterFont();
    width = ctx.measureText(lettering).width;
    if (width > 750) {
      letterSize *= 750 / width;
      width = 750;
    }
    total = 520 + 55 * lettering.length + Math.random() * 200;
    return;
  }
  const count = [...phrase].reduce((n, c) => n + glyphs[c].strokes.length, 0);
  const tempo = (1650 + Math.random() * 560) / count;
  const rise = Math.random() * 9 - 4.5;
  const weight = 0.148 + Math.random() * 0.009;
  const slant = 0.2 + Math.random() * 0.06; // Same lean as the logo.
  for (const [index, c] of [...phrase].entries()) {
    const glyph = glyphs[c];
    const x = 400 + (index - phrase.length / 2) * 156 + Math.random() * 6 - 5;
    const y =
      144 + Math.random() * 6 + rise * (index - (phrase.length - 1) / 2);
    const scale = weight + Math.random() * 0.006;
    const tilt = (Math.random() - 0.5) * 0.062;
    for (const [j, outline] of glyph.strokes.entries()) {
      const median = glyph.medians[j];
      const path = new Path2D();
      const { point, distance } = trace(median);
      path.moveTo(...median[0]);
      for (const p of median.slice(1)) path.lineTo(...p);
      const duration =
        tempo *
        (0.38 + Math.min(distance, 950) / 850) *
        (0.85 + Math.random() * 0.3);
      strokes.push({
        outline: new Path2D(outline),
        path,
        distance,
        point,
        x,
        y,
        scale,
        slant,
        tilt,
        start: total,
        duration,
      });
      const next = glyph.medians[j + 1]?.[0];
      const [u, v] = median.at(-1);
      const lift = next ? Math.hypot(next[0] - u, next[1] - v) : 0;
      total += duration + Math.min(65, tempo * (0.08 + lift / 2600));
    }
    total += 65 + Math.random() * 65;
  }
}

const letterFont = () => `italic 900 ${letterSize}px Orbit, system-ui`;
function letter(still) {
  const t = still ? 1 : Math.min(1, age / total);
  const left = 400 - width / 2;
  const edge = left - 24 + (width + 48) * t;
  ctx.save();
  ctx.beginPath();
  // The wipe leans with the letters.
  ctx.moveTo(-60, 0);
  ctx.lineTo(edge + 22, 0);
  ctx.lineTo(edge - 22, 180);
  ctx.lineTo(-60, 180);
  ctx.clip();
  ctx.font = letterFont();
  ctx.textAlign = 'center';
  ctx.lineWidth = 11;
  ctx.strokeStyle = ['#0fb6e066', '#ff2f7a66'][side] ?? '#ff8a1f55';
  const gold = ctx.createLinearGradient(0, 40, 0, 150);
  shades().forEach((tone, i) => gold.addColorStop([0, 0.65, 1][i], tone));
  ctx.fillStyle = gold;
  ctx.strokeText(lettering, 400, 134);
  ctx.fillText(lettering, 400, 134);
  ctx.restore();
  if (t < 1) tip(edge, 134 - 44 * Math.abs(Math.sin(age / 70)));
}
// Blue, pink or neutral gold, from the top of the letters down.
const shades = () =>
  ({
    0: ['#f2feff', '#8cf3ff', '#35cfee'],
    1: ['#fff3f8', '#ffa3c4', '#ff5f98'],
  })[side] ?? ['#fff9bf', '#ffe578', '#ffc252'];
// A moving wet edge, followed by a single tapered finishing stroke.
function tip(x, y) {
  const halo = ctx.createRadialGradient(x, y, 1, x, y, 17);
  halo.addColorStop(0, '#fffce2');
  halo.addColorStop(0.32, '#ffc246bb');
  halo.addColorStop(1, '#ffac2100');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 17, y - 17, 34, 34);
}
function flourish(t) {
  const start = 400 - width * 0.47;
  const reach = width * 0.94;
  const y = (u) => 167 - 7 * u - 4 * Math.sin(Math.PI * u);
  ctx.beginPath();
  for (let k = 0; k <= 40; k++) {
    const u = (t * k) / 40;
    ctx.lineTo(start + reach * u, y(u));
  }
  for (let k = 40; k >= 0; k--) {
    const u = (t * k) / 40;
    ctx.lineTo(start + reach * u, y(u) + 7 * Math.pow(1 - u, 0.7));
  }
  ctx.fillStyle = ['#35cfee', '#ff5f98'][side] ?? '#ffae46';
  ctx.fill();
  if (t < 1) tip(start + reach * t, y(t));
}
export function ink(dt, mood) {
  if (!glyphs) return;
  age += dt;
  queuedAge += dt;
  if (queued && queuedAge > 1500 && priority < 3) {
    queued = null;
    priority = 0;
  }
  if (!(strokes.length || lettering) || age > total + 1600) write(mood);
  const still = reduced.matches;
  const opacity = still ? 1 : Math.min(1, (total + 1600 - age) / 400);
  if (ctx.canvas.style.opacity !== String(opacity))
    ctx.canvas.style.opacity = String(opacity);
  if (held) return;
  held = still || age >= total + 260;
  ctx.clearRect(0, 0, 800, 180);

  if (lettered) {
    letter(still);
    if (accent && (still || age >= total))
      flourish(still ? 1 : Math.min(1, (age - total) / 260));
    return;
  }
  const gold = ctx.createLinearGradient(0, 850, 0, -60);
  shades().forEach((tone, i) => gold.addColorStop([0, 0.65, 1][i], tone));
  ctx.fillStyle = ctx.strokeStyle = gold;
  const neon = ['#0fb6e066', '#ff2f7a66'][side] ?? '#ff8a1f55';
  ctx.lineCap = ctx.lineJoin = 'round';
  dry.fillStyle = gold;
  dry.strokeStyle = neon;
  dry.lineJoin = 'round';
  dry.lineWidth = 64;
  while (dryCount < strokes.length) {
    const s = strokes[dryCount];
    if (!still && age < s.start + s.duration) break;
    dry.save();
    dry.transform(s.scale, s.tilt * s.scale, s.slant * s.scale, -s.scale, s.x, s.y);
    // A neon tube edge ties the brush to the rest of the arena.
    dry.stroke(s.outline);
    dry.fill(s.outline);
    dry.restore();
    dryCount++;
  }
  ctx.drawImage(dried, 0, 0);
  for (const stroke of strokes.slice(dryCount, dryCount + 1)) {
    const {
      outline,
      path,
      distance,
      x,
      y,
      scale,
      slant,
      tilt,
      start,
      duration,
      point,
    } = stroke;
    if (!still && age < start) break;
    ctx.save();
    ctx.transform(scale, tilt * scale, slant * scale, -scale, x, y);
    const t = (age - start) / duration;
    const progress = t - 0.08 * Math.sin(2 * Math.PI * t);
    ctx.clip(outline);
    ctx.lineWidth = 180;
    ctx.setLineDash([distance * progress, distance + 1]);
    ctx.stroke(path);
    ctx.restore();
    const [u, v] = point(progress);
    tip(x + scale * (u + slant * v), y + scale * (tilt * u - v));
    break;
  }
  if (accent && (still || age >= total))
    flourish(still ? 1 : Math.min(1, (age - total) / 260));
}
