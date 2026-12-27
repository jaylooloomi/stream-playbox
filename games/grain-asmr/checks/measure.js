let lastFrame = 0;
const times = new Uint32Array(20001),
  history = [];
function frameSample(now) {
  if (lastFrame) times[Math.min(20000, Math.ceil((now - lastFrame) * 10))]++;
  lastFrame = now;
}
function logCue(kind) {
  history.push([
    +((performance.now() - begin) / 1000).toFixed(3),
    round,
    +clock.toFixed(2),
    kind,
    grip?.items.length || 0,
  ]);
}
window.readMetrics = () => {
  const heap = tray.world.bodies.len();
  return {
    ...stream(),
    bodies: heap,
    programs: renderer.info.programs.length,
    history: history.splice(0),
    counts: tally().bins,
  };
};
window.startMetrics = () => {
  startStreamCheck();
  history.length = 0;
  times.fill(0);
  lastFrame = 0;
};
window.readFrames = () =>
  Array.from(times, (n, i) => [i / 10, n]).filter((a) => a[1]);

// Probe the actual released bodies; neither a predicted trajectory nor a cue counts.
const endings = [];
let lastEnding;
function trackFinish() {
  if (round > 20 || !finale?.items || clock >= 35) return;
  if (lastEnding?.round !== round) {
    lastEnding = {
      round,
      style: finale.style,
      rescue: finale.rescue,
      side: finale.side,
      pair,
      at: clock,
      trace: [],
    };
    endings.push(lastEnding);
  }
  if (!finale.release) return;
  const row = lastEnding;
  if (!row.release) {
    row.release = finale.release;
    row.wall = +((performance.now() - begin) / 1000).toFixed(3);
  }
  if (clock > 32.8 && Math.round(clock * 90) % 9 !== 0) return;
  row.trace.push([
    +clock.toFixed(3),
    ...finale.items.map((p) => {
      const q = p.body.translation();
      return [
        +q.x.toFixed(4),
        +q.y.toFixed(4),
        +q.z.toFixed(4),
        scoreGrain(pair.indexOf(p.k), q.x, q.y),
      ];
    }),
  ]);
}
window.finals = () => endings;
window.shotAt = () => ({
  round,
  clock,
  elapsed: (performance.now() - begin) / 1000,
});
