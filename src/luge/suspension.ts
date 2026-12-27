// Render-only spring state. Never feed displacement back to steering or race speed.
export function suspension() {
  return {
    travel: 0,
    heave: 0,
    velocity: 0,
    pitch: 0,
    angular: 0,
    slip: 0,
    roll: 0,
    lag: 0,
  };
}
export type Suspension = ReturnType<typeof suspension>;
export function compress(
  a: Suspension,
  dt: number,
  distance: number,
  turn: number,
  impact: number,
  seam: boolean,
) {
  a.travel += distance;
  const strike = impact === -5;
  if (seam || impact) {
    a.velocity += strike ? -2.7 : impact ? -1.85 : 0.78;
    a.angular += strike ? -3.8 : impact > 0 ? 2.7 : -0.95;
  }
  a.velocity -= (340 * a.heave + 16 * a.velocity) * dt;
  a.heave += a.velocity * dt;
  a.angular -= (190 * a.pitch + 13 * a.angular) * dt;
  a.pitch += a.angular * dt;
  a.slip += (turn - a.slip) * dt * 6;
  a.roll += (a.slip - a.roll) * dt * 10;
  a.lag += (a.roll - a.lag) * dt * 7;
}
