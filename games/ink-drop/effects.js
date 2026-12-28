import { tr } from './lang.js';
import { voice, impactSound } from './foley.js';
const names = {
  orbit: '軌道交鋒',
  ignition: '霓虹起跑',
  lounge: '星港漫步',
  sprint: '最後衝刺',
  brush: '筆墨飛舞',
};
export function sceneTrack({ puzzle, waiting, left, result, replay }) {
  if (puzzle) return 'lounge';
  if (replay || result) return 'brush';
  if (waiting) return 'ignition';
  return left <= 10000 ? 'sprint' : 'orbit';
}

// One decoded buffer per track. Superseded fetches must never start a stale cue.
const cache = new Map();
let audio,
  master,
  duck,
  music,
  room,
  fx,
  current,
  bed,
  wanted,
  enabled = false,
  quiet = false;
let panel,
  select,
  status,
  trigger,
  mute,
  mini,
  scene = 'orbit';
function ramp(param, value, seconds = 0.06) {
  const t = audio.currentTime;
  param.cancelScheduledValues(t);
  param.setTargetAtTime(value, t, seconds);
}
function buffer(id) {
  if (!cache.has(id)) {
    const path = import.meta.env.BASE_URL + 'ink-drop/audio/' + id + '.mp3';
    cache.set(
      id,
      fetch(path)
        .then((r) => {
          if (!r.ok) throw Error('Missing track');
          return r.arrayBuffer();
        })
        .then((bytes) => audio.decodeAudioData(bytes))
        .catch((err) => {
          cache.delete(id);
          throw err;
        }),
    );
  }
  return cache.get(id);
}
function play(data, bus) {
  const node = audio.createBufferSource(),
    gain = audio.createGain();
  node.buffer = data;
  node.loop = true;
  node.connect(gain).connect(bus);
  gain.gain.value = 0;
  node.start();
  ramp(gain.gain, 1, 0.14);
  return { node, gain };
}
function mix() {
  if (!audio) return;
  ramp(music.gain, Number(panel.querySelector('#music-level').value) / 150);
  ramp(
    room.gain,
    (Number(panel.querySelector('#room-level').value) / 100) *
      (scene === 'ignition' ? 0.16 : 0.1),
  );
  ramp(fx.gain, Number(panel.querySelector('#fx-level').value) / 100);
  ramp(master.gain, enabled && !quiet ? 1 : 0, 0.025);
}
async function cue() {
  if (!enabled) return;
  const id = select.value === 'auto' ? scene : select.value;
  if (wanted === id) {
    prepareNext();
    return;
  }
  wanted = id;
  status.textContent = tr('載入中…');
  try {
    const data = await buffer(id);
    if (wanted !== id || !enabled) return;
    if (current?.id !== id) {
      if (current) {
        const build = current.id === 'orbit' && id === 'sprint';
        ramp(current.gain.gain, 0, build ? 0.55 : 0.12);
        current.node.stop(audio.currentTime + (build ? 2.8 : 0.8));
      }
      current = { ...play(data, music), id };
      if (id === 'sprint') ramp(current.gain.gain, 1, 0.55);
    }
    status.textContent = tr(names[id]);
    prepareNext();
  } catch {
    if (wanted === id) status.textContent = tr('配樂未載入，請切換曲目');
  }
}
// Only warm the upcoming cues after playback is enabled. Failed preloads
// leave the cache empty so the actual transition can still fetch the track.
function prepareNext() {
  if (!enabled || select.value !== 'auto' || quiet) return;
  const upcoming =
    scene === 'orbit'
      ? ['sprint', 'brush']
      : scene === 'sprint'
        ? ['brush']
        : ['orbit'];
  for (const id of upcoming)
    if (!cache.has(id)) void buffer(id).catch(() => {});
}
function channel() {
  const gain = audio.createGain();
  gain.connect(master);
  return gain;
}
function toggle() {
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = 0;
    // Smooth ceiling even if both players clear at full mixer volume.
    const limit = audio.createWaveShaper();
    limit.curve = Float32Array.from(
      { length: 4097 },
      (_, i) => 0.84 * Math.tanh((i / 2048 - 1) / 0.84),
    );
    master.connect(limit).connect(audio.destination);
    duck = channel();
    const presence = audio.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 1900;
    presence.Q.value = 0.74;
    presence.gain.value = -4;
    music = audio.createGain();
    music.connect(presence).connect(duck);
    room = channel();
    fx = channel();
  }
  enabled = !enabled;
  trigger.textContent = tr(enabled ? '聲音開' : '聲音關');
  mini.textContent = tr(enabled ? '靜音' : '開聲音');
  mute.textContent = tr(enabled ? '全部靜音 · M' : '開啟聲音 · M');
  mix();
  if (enabled) {
    audio.resume();
    if (!bed)
      buffer('cabin')
        .then((data) => {
          if (!bed && enabled) bed = play(data, room);
        })
        .catch(() => {
          panel.querySelector('#room-note').lastElementChild.textContent =
            tr('環境音未載入');
        });
    cue();
  } else {
    wanted = null;
    status.textContent = tr('已靜音');
    setTimeout(() => {
      if (!enabled) audio.suspend();
    }, 180);
  }
}
export function setupAudio() {
  panel = document.querySelector('#mixer');
  trigger = document.querySelector('#sound');
  mini = document.querySelector('#puzzle-sound');
  mute = panel.querySelector('#mute');
  select = panel.querySelector('select');
  status = panel.querySelector('#now-playing');
  for (const [id, title] of Object.entries(names))
    select.add(new Option(tr(title), id));
  select.onchange = () => {
    if (!enabled) toggle();
    else cue();
  };
  for (const slider of panel.querySelectorAll('input'))
    slider.oninput = () => {
      slider.nextElementSibling.textContent = slider.value + '%';
      mix();
    };
  mute.onclick = mini.onclick = toggle;
  trigger.onclick = () => {
    if (!audio) toggle();
    panel.showModal();
  };
  addEventListener('keydown', (e) => {
    if (
      e.code === 'KeyM' &&
      !e.repeat &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      e.preventDefault();
      toggle();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!audio || !enabled) return;
    if (document.hidden) audio.suspend();
    else audio.resume();
  });
  return panel;
}
let beat = 0,
  lastLead = 0,
  nextLead = 0,
  earliestLead = 0;
