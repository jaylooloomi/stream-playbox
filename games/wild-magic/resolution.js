// Change only the WebGL buffer. HUD text stays at native resolution.
export function resolutionController(renderer, native) {
  let top,
    base,
    floor,
    elapsed,
    worst,
    count,
    slow,
    fast,
    recovered,
    recoveryWindows,
    probation,
    cooldown,
    low = false;
  function reset() {
    const area = innerWidth * innerHeight;
    top = Math.min(devicePixelRatio, 1.6);
    // Above 1080p, bound the minimum buffer by pixel count as well as scale.
    // A 4K browser source should not get stuck drawing 1536x864 when overloaded.
    const hd = Math.sqrt((1920 * 1080) / area);
    base = Math.min(
      top,
      Math.max(Math.min(0.5, (hd * 2) / 3), Math.sqrt(590000 / area)),
    );
    floor = Math.min(
      base,
      Math.max(Math.min(0.4, hd / 2), Math.sqrt(360000 / area)),
    );
    renderer.setPixelRatio(native ? top : Math.min(top, hd));
    elapsed = worst = count = slow = fast = recovered = cooldown = 0;
    recoveryWindows = 4;
    probation = 0;
    low = false;
  }
  function frame(ms) {
    if (native || ms <= 0 || ms > 1000 || !Number.isFinite(ms)) return;
    elapsed += ms;
    worst = Math.max(worst, ms);
    count++;
    if (elapsed < 1500) return;
    // Ignore one shader compilation or world swap per sampling window.
    const fps = ((count - 1) * 1000) / (elapsed - worst);
    elapsed = worst = count = 0;
    const current = renderer.getPixelRatio();
    // On 60 Hz screens a missed refresh on every other frame produces
    // ~40 FPS. Sustained 30 FPS used to keep full dynamic shadows forever.
    slow = fps < 40 ? slow + 1 : 0;
    fast = fps >= 56 ? fast + 1 : 0;
    if (cooldown > 0) cooldown--;
    if (probation > 0 && --probation === 0) recoveryWindows = 4;
    if (current > base && fps < 54) {
      renderer.setPixelRatio(
        Math.max(base, current * Math.max(0.65, Math.sqrt(fps / 60) * 0.96)),
      );
      cooldown = 20;
    } else if (!low && slow >= 2 && current <= base) {
      // Restoring dynamic shadows and a larger buffer together can undo
      // the entire recovery. Space out retries after a quick relapse.
      if (probation > 0) recoveryWindows = Math.min(32, recoveryWindows * 2);
      probation = 0;
      low = true;
      recovered = 0;
      if (current > floor) renderer.setPixelRatio(floor);
    } else if (low) {
      // Restore the normal floor before attempting full resolution.
      recovered = fps >= 49 ? recovered + 1 : 0;
      if (recovered >= recoveryWindows) {
        low = false;
        probation = 10;
        fast = 0;
        cooldown = 10;
        if (current < base) renderer.setPixelRatio(base);
      }
    } else if (!cooldown && fast >= 6 && current < top) {
      renderer.setPixelRatio(Math.min(top, current * 1.12));
      fast = 0;
    }
  }
  return {
    reset,
    frame,
    get low() {
      return low;
    },
  };
}
