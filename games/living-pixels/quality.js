// Evaluate two seconds of visible gameplay. A single compile stall should
// not dominate the sample, and a paused tab should not contribute any time.
export function qualityMonitor() {
  let seconds = 0, frames = 0, tier = 0;
  return (dt) => {
    if (dt <= 0 || tier === 2) return tier;
    seconds += Math.min(dt, 0.1);
    frames++;
    if (seconds >= 2) {
      const fps = frames / seconds;
      if (fps < (tier === 0 ? 35 : 50)) tier++;
      seconds = frames = 0;
    }
    return tier;
  };
}
