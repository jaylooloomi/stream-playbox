import type { Foley } from './foley';
import { languagePicker, locale } from '../i18n/tr';
import { tr } from './lang';

// The files already contain a musical crossfade. Correct only the residual
// sample discontinuity after MP3 decoding, without shifting the loop period.
export function smoothLoop(
  buffer: Pick<
    AudioBuffer,
    'numberOfChannels' | 'sampleRate' | 'getChannelData'
  >,
) {
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    const n = data.length;
    const width = Math.min(
      Math.round(buffer.sampleRate / 1000),
      Math.floor(n / 2),
    );
    if (width < 2) continue;
    const slope = (data[1] - data[0] + data[n - 1] - data[n - 2]) / 2;
    const offset = (data[n - 1] + slope - data[0]) / 2;
    for (let i = 0; i < width; i++) {
      const t = i / (width - 1);
      const correction = offset * (1 - t * t * (3 - 2 * t));
      data[i] += correction;
      data[n - 1 - i] -= correction;
    }
  }
}

export function setupMixer(foley: Foley) {
  const panel = document.querySelector<HTMLDialogElement>('#mixer')!;
  const button = (id: string) =>
    document.querySelector<HTMLButtonElement>('#' + id)!;
  const open = button('sound'),
    effects = button('effects');
  const language = document.createElement('label');
  language.append(tr('語言'), languagePicker());
  // "Done" with a sticker case and "done" with this panel are different words here.
  if (locale === 'ja' || locale === 'ko') button('done').textContent = tr('關閉');
  panel.querySelector('form')!.before(language);
  const status = document.querySelector('#audio-status')!;
  const track = document.querySelector<HTMLSelectElement>('#track')!;
  let context: AudioContext | undefined;
  const active = (b: HTMLButtonElement) =>
    b.getAttribute('aria-pressed') === 'true';
  let restore: (() => void) | undefined;
  const refresh = () => {
    const enabled = [effects, button('music'), button('rain')].some(active);
    if (enabled) restore = undefined;
    button('mute').textContent = restore ? tr('恢復聲音') : tr('全部靜音');
    open.setAttribute('aria-pressed', String(enabled));
    button('step-sound').setAttribute('aria-pressed', String(enabled));
    open.textContent = enabled ? tr('♫ 已開') : tr('♫ 聲音');
  };
  open.onclick = () => panel.showModal();
  button('step-sound').onclick = () => panel.showModal();
  panel.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((level) => {
    const value = document.createElement('span');
    value.className = 'percent';
    value.setAttribute('aria-hidden', 'true');
    level.after(value);
    const showLevel = () => {
      value.textContent = level.value + '%';
      level.setAttribute('aria-valuetext', value.textContent);
    };
    level.addEventListener('input', showLevel);
    showLevel();
  });
  const fading = new Set<GainNode>();
  // Suspend the transport, keeping the loop positions and the user's mix.
  document.addEventListener('visibilitychange', async () => {
    if (!context || context.state === 'closed') return;
    try {
      if (document.hidden) {
        // A suspended clock would replay old fade tails on the next unmute.
        for (const gain of fading) gain.disconnect();
        fading.clear();
        await context.suspend();
      } else if (active(effects) || active(button('music')) || active(button('rain')))
        await context.resume();
    } catch {
      status.textContent = tr('請重新開啟聲音');
    }
  });

  function layer(id: string) {
    const toggle = button(id);
    const level = document.querySelector<HTMLInputElement>(
      '#' + id + '-level',
    )!;
    let pending: AbortController | undefined;
    let current:
      | {
          source: AudioBufferSourceNode;
          started: number;
          gain: GainNode;
          number: string;
          name: string;
        }
      | undefined;
    const volume = () => level.valueAsNumber / 100;
    level.oninput = () => {
      if (current && context)
        current.gain.gain.setTargetAtTime(volume(), context.currentTime, 0.04);
    };
    function fade() {
      if (!current || !context) return;
      const { gain, source } = current;
      gain.gain.setTargetAtTime(0, context.currentTime, 0.07);
      fading.add(gain);
      source.addEventListener('ended', () => fading.delete(gain), { once: true });
      source.stop(context.currentTime + 0.45);
      current = undefined;
    }
    function state(enabled: boolean) {
      toggle.setAttribute('aria-pressed', String(enabled));
      if (id === 'music')
        toggle.textContent = enabled ? tr('停止音樂') : tr('播放音樂');
      refresh();
    }
    function stop() {
      pending?.abort();
      fade();
      state(false);
    }
    function start(ctx: AudioContext, buffer: AudioBuffer, number: string, name: string, offset = 0) {
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(ctx.destination);
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.setTargetAtTime(volume(), now, 0.12);
      source.start(now, offset);
      fade();
      current = { source, gain, number, name, started: now - offset };
      status.textContent = tr`播放中 · ${name}`;
    }
    function snapshot() {
      if (!active(toggle)) return;
      if (!current || !context) return play;
      const { source, number, name, started } = current;
      const buffer = source.buffer!;
      const offset = (context.currentTime - started) % buffer.duration;
      return () => {
        if (id === 'music') track.value = number;
        state(true);
        start(context!, buffer, number, name, offset);
      };
    }
    async function play() {
      pending?.abort();
      const number = id === 'rain' ? '6' : track.value;
      const name = id === 'rain' ? tr('窗邊雨聲') : track.selectedOptions[0].text;
      if (current?.number === number) {
        status.textContent = tr`播放中 · ${current.name}`;
        return;
      }
      const request = (pending = new AbortController());
      state(true);
      status.textContent = tr`載入中 · ${name}`;
      try {
        const ctx = (context ??= new AudioContext());
        await ctx.resume();
        const response = await fetch(
          new URL('../../peach-audio/' + number + '.mp3', location.href),
          { signal: request.signal },
        );
        if (!response.ok) throw Error('audio unavailable');
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        if (request.signal.aborted) return;
        smoothLoop(buffer);
        start(ctx, buffer, number, name);
      } catch {
        if (request.signal.aborted) return;
        if (current && id === 'music') {
          track.value = current.number;
          status.textContent = tr`換曲失敗，繼續播放 ${current.name}`;
          return;
        }
        stop();
        status.textContent = tr`${name} 載入失敗，請再試一次`;
      } finally {
        if (pending === request) pending = undefined;
      }
    }
    toggle.onclick = () => {
      if (active(toggle)) {
        stop();
        status.textContent = '';
      } else void play();
    };
    return { stop, play, snapshot };
  }
  const music = layer('music'),
    rain = layer('rain');
  // Music plays from the start. Browsers hold it back until the first touch or
  // key, so wait for that. Stopping it is remembered; a stream background
  // (?clean=1) has no visible controls and stays quiet.
  const musicPreference = 'peach-studio-music';
  function rememberMusic(value: 'on' | 'off') {
    waiting = false;
    try { localStorage.setItem(musicPreference, value); } catch { /* Session only. */ }
  }
  let waiting = new URLSearchParams(location.search).get('clean') !== '1';
  try { waiting &&= localStorage.getItem(musicPreference) !== 'off'; } catch { /* Default on. */ }
  function startMusic() {
    if (!waiting || document.hidden || context?.state !== 'running') return;
    waiting = false;
    void music.play();
  }
  if (waiting) {
    const unlock = () => {
      if (waiting) void context?.resume().then(startMusic, () => {});
      else for (const type of gestures) removeEventListener(type, unlock, true);
    };
    const gestures = ['pointerup', 'keydown', 'click'];
    try {
      context = new AudioContext();
      context.addEventListener('statechange', startMusic);
      document.addEventListener('visibilitychange', startMusic);
      for (const type of gestures) addEventListener(type, unlock, true);
      startMusic();
    } catch { waiting = false; }
  }
  const toggleMusic = button('music').onclick!;
  button('music').onclick = (event) => {
    rememberMusic(active(button('music')) ? 'off' : 'on');
    toggleMusic.call(button('music'), event);
  };
  track.onchange = () => {
    rememberMusic('on');
    void music.play();
  };
  const effectLevel = document.querySelector<HTMLInputElement>('#effects-level')!;
  const volume = () => effectLevel.valueAsNumber / 100;
  effectLevel.oninput = () => foley.setLevel(volume());
  // Tool sounds are part of the toy. Start them with the first deliberate
  // touch unless this player has switched them off before.
  const preference = 'peach-studio-effects';
  function remember(value: string) {
    try { localStorage.setItem(preference, value); } catch { /* Session only. */ }
  }
  let untouched = true;
  try { untouched = localStorage.getItem(preference) !== 'off'; } catch { /* Default on. */ }
  const begin = () => {
    if (!untouched) return;
    untouched = false;
    if (!active(effects)) void toggleEffects();
  };
  effects.onclick = () => {
    untouched = false;
    remember(active(effects) ? 'off' : 'on');
    return toggleEffects();
  };
  async function toggleEffects() {
    effects.disabled = button('mute').disabled = true;
    try {
      const enabled = await foley.toggle((context ??= new AudioContext()), volume());
      effects.setAttribute('aria-pressed', String(enabled));
    } catch {
      status.textContent = tr('操作音效不可用');
    } finally {
      effects.disabled = button('mute').disabled = false;
      refresh();
    }
  }
  button('mute').onclick = () => {
    if (waiting) rememberMusic('off');
    // Silence asked for before the first touch must outlast it.
    if (untouched) {
      untouched = false;
      remember('off');
    }
    if (restore) {
      const resume = restore;
      restore = undefined;
      void context?.resume().catch(() => { status.textContent = tr('請重新開啟聲音'); });
      status.textContent = tr('已恢復聲音');
      resume();
      refresh();
      return;
    }
    if (active(button('music'))) rememberMusic('off');
    const song = music.snapshot(), ambience = rain.snapshot(), tools = active(effects);
    music.stop();
    rain.stop();
    if (tools) effects.click();
    if (song || ambience || tools) {
      restore = () => {
        if (song) {
          rememberMusic('on');
          song();
        }
        ambience?.();
        if (tools) effects.click();
      };
      button('mute').textContent = tr('恢復聲音');
    }
    status.textContent = tr('已靜音');
  };
  return { panel, begin };
}
