import type { Sample } from './path';
import { SIZE, type Sand } from './sand';
const music = [
  new URL('./audio/piano.mp3', import.meta.url),
  new URL('./audio/pluck.mp3', import.meta.url),
  new URL('./audio/mist.mp3', import.meta.url),
  new URL('./audio/ink.mp3', import.meta.url),
  new URL('./audio/cafe.mp3', import.meta.url),
];
const rain = new URL('./audio/rain.mp3', import.meta.url);

// Load only the selected score and ambience. Dropping the outgoing source
// after the fade releases its decoded buffer even after many selection changes.
class Layer {
  private request?: AbortController;
  private source?: AudioBufferSourceNode;
  private level?: GainNode;
  async change(context: AudioContext, url: URL | undefined, volume: number) {
    this.request?.abort();
    const request = (this.request = new AbortController());
    const signal = request.signal;
    const previous = this.source;
    const oldLevel = this.level;
    if (previous && oldLevel) {
      oldLevel.gain.setTargetAtTime(0, context.currentTime, 0.075);
      previous.stop(context.currentTime + 0.4);
      this.source = undefined;
    }
    if (!url) return;
    try {
      const response = await fetch(url, { signal });
      if (!response.ok) throw Error('missing track');
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      if (signal.aborted) return;
      const source = (this.source = context.createBufferSource());
      const node = (this.level = context.createGain());
      node.gain.value = 0;
      node.gain.setTargetAtTime(volume, context.currentTime, 0.18);
      source.buffer = buffer;
      source.loop = true;
      source.connect(node).connect(context.destination);
      source.start();
    } catch {
      if (!signal.aborted) window.dispatchEvent(new Event('sand-audio-error'));
    }
  }
}

// Height of the written sugar the corner is about to meet.
function facing(bank: Sand, p: Sample, tx: number, ty: number) {
  return bank.height[Math.round(p.y + ty * 5) * SIZE + Math.round(p.x + tx * 5)] || 0;
}

// Friction is synthesized only after opt-in.
export class SandSound {
  private context?: AudioContext;
  private grains?: AudioWorkletNode;
  private lastPath?: Sample[];
  private cursor = 0;
  private split = 0;
  private cleared = false;
  private pointer?: { x: number; y: number; t: number };
  enabled = false;
  private score = new Layer();
  private room = new Layer();
  private track = 0;
  private rain = true;
  setTrack(index: number) {
    this.track = index;
    if (this.context) void this.score.change(this.context, music[index], 0.32);
  }
  setRoom(on: boolean) {
    this.rain = on;
    if (this.context) void this.room.change(this.context, on ? rain : undefined, 0.077);
  }
  // Short resonances of wood, metal and porcelain, independent of the music bed.
  cue(kind: 'ready' | 'land' | 'focus' | 'seal' | 'clear' | 'win' | 'near' | 'miss' | 'tick', variation = 0) {
    const ctx = this.context;
    if (!ctx || !this.enabled) return;
    const [hz, end, duration, volume] = {
      ready: [290, 455, 0.32, 0.025],
      land: [340, 132, 0.12, 0.085],
      focus: [790, 610, 0.18, 0.022],
      seal: [584, 580, 0.65, 0.052],
      clear: [210, 66, 0.3, 0.08],
      win: [560, 1120, 0.45, 0.095],
      near: [465, 388, 0.25, 0.072],
      miss: [245, 130, 0.18, 0.05],
      tick: [880, 700, 0.07, 0.03],
    }[kind];
    const t = ctx.currentTime,
      pitch = 0.97 + variation * 0.16 + Math.random() * 0.045;
    for (const factor of [1, 2.013]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.setValueAtTime(hz * factor * pitch, t);
      osc.frequency.exponentialRampToValueAtTime(end * factor * pitch, t + duration * 0.55);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(volume / (factor * factor), t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
        osc.onended = null;
      };
      osc.start(t);
      osc.stop(t + duration + 0.01);
    }
  }

