import type { Foley } from './foley';

export function setupMixer(foley: Foley) {
  const panel = document.querySelector<HTMLDialogElement>('#mixer')!;
  const button = (id: string) =>
    document.querySelector<HTMLButtonElement>('#' + id)!;
  const open = button('sound'),
    effects = button('effects');
  const status = document.querySelector('#audio-status')!;
  const track = document.querySelector<HTMLSelectElement>('#track')!;
  let context: AudioContext | undefined;
  const active = (b: HTMLButtonElement) =>
    b.getAttribute('aria-pressed') === 'true';
  const refresh = () => {
    const enabled = [effects, button('music'), button('rain')].some(active);
    open.setAttribute('aria-pressed', String(enabled));
    open.textContent = enabled ? '♫ 已開' : '♫ 聲音';
  };
  open.onclick = () => panel.showModal();
  // Suspend the transport, keeping the loop positions and the user's mix.
  document.addEventListener('visibilitychange', async () => {
    if (!context || context.state === 'closed') return;
    try {
      if (document.hidden) await context.suspend();
      else if (active(button('music')) || active(button('rain')))
        await context.resume();
    } catch {
      status.textContent = '請重新開啟音樂或雨聲';
    }
  });

  function layer(id: string) {
    const toggle = button(id);
    const level = document.querySelector<HTMLInputElement>(
      '#' + id + '-level',
    )!;
    let pending: AbortController | undefined;
    let current: { source: AudioBufferSourceNode; gain: GainNode } | undefined;
    const volume = () => level.valueAsNumber / 100;
    level.oninput = () => {
      if (current && context)
        current.gain.gain.setTargetAtTime(volume(), context.currentTime, 0.04);
    };
    function fade() {
      if (!current || !context) return;
      const { gain, source } = current;
      gain.gain.setTargetAtTime(0, context.currentTime, 0.07);
      source.stop(context.currentTime + 0.45);
      current = undefined;
    }
    function state(enabled: boolean) {
      toggle.setAttribute('aria-pressed', String(enabled));
      if (id === 'music')
        toggle.textContent = enabled ? '停止音樂' : '播放音樂';
      refresh();
    }
    function stop() {
      pending?.abort();
      fade();
      state(false);
    }
    async function play() {
      pending?.abort();
      const request = (pending = new AbortController());
      const number = id === 'rain' ? '6' : track.value;
      const name = id === 'rain' ? '窗邊雨聲' : track.selectedOptions[0].text;
      state(true);
      status.textContent = '載入中 · ' + name;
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
        const source = ctx.createBufferSource(),
          gain = ctx.createGain();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain).connect(ctx.destination);
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.setTargetAtTime(volume(), ctx.currentTime, 0.12);
        source.start();
        fade();
        current = { source, gain };
        status.textContent = '播放中 · ' + name;
      } catch {
        if (request.signal.aborted) return;
        stop();
        status.textContent = name + ' 載入失敗，請再試一次';
      }
    }
    toggle.onclick = () => {
      if (active(toggle)) {
        stop();
        status.textContent = '';
      } else void play();
    };
    return { stop, play };
  }
  const music = layer('music'),
    rain = layer('rain');
  track.onchange = music.play;
  effects.onclick = async () => {
    effects.disabled = button('mute').disabled = true;
    try {
      effects.setAttribute('aria-pressed', String(await foley.toggle()));
    } catch {
      status.textContent = '操作音效不可用';
    } finally {
      effects.disabled = button('mute').disabled = false;
      refresh();
    }
  };
  button('mute').onclick = () => {
    music.stop();
    rain.stop();
    if (active(effects)) effects.click();
    status.textContent = '已靜音';
  };
  return panel;
}
