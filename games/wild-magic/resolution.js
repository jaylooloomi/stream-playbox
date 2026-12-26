// Keep HUD text at native resolution. Only scale the WebGL drawing buffer.
export function resolutionController(renderer, native) {
  let top = 1,
    base = 1,
    elapsed = 0,
    count = 0;
  function reset() {
    top = Math.min(devicePixelRatio, 1.6);
    base = Math.min(
      top,
      Math.max(0.5, Math.sqrt(590000 / (innerWidth * innerHeight))),
    );
    renderer.setPixelRatio(top);
    elapsed = 0;
    count = 0;
  }
  function frame(ms) {
    if (native || ms <= 0 || ms > 250) return;
    elapsed += ms;
    count++;
    if (elapsed < 1500) return;
    const fps = (count * 1000) / elapsed;
    count = 0;
    elapsed = 0;
    const current = renderer.getPixelRatio();
    if (fps < 54 && current > base) {
      const next = Math.max(
        base,
        current * Math.max(0.65, Math.sqrt(fps / 60) * 0.96),
      );
      renderer.setPixelRatio(next);
    }
  }
  return { reset, frame };
}
