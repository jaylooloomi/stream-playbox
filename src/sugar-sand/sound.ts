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

// A filtered noise bed for the scrape of the ruler. Audio starts only on opt-in.
export class SandSound {
  private context?: AudioContext;
  private volume?: GainNode;
  private filter?: BiquadFilterNode;
  private nextScrape = 0;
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
  cue(kind: 'ready' | 'land' | 'focus' | 'seal' | 'clear' | 'win' | 'near' | 'miss', variation = 0) {
    const ctx = this.context;
    if (!ctx || !this.enabled) return;
    const [hz, end, duration, volume] = {
      ready: [290, 455, 0.32, 0.025],
      land: [340, 132, 0.12, 0.085],
      focus: [910, 720, 0.18, 0.037],
      seal: [584, 580, 0.65, 0.052],
      clear: [210, 66, 0.3, 0.08],
      win: [560, 1120, 0.45, 0.095],
      near: [465, 388, 0.25, 0.072],
      miss: [245, 130, 0.18, 0.05],
    }[kind];
    const t = ctx.currentTime,
      pitch = 1 + variation * 0.18;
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
      const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = (Math.random() * 2 - 1) * (Math.random() < 0.01 ? 1 : 0.24);
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      this.filter = context.createBiquadFilter();
      this.filter.type = 'bandpass';
      this.filter.Q.value = 0.7;
      this.volume = context.createGain();
      this.volume.gain.value = 0;
      source.connect(this.filter).connect(this.volume).connect(context.destination);
      source.start();
      this.setTrack(this.track);
      this.setRoom(this.rain);
    }
    this.enabled = !this.enabled;
    if (this.enabled) await this.context.resume();
    else await this.context.suspend();
    return this.enabled;
  }
  scrape(amount: number) {
    if (!this.enabled || !this.context || !this.volume || !this.filter) return;
    const now = this.context.currentTime;
    // The noise envelope lasts longer than one display frame.
    if (now < this.nextScrape) return;
    this.nextScrape = now + 0.03;
    const gain = this.volume.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0.34 * Math.min(amount, 1), now, 0.012);
    gain.setTargetAtTime(0, now + 0.045, 0.038);
    this.filter.frequency.setTargetAtTime(1200 + Math.random() * 800 + amount * 550, now, 0.025);
  }
}
