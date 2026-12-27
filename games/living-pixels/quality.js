// Evaluate two seconds of visible gameplay. A single compile stall should
// not dominate the sample, and a paused tab should not contribute any time.
export function qualityMonitor() {
  let seconds = 0, frames = 0, tier = 0;
  let stable = 0, recoveryDelay = 30;
  return (dt, newNight = false) => {
    if (newNight && tier === 2 && stable >= recoveryDelay) {
      // Only raise the resolution cap. Re-enabling reflections would be a
      // much bigger jump in GPU cost. Back off if the higher cap fails.
      recoveryDelay = Math.min(120, recoveryDelay * 2);
      seconds = frames = stable = 0;
      return --tier;
    }
    if (dt <= 0) return tier;
    seconds += Math.min(dt, 0.1);
    frames++;
    if (seconds >= 2) {
      const fps = frames / seconds;
      if (tier === 2) stable = fps >= 58 ? stable + seconds : 0;
      else if (fps < (tier === 0 ? 35 : 50)) tier++;
      seconds = frames = 0;
    }
    return tier;
  };
}
