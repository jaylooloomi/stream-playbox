// The simulation clock also pauses the transition while a dialog is open.
export function tourTransition() {
  let dwell = 0,
    opacity = 0;
  function clear() {
    dwell = 0;
    opacity = 0;
  }
  function step(dt, finished, showing, reduced) {
    let swap = false;
    if (finished) {
      dwell += dt;
      if (dwell >= 3 && !showing) {
        opacity = reduced ? 1 : Math.min(1, opacity + dt / 0.65);
        if (opacity === 1) {
          swap = true;
          dwell = 0;
        }
      }
    } else {
      dwell = 0;
      opacity = reduced ? 0 : Math.max(0, opacity - dt / 0.85);
    }
    return {
      swap,
      opacity: reduced ? 0 : opacity * opacity * (3 - 2 * opacity),
    };
  }
  return { step, clear };
}
