// Only the automatic table uses this clock. A beat is real time spent
// holding the seated filling before the first pinch, in seconds.
export function cadence(piece, state) {
  const index = piece % 4;
  const rate = [1.04, 0.93, 1.09, 0.97][index] + 0.017 * Math.sin(state.seed);
  const pause = [0.11, 0.27, 0.06, 0.19][index];
  return {
    rate,
    pause,
    duration: state.duration / rate + pause,
    align: piece % 5 === 2,
    lead: piece % 2 ? 1 : -1,
  };
}

export function tableTime(t, beat) {
  const active = beat.duration - beat.pause;
  const seconds = t * beat.duration;
  return Math.min(
    1,
    (seconds - Math.min(beat.pause, Math.max(0, seconds - 0.258 * active))) /
      active,
  );
}
