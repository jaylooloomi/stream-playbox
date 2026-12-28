import { tr } from './lang.js';
import { puzzleLink } from './share.js';
import { starter } from './challenge.js';
import { DURATION } from './duel.js';

export function createBroadcast() {
  const $ = (id) => document.getElementById(id);
  const chart = $('chart'),
    ctx = chart.getContext('2d');
  const panel = $('broadcast');
  const enableQR = new URLSearchParams(location.search).get('qr') === '1';
  let rolls = [],
    lead = 0,
    changes = 0,
    lastPaint = -1,
    request = 0;
  const cyan = '#53edff',
    pink = '#ff689e';
  // Keep the previous scannable code in place until the replacement is ready.
  // Only create a worker when the stream explicitly enables QR.
  let worker, latest;
  function paint(item, grid) {
    if (item.id !== request) return;
    const { size: n, cells } = grid;
    const qr = $('qr'),
      g = qr.getContext('2d');
    const scale = 8;
    // Version 7+ has at least 45 modules, with additional alignment patterns.
    qr.classList.toggle('dense', n >= 45);
    qr.width = qr.height = (n + 8) * scale;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, qr.width, qr.height);
    g.fillStyle = '#000';
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (cells[y * n + x])
          g.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
    $('invite').href = item.link;
    $('source').textContent = item.source;
    $('target').textContent = tr`一塊消 ${item.lines} 行`;
    panel.classList.add('with-qr');
  }
  async function fallback(item) {
    try {
      const { codeGrid } = await import('./code-grid');
      if (item.id === request) paint(item, codeGrid(item.link));
    } catch {
      if (item.id === request) panel.classList.remove('with-qr');
    }
  }
  function invite(puzzle, source) {
    if (!enableQR) return;
    latest = {
      id: ++request,
      link: puzzleLink(puzzle, location.href),
      lines: puzzle.lines,
      source,
    };
    if (worker === undefined) {
      try {
        worker = new Worker(new URL('./code-worker.js', import.meta.url), {
          type: 'module',
        });
        worker.onmessage = ({ data }) => paint(data.item, data.grid);
        worker.onerror = (event) => {
          event.preventDefault();
          worker.terminate();
          worker = null;
          fallback(latest);
        };
      } catch {
        worker = null;
      }
    }
    if (worker) worker.postMessage(latest);
    else fallback(latest);
  }
  invite(starter(), tr('暖身題'));
  function reset() {
    rolls = [{ time: 0, diff: 0, changes: 0 }];
    lead = changes = 0;
    lastPaint = -1;
  }
  function record(boards, left) {
    const diff = boards[0].score - boards[1].score;
    if (diff === rolls.at(-1).diff) return;
    if (Math.abs(diff) >= 100) {
      if (lead * diff < 0) changes++;
      lead = Math.sign(diff);
    }
    rolls.push({ time: DURATION - left, diff, changes });
    lastPaint = -1;
  }
  function render(left) {
    const elapsed = DURATION - left;
    const key = Math.floor(elapsed / 100);
    if (lastPaint === key) return;
    lastPaint = key;
    if (!chart.offsetWidth) return;
    const history = rolls.filter((p) => p.time <= elapsed);
    const { diff, changes: count } = history.at(-1);
    $('margin').textContent = diff
      ? (diff > 0 ? 'NOVA' : 'PULSE') + ' +' + Math.abs(diff)
      : tr('平手');
    $('margin').style.color = diff ? (diff > 0 ? cyan : pink) : 'white';
    $('swings').textContent = tr`易主 ${count} 次`;
    const scale = 59 / Math.max(200, ...history.map((p) => Math.abs(p.diff)));
    const x = (t) => 8 + (884 * t) / DURATION;
    ctx.clearRect(0, 0, 900, 144);
    ctx.strokeStyle = '#ffffff22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      ctx.moveTo(x(i * 10000), 8);
      ctx.lineTo(x(i * 10000), 136);
    }
    ctx.moveTo(8, 72);
    ctx.lineTo(892, 72);
    ctx.stroke();
    const stroke = ctx.createLinearGradient(0, 0, 0, 144);
    stroke.addColorStop(0.499, cyan);
    stroke.addColorStop(0.501, pink);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(8, 72);
    let previous = 0;
    for (const point of history) {
      ctx.lineTo(x(point.time), 72 - previous * scale);
      ctx.lineTo(x(point.time), 72 - point.diff * scale);
      previous = point.diff;
    }
    ctx.lineTo(x(elapsed), 72 - diff * scale);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x(elapsed), 72 - diff * scale, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  return { reset, record, render, invite };
}
