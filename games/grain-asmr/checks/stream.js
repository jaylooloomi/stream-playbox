// Read-only sampling for a visible, normal-speed stream. Keep a bounded
// histogram rather than accumulating a timing array during the soak.
const timing = new Uint32Array(1001);
const events = {};
let ticks = 0,
  frames = 0,
  begin = performance.now(),
  hidden = false;
document.addEventListener('visibilitychange', () => {
  hidden ||= document.hidden;
});
function sampleStep(ms) {
  timing[Math.min(1000, Math.ceil(ms * 10))]++;
  ticks++;
}
window.stream = () => {
  let seen = 0;
  const gl = renderer.getContext();
  return {
    seconds: Math.round((performance.now() - begin) * 0.001),
    gpu: gl.getParameter(
      gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
    ),
    resolution: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    fps: +((frames * 1000) / (performance.now() - begin)).toFixed(2),
    frames,
    ticks,
    p95: timing.findIndex((n) => (seen += n) >= ticks * 0.95) / 10,
    watch: mode === 'watch',
    round,
    clock: +clock.toFixed(2),
    pair,
    layout: (round - 1) % 5,
    events,
    clean: document.body.classList.contains('clean'),
    sound: enabled && audio.state === 'running',
    active: !document.hidden && !hidden && !paused && pace === 1,
    heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
    textures: renderer.info.memory.textures,
    geometries: renderer.info.memory.geometries,
    invalid: particles.filter((p) => {
      const { x, y, z } = p.body.translation();
      return z < 0 || !Number.isFinite(x + y + z);
    }).length,
  };
};
window.startStreamCheck = () => {
  begin = performance.now();
  frames = 0;
  ticks = 0;
  timing.fill(0);
};
