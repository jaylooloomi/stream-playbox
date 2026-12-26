export function themeFor(sky: number, track: string, playing: boolean) {
  if (playing) return 4;
  if (sky === 2) return 2;
  if (sky === 1) return 3;
  return track === "spiral" ? 1 : 0;
}

type Voice = { id: number; source: AudioBufferSourceNode; gain: GainNode };
export function createRadio(context: () => AudioContext) {
  const get = (id: string) => document.getElementById(id) as HTMLInputElement;
  const panel = document.querySelector<HTMLDialogElement>("#mixer")!;
  const select = document.querySelector<HTMLSelectElement>("#song")!;
  const levels = [get("musicLevel"), get("lakeLevel")];
  const button = get("music"),
    status = get("nowPlaying");
  const buffers = new Map<number, Promise<AudioBuffer>>();
  const voices: (Voice | undefined)[] = [];
  let theme = 0,
    enabled = false,
    muted = false,
    paused = false,
    revision = 0;
  function load(id: number, ctx: AudioContext) {
    let pending = buffers.get(id);
    if (!pending) {
      const url = new URL(`./audio/${id}.mp3`, import.meta.url);
      pending = fetch(url)
        .then((r) => {
          if (!r.ok) throw Error("audio");
          return r.arrayBuffer();
        })
        .then((bytes) => ctx.decodeAudioData(bytes))
        .catch((error) => {
          buffers.delete(id);
          throw error;
        });
      buffers.set(id, pending);
    }
    return pending;
  }
  function fade(voice: Voice, value: number, seconds: number) {
    const param = voice.gain.gain,
      now = voice.source.context.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(value, now + seconds);
  }
  async function mix() {
    const version = ++revision;
    const id = select.value === "-1" ? theme : Number(select.value);
    const title = select.options[id + 1].text;
    const active =
      enabled && !muted && !document.hidden && (!paused || panel.open);
    button.classList.toggle("live", enabled);
    get("listen").textContent = enabled ? "停止播放" : "播放";
    status.textContent = active ? "正在播放　" + title : "已暫停";
    if (!enabled && !voices.length) return;
    const ctx = context();
    await Promise.all(
      [id, 5].map(async (key, channel) => {
        const volume =
          (Number(levels[channel].value) / 100) * (theme === 4 ? 0.48 : 1);
        const old = voices[channel];
        if (!enabled && old) {
          fade(old, 0, 0.15);
          old.source.stop(ctx.currentTime + 0.16);
          voices[channel] = undefined;
          return;
        }
        if (old?.id === key) {
          fade(old, active ? volume : 0, 0.18);
          return;
        }
        if (!active) {
          if (old) fade(old, 0, 0.15);
          return;
        }
        try {
          const buffer = await load(key, ctx);
          if (version !== revision) return;
          const source = ctx.createBufferSource(),
            gain = ctx.createGain();
          source.buffer = buffer;
          source.loop = true;
          gain.gain.value = 0;
          source.connect(gain).connect(ctx.destination);
          source.start();
          const voice = { id: key, source, gain };
          voices[channel] = voice;
          fade(voice, volume, 0.85);
          if (old) {
            fade(old, 0, 0.85);
            old.source.stop(ctx.currentTime + 0.9);
          }
        } catch {
          if (version === revision)
            status.textContent = "音訊載入失敗，請重新開啟播放";
        }
      }),
    );
  }
  let stopped = false;
  function unlock() {
    if (stopped) return;
    if (!window.AudioContext) {
      status.textContent = "此瀏覽器不支援音訊";
      return;
    }
    enabled = true;
    void context()
      .resume()
      .catch(() => {
        status.textContent = "請再按一次播放";
      });
    void mix();
  }
  function update() {
    for (const level of levels)
      level.nextElementSibling!.textContent = level.value + "%";
    void mix();
  }
  levels.forEach((level) => (level.oninput = update));
  select.onchange = update;
  button.onclick = () => {
    panel.showModal();
    unlock();
  };
  panel.onclose = () => void mix();
  get("listen").onclick = () => {
    stopped = enabled;
    if (enabled) {
      enabled = false;
      void mix();
    } else unlock();
  };
  document.addEventListener("visibilitychange", () => void mix());
  window.addEventListener("keydown", (e) => {
    if (
      e.key.toLowerCase() !== "m" ||
      e.repeat ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    if (panel.open) panel.close();
    else if (!document.querySelector("dialog[open]") && theme !== 4)
      button.click();
  });
  update();
  return {
    unlock,
    scene(
      sky: number,
      track: string,
      playing: boolean,
      silent: boolean,
      freeze: boolean,
    ) {
      const next = themeFor(sky, track, playing);
      if (next === theme && silent === muted && freeze === paused) return;
      theme = next;
      muted = silent;
      paused = freeze;
      void mix();
    },
  };
}
