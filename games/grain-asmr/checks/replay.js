let prevTime = 0,
  marks = [],
  worst = [],
  inputs = [],
  moves = [],
  baseline = [],
  first = null,
  events = [],
  fpsCount = 0,
  startTime = 0;
window.stage = (k) => {
  const time = +performance.now().toFixed(2);
  if (timed || k === 'init') stageLog.push([k, time]);
  if (!timed) marks.push([k, time]);
};
function frameMark(now) {
  if (timed) framesLog.push([now, performance.now(), round, clock]);
  const ms = now - prevTime;
  if (prevTime && (!worst[9] || ms > worst[9].ms)) {
    worst.push({
      ms: +ms.toFixed(2),
      time: +((now - startTime) / 1000).toFixed(3),
      round,
      clock: +clock.toFixed(3),
      marks,
    });
    worst.sort((a, b) => b.ms - a.ms);
    worst.length = Math.min(10, worst.length);
  }
  marks = [];
  prevTime = now;
  fpsCount++;
}
const at = () => +(30 - remaining).toFixed(3);
const posOf = (p) => {
  const v = p.body.translation();
  return scoreGrain(p.k, v.x, v.y);
};
window.beginRun = (seed) => {
  testSeed = seed;
  first = null;
  worst = [];
  prevTime = 0;
  fpsCount = 0;
  startTime = performance.now();
  events = [];
  moves = [];
  inputs = [];
  baseline = [];
};
window.attempt = (items) => {
  if (mode === 'play' && inputs.length)
    inputs.at(-1).held = items.map((p) => particles.indexOf(p));
};
window.dropLog = (reason) => {
  if (mode === 'play' && inputs.length)
    Object.assign(inputs.at(-1), { reason, drop: at() });
};
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'play') return;
  const h = drag?.hit;
  inputs.push({
    t: at(),
    kind: h?.p.k,
    dist: h?.d,
    xy: [e.clientX, e.clientY],
    held: [],
  });
});
canvas.addEventListener('pointermove', (e) => {
  if (mode !== 'play' || !e.buttons) return;
  moves.push({
    t: at(),
    x: cursor.x,
    y: cursor.y,
    xy: [e.clientX, e.clientY],
    when: performance.now(),
    state: drag?.start ? 'approach' : grip ? 'held' : 'sweep',
  });
}, true);
function inspectTip() {
  responded();
  if (mode !== 'play') return;
  for (let j = moves.length - 1; j >= 0; j--) {
    const m = moves[j];
    if (m.ms != null) break;
    if (Math.hypot(m.x - cursor.x, m.y - cursor.y) > 0.005)
      m.ms = +(performance.now() - m.when).toFixed(2);
  }
}
function inspectStep() {
  if (mode !== 'play') return;
  if (!baseline.length) baseline = particles.map(posOf);
  if (first === null && particles.some((p) => p.credited)) first = at();
}
window.auditRun = () => {
  const final = particles.map(posOf);
  return {
    first,
    ...tally(),
    run,
    inputs,
    moves,
    worst,
    elapsed: (performance.now() - startTime) / 1000,
    fpsCount,
    round,
    final,
    baseline,
    events,
    sound: enabled && audio.state === 'running',
    visible: !document.hidden,
    mode,
    layout: [camera.right, camera.top],
  };
};
window.readyFor = () => mode;
Object.defineProperty(window, "remaining", { get: () => remaining });
window.tally = tally;
window.coords = (x, y) => [
  (0.5 + x / 2 / camera.right) * innerWidth,
  (0.5 - y / 2 / camera.top) * innerHeight,
];

window.particlesProbe = () => JSON.stringify(board);
window.aGrain = (k) => {
  const item = particles.find(
    (o) =>
      o.k === k &&
      !o.credited &&
      !o.broken &&
      o.center.y > 0.65 &&
      o.center.y < 3.4 &&
      Math.abs(o.center.x) < 2.7,
  );
  return coords(item.center.x, item.center.y);
};
window.shotState=()=>({clock,round,bins:tally().bins,taken:particles.filter(p=>p.removedFromPile).length});
window.auditPositions = () => particles.map((p) => [p.center.x, p.center.y]);
Object.defineProperty(window, "particles", { get: () => particles });
