// Fresh grains at the audio clock, independent of the display refresh rate.
class Friction extends AudioWorkletProcessor {
  constructor() {
    super();
    this.queue = [];
    this.port.onmessage = ({ data }) => this.queue.push(data);
    this.grit = this.low = this.body = this.envelope = this.burst = this.rattle = this.phase = 0;
    this.cut = 0.1;
    this.contact = { when: -1, speed: 0, mass: 0, turn: 0, taper: 0, sweep: 0 };
  }
  process(_, outputs) {
    const output = outputs[0][0];
    const dt = 1 / sampleRate;
    const roll = Math.exp(-dt / 0.051),
      decay = Math.exp(-dt / 0.006);
    let a = this.contact;
    for (let i = 0; i < output.length; i++) {
      const t = currentTime + i * dt;
      while (this.queue.length && this.queue[0].when <= t) {
        a = this.contact = this.queue.shift();
        if (a.collapse) this.burst = 0.65 + 0.35 * a.mass;
      }
      const s = a.speed,
        pressure = a.mass;
      const alive = t - a.when < 0.052;
      const target =
        a.sweep === 1
          ? 0
          : a.sweep
            ? 0.135 * (1 - 0.7 * a.sweep)
            : (0.046 + 0.055 * pressure) * Math.min(1, s * 2) * (1 - 0.94 * a.taper);
      this.envelope += ((alive ? target : 0) - this.envelope) * dt * 170;
      const hz = a.sweep ? 3200 - 2850 * a.sweep : (360 + 2450 * s * s + 500 * a.turn) * (1 - 0.82 * a.taper);
      this.cut += (Math.min(0.52, 6.28 * hz * dt) - this.cut) * dt * 122;
      const noise = Math.random() * 2 - 1;
      this.low += (noise - this.low) * this.cut;
      // A second pole rounds off high-frequency hiss on long, slow strokes.
      this.grit += (this.low - this.grit) * this.cut;
      this.body += (this.grit - this.body) * dt * 1150;
      // Discrete crystal impacts die away as the shoulder settles.
      this.burst *= roll;
      this.rattle *= decay;
      if (Math.random() < this.burst * dt * 315) this.rattle = this.burst * (0.028 + 0.045 * Math.random());
      this.phase = (this.phase + dt * (410 + 1570 * this.burst)) % 1;
      output[i] =
        (this.grit - this.body) * this.envelope * 1.12 +
        this.rattle * (Math.sin(this.phase * 6.283185) + 0.28 * noise);
    }
    // Settle exactly at zero between strokes, not in the subnormal range.
    if (Math.abs(this.envelope) < 1e-15) this.envelope = 0;
    if (Math.abs(this.rattle) < 1e-15) this.rattle = 0;
    if (Math.abs(this.burst) < 1e-15) this.burst = 0;
    return true;
  }
}
registerProcessor('sand-friction', Friction);
