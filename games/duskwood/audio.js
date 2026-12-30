import { tr } from './lang.js';

// Decode only the layers in use. Offline exports embed the same MP3s.
const el = (id) => document.getElementById(id);
let ctx,
  noise,
  master,
  enabled = true,
  biome = 0;
const layers = { score: {}, forest: {} };
function mix() {
  for (const [id, l] of Object.entries(layers))
    if (l.gain)
      l.gain.gain
        .cancelScheduledValues(ctx.currentTime)
        .setTargetAtTime(+el(id).value / 100, ctx.currentTime, 0.09);
}
async function loop(id, file) {
  const layer = layers[id];
  if (!ctx || !enabled || layer.file === file) return;
  layer.file = file;
  const ticket = (layer.ticket = Symbol());
  try {
    const res = await fetch(
      window.duskAudio?.[file] ?? '../../duskwood/' + file + '.mp3',
    );
    if (!res.ok) throw Error();
    const data = await ctx.decodeAudioData(await res.arrayBuffer());
    if (ticket !== layer.ticket) return;
    const t = ctx.currentTime;
    if (layer.source) {
      layer.gain.gain.cancelScheduledValues(t).setTargetAtTime(0, t, 0.35);
      layer.source.stop(t + 2);
    }
    const source = (layer.source = ctx.createBufferSource());
    const gain = (layer.gain = ctx.createGain());
    source.buffer = data;
    source.loop = true;
    source.connect(gain).connect(master);
    if (id === 'score' && file === 'D') {
      // Darken the existing bell score and let its echoes recede into the forest.
      source.playbackRate.value = 0.92;
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 230;
      low.gain.value = 2.5;
      const air = ctx.createBiquadFilter();
      air.frequency.value = 2700;
      const echo = ctx.createDelay();
      echo.delayTime.value = 0.47;
      const wet = ctx.createGain();
      wet.gain.value = 0.19;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.31;
      source.disconnect();
      source.connect(low).connect(gain);
      low.connect(air).connect(echo).connect(wet).connect(gain);
      echo.connect(feedback).connect(air);
      source.onended = () => feedback.disconnect();
    }
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(+el(id).value / 100, t + 1.3);
    source.start();
  } catch {
    if (ticket === layer.ticket) {
      layer.file = null;
      el('soundStatus').textContent = tr('載入失敗，請關閉聲音再開啟。');
    }
  }
}
export function soundtrack(index) {
  biome = index;
  const choice = el('track').value;
  loop('score', choice === 'auto' ? ['A', 'B', 'C', 'D', 'E'][biome] : choice);
}
function initialize() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
}
async function play() {
  initialize();
  if (enabled) {
    if (ctx.state !== 'running') await ctx.resume();
    if (!enabled) return;
    el('soundStatus').textContent = '';
    loop('forest', 'night');
    soundtrack(biome);
  }
  master.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, 0.03);
  el('mute').textContent = enabled ? tr('關閉聲音') : tr('開啟聲音');
  el('sound').classList.toggle('muted', !enabled);
  el('sound').title = enabled ? tr('♫ 音場') : tr('♪ 靜音');
}
function toggle() {
  enabled = !enabled;
  play();
}
function unlock() {
  if (enabled && (!ctx || ctx.state !== 'running')) play();
}
for (const event of ['pointerdown', 'pointerup', 'keydown', 'click'])
  document.addEventListener(event, unlock, { capture: true });
if (window.AudioContext) play();
el('sound').onclick = () => {
  if (!enabled) toggle();
  el('mixer').showModal();
};
el('mute').onclick = toggle;
el('track').onchange = () => soundtrack(biome);
el('score').oninput = el('forest').oninput = mix;
document.addEventListener('visibilitychange', () => {
  if (enabled && ctx) document.hidden ? ctx.suspend() : ctx.resume();
});
// Short resonances and filtered noise transients, positioned across the board.
export function cue(kind, p) {
  if (!enabled || ctx?.state !== 'running' || !+el('effects').value) return;
  const t = ctx.currentTime;
  function voice(freq, end, duration, level, delay = 0, noiseBand = 0) {
    const start = t + delay;
    const src = noiseBand ? ctx.createBufferSource() : ctx.createOscillator();
    const env = ctx.createGain(),
      pan = ctx.createStereoPanner();
    if (noiseBand) {
      src.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = noiseBand;
      src.connect(filter).connect(env);
    } else {
      src.frequency.setValueAtTime(freq, start);
      src.frequency.exponentialRampToValueAtTime(end, start + duration);
      src.connect(env);
    }
    pan.pan.value = ((p % 9) - 4) * 0.16;
    env.connect(pan).connect(master);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(
      (level * el('effects').value) / 100,
      start + 0.006,
    );
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.start(start);
    src.stop(start + duration);
  }
  if (kind === 'drift') {
    voice(105, 38, 0.55, 0.18);
    voice(0, 0, 0.66, 0.28, 0, 340);
    voice(0, 0, 0.4, 0.13, 0.16, 980);
  } else if (kind === 'dice') {
    for (const [i, offset] of [0, 0.44, 0.72, 0.9, 1.02, 1.1].entries()) {
      voice(380 + i * 41, 135, 0.08, 0.21 - i * 0.017, offset);
      voice(0, 0, 0.075, 0.27 - i * 0.02, offset, 1900 + i * 130);
    }
  } else if (kind === 'step') {
    voice(290, 104, 0.12, 0.14);
    voice(0, 0, 0.095, 0.23, 0, 1400);
  } else if (kind === 'cast') {
    voice(0, 0, 0.44, 0.23, 0, 2800);
    voice(235, 920, 0.43, 0.064);
  } else if (kind === 'swing') voice(0, 0, 0.21, 0.38, 0, 920);
  else {
    voice(135, 41, 0.35, 0.32);
    voice(0, 0, 0.28, 0.55, 0, kind === 'bolt' ? 520 : 2200);
    if (kind === 'bolt') voice(0, 0, 0.92, 0.62, 0.08, 165);
    else
      for (const f of kind === 'guard'
        ? [1380, 2297, 3420]
        : kind === 'magic'
          ? [682, 1083, 1719]
          : [811, 2187])
        voice(f, f * 0.99, 0.56, 0.048);
  }
}