function layers(state, paused, next) {
  if (!enabled || paused || !['orbit', 'sprint'].includes(next)) {
    lastLead = 0;
    beat = 0;
    nextLead = earliestLead = 0;
    return;
  }
  const now = audio.currentTime;
  const heat = state.heat ?? 0;
  const lead = Math.abs(state.margin) >= 100 ? Math.sign(state.margin) : 0;
  if (lead && now >= earliestLead && (lead !== lastLead || now >= nextLead)) {
    const tone = voice(audio, fx, lead < 0 ? 1 : 0, 0.13);
    // Blue has a rising pair, pink a falling pair.
    const up = lead > 0;
    tone(0, up ? 440 : 620, up ? 450 : 610, 0.19, 0.055);
    tone(0.12, up ? 660 : 380, up ? 674 : 365, 0.25, 0.063);
    lastLead = lead;
    nextLead = now + 8;
    earliestLead = now + 0.85;
  }
  if (heat < 0.16 || now < beat || select.value !== 'auto') return;
  beat = now + 1.05 - heat * 0.64;
  const pulse = voice(audio, music, null);
  pulse(0, 119, 51, 0.3, 0.19 * Math.min(1, (heat - 0.16) * 3));
  if (heat > 0.48)
    pulse(0.12, 156, 83, 0.17, 0.126 * (heat - 0.48) * 1.9, 'triangle');
  if (heat > 0.74)
    pulse(0.225, 746, 340, 0.09, 0.048 * (heat - 0.74) * 3.8, 'triangle');
}
export function soundtrack(state, paused) {
  layers(state, paused, sceneTrack(state));
  const next = sceneTrack(state);
  if (
    current &&
    select.value === 'auto' &&
    current.id === next &&
    (next === 'orbit' || next === 'sprint')
  ) {
    const step = Math.round((state.heat ?? 0) * 12);
    if (current.step !== step) {
      current.step = step;
      ramp(current.node.playbackRate, 1 + step * 0.008, 0.65);
    }
  }
  if (scene === next && quiet === paused) return;
  scene = next;
  quiet = paused;
  mix();
  cue();
}
export function resultEffect(mode, winner) {
  if (winner < 0) return 'draw';
  return mode === 1 && winner === 1 ? 'loss' : 'win';
}
// Short synthesized impact and sweep effects, with no external recordings.
export function effect(type) {
  if (!enabled || quiet) return;
  const [from, to, duration, volume] = {
    drop: [145, 42, 0.095, 0.065],
    clear: [410, 1100, 0.18, 0.045],
    win: [240, 960, 0.48, 0.06],
    loss: [320, 76, 0.42, 0.052],
    draw: [270, 254, 0.24, 0.046],
    spin: [310, 185, 0.07, 0.035],
    fight: [170, 690, 0.3, 0.06],
    shield: [220, 1180, 0.44, 0.08],
    attack: [860, 90, 0.24, 0.045],
  }[type];
  const t = audio.currentTime,
    osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(fx);
  osc.start(t);
  osc.stop(t + duration);
}

export function strike(event, side) {
  if (!enabled || quiet) return;
  impactSound(audio, fx, event, side);
  if (duck && (event.lines || event.rise || event.hard)) {
    const t = audio.currentTime;
    duck.gain.cancelScheduledValues(t);
    duck.gain.setTargetAtTime(0.61, t, 0.012);
    duck.gain.setTargetAtTime(1, t + 0.09, 0.105);
  }
}
export function movement(action, side) {
  if (!enabled || quiet) return;
  const tone = voice(audio, fx, side);
  if (action === 'down') tone(0, 165, 108, 0.048, 0.033);
  else tone(0, action === 'left' ? 336 : 378, 233, 0.043, 0.028, 'triangle');
}