  async toggle() {
    if (!this.context) {
      const context = (this.context = new AudioContext());
      try {
        await context.audioWorklet.addModule(new URL('./friction.js', import.meta.url));
        this.grains = new AudioWorkletNode(context, 'sand-friction', {
          numberOfInputs: 0,
          outputChannelCount: [1],
        });
        this.grains.connect(context.destination);
      } catch {
        // Music, rain and cues do not need the worklet. Keep them available
        // on older browsers and plain HTTP, only without the friction bed.
        this.grains = undefined;
      }
      this.setTrack(this.track);
      this.setRoom(this.rain);
    }
    this.enabled = !this.enabled;
    if (this.enabled) await this.context.resume();
    else await this.context.suspend();
    return this.enabled;
  }
  touch(x: number, y: number, t: number, load: number) {
    const prev = this.pointer;
    this.pointer = { x, y, t };
    if (!prev || !this.enabled || this.context?.state !== 'running' || t - prev.t > 150) return;
    const speed = Math.min(1, Math.hypot(x - prev.x, y - prev.y) / Math.max(1, t - prev.t) / 0.55);
    this.grains?.port.postMessage({
      sand: true,
      when: this.context.currentTime,
      speed,
      mass: Math.min(1, load / 150000),
      turn: 0,
      taper: 0,
      sweep: 0,
    });
  }
  follow(
    raf: number,
    path: Sample[],
    index: number,
    rate: number,
    bank: Sand,
    untilStart: number,
    untilSweep: number,
    sweepTime: number,
  ) {
    const ctx = this.context;
    // A suspended clock would queue one stale contact per frame.
    if (!this.enabled || ctx?.state !== 'running' || !this.grains) return;
    // Look ahead by device latency minus the next display refresh. Never
    // advance the physics clock or alter scoring to compensate for sound.
    const stamp = ctx.getOutputTimestamp();
    const when = ctx.currentTime + 0.008;
    const ahead = Math.max(
      0,
      Math.min(
        0.15,
        when - (stamp.contextTime ?? 0) + ((stamp.performanceTime ?? raf) - raf) / 1000 - 1 / 60,
      ),
    );
    const sweep = Math.min(1, Math.max(0, (ahead - untilSweep) / sweepTime));
    if (this.lastPath !== path) {
      this.lastPath = path;
      this.cursor = this.split = 0;
      this.cleared = false;
    }
    // Looking ahead can reach the end before the visual cursor does.
    // A single release avoids restarting the tail on every remaining frame.
    if (untilStart > ahead || (this.cursor === path.length && !sweep) || this.cleared) return;
    this.cleared = sweep === 1;
    const end = Math.min(path.length, Math.floor(index + rate * (ahead - Math.max(0, untilStart))));
    let turn = 0,
      collapse = false;
    for (let i = Math.max(2, this.cursor, end - 48); i < end; i++) {
      const p = path[i],
        a = path[i - 1],
        b = path[i - 2];
      if (p.lift || a.lift) continue;
      const x = p.x - a.x,
        y = p.y - a.y,
        len = Math.hypot(x, y) || 1;
      const dx = a.x - b.x,
        dy = a.y - b.y;
      const bend = b.lift ? 0 : Math.max(0, 1 - (x * dx + y * dy) / (len * (Math.hypot(dx, dy) || 1)));
      turn = Math.min(1, Math.max(turn, bend));
      this.split = Math.max(0, this.split - len);
      if (bend > 0.19 || (!this.split && facing(bank, p, x / len, y / len) > 3.5)) {
        this.split = 22;
        collapse = true;
      }
    }
    this.cursor = Math.max(this.cursor, end);
    const p = path[Math.max(0, end - 1)],
      a = path[Math.max(0, end - 2)];
    // Pushing spare sugar without writing still scrapes the whole edge.
    // The edge can also slide around the pile while its corner stays put.
    const width = p.contact ? 7 : p.r;
    const slide = Math.abs((p.lane ?? 0) - (a.lane ?? 0)) * bank.ridge.span;
    const speed =
      end === path.length || p.lift || a.lift
        ? 0
        : Math.min(1, ((Math.hypot(p.x - a.x, p.y - a.y) + slide) * rate) / 245);
    const mass = Math.min(1, Math.cbrt(bank.load / 220000) * 0.55 + width / 28);
    const taper = Math.max(0, 1 - width / 9);
    this.grains.port.postMessage({ sand: true, when, speed, mass, turn, taper, collapse, sweep, end });
  }
}
