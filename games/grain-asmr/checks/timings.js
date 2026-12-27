const gl = renderer.getContext();
const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
const queries = [];
const costs = { sim: 0 };
let ended,
  collecting = false;
const stats = { sim: [], draw: [], gap: [], gpu: [] };
function markFrame() {
  costs.sim = 0;
  if (collecting && ended) stats.gap.push(performance.now() - ended);
}
function measuredDraw() {
  if (!collecting) return draw();
  const q = timer && queries.length < 12 && gl.createQuery();
  if (q) gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
  const start = performance.now();
  draw();
  stats.draw.push(performance.now() - start);
  stats.sim.push(costs.sim);
  if (q) {
    gl.endQuery(timer.TIME_ELAPSED_EXT);
    queries.push(q);
  }
  if (timer) {
    const invalid = gl.getParameter(timer.GPU_DISJOINT_EXT);
    while (
      queries.length &&
      (invalid || gl.getQueryParameter(queries[0], gl.QUERY_RESULT_AVAILABLE))
    ) {
      const ready = queries.shift();
      if (!invalid)
        stats.gpu.push(gl.getQueryParameter(ready, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(ready);
    }
  }
  ended = performance.now();
}
window.timings = async () => {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  await wait(3000);
  const start = performance.now();
  collecting = true;
  await wait(30000);
  collecting = false;
  const elapsed = performance.now() - start;
  for (const q of queries) gl.deleteQuery(q);
  const summary = {
    frames: stats.draw.length,
    fps: (stats.draw.length * 1000) / elapsed,
    timer: !!timer,
    desynchronized: gl.getContextAttributes().desynchronized,
  };
  for (const [k, a] of Object.entries(stats)) {
    a.sort((a, b) => a - b);
    summary[k] = {
      n: a.length,
      mean: a.reduce((s, x) => s + x, 0) / a.length,
      p95: a[Math.ceil(a.length * 0.95) - 1],
    };
  }
  return { summary };
};
