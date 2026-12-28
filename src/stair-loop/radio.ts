import { bellText } from "./bell-text";
import { languagePicker } from "../i18n/tr";
import { tr } from "./lang";
export function themeFor(sky: number, track: string, playing: boolean) {
  if (playing) return 4;
  if (sky === 2) return 2;
  if (sky === 1) return 3;
  return track === "spiral" ? 1 : 0;
}

const settingsKey = "stair-loop.mix.v1";
export function readMix(raw: string | null) {
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(raw ?? "{}") ?? {};
  } catch {}
  function value(n: unknown, min: number, max: number, fallback: number) {
    return typeof n === "number" && Number.isInteger(n) && n >= min && n <= max
      ? n
      : fallback;
  }
  return {
    song: value(data.song, -1, 4, -1),
    music: value(data.music, 0, 100, 38),
    lake: value(data.lake, 0, 100, 12),
    stopped: data.stopped === true,
    muted: data.muted === true,
  };
}
type Voice = { id: number; source: AudioBufferSourceNode; gain: GainNode };
// Keep the first attack on initial playback. The tail approaches the same
// sample immediately preceding loopStart on each channel, without a hard cut.
export function spliceLoop(samples: Float32Array, count: number) {
  const offset = samples.length - count;
  for (let i = 0; i < count; i++) {
    const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / (count - 1));
    samples[offset + i] += (samples[i] - samples[offset + i]) * w;
  }
}
function overlap(buffer: AudioBuffer) {
  return Math.min(
    Math.round(buffer.sampleRate * 0.16),
    Math.floor(buffer.length / 2),
  );
}
export function createRadio(context: () => AudioContext) {
  const get = (id: string) => document.getElementById(id) as HTMLInputElement;
  const panel = document.querySelector<HTMLDialogElement>("#mixer")!;
  const select = document.querySelector<HTMLSelectElement>("#song")!;
  const language = document.createElement("label");
  language.append(tr("語言"), languagePicker());
  panel.append(language);
  const levels = [get("musicLevel"), get("lakeLevel")];
  let raw = null;
  try {
    raw = localStorage.getItem(settingsKey);
  } catch {}
  const settings = readMix(raw);
  select.value = String(settings.song);
  levels[0].value = String(settings.music);
  levels[1].value = String(settings.lake);
  function save() {
    try {
      localStorage.setItem(
        settingsKey,
        JSON.stringify({
          ...settings,
          song: Number(select.value),
          music: Number(levels[0].value),
          lake: Number(levels[1].value),
        }),
      );
    } catch {}
  }
  const button = get("music"),
    status = get("nowPlaying");
  let interrupted = false;
  const buffers = new Map<number, Promise<AudioBuffer>>();
  const voices: (Voice | undefined)[] = [];
  let theme = 0,
    enabled = false,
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
        .then((buffer) => {
          for (let i = 0; i < buffer.numberOfChannels; i++)
            spliceLoop(buffer.getChannelData(i), overlap(buffer));
          return buffer;
        })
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
      !interrupted &&
      enabled &&
      !settings.muted &&
      !document.hidden &&
      (!paused || panel.open);
    button.classList.toggle("live", enabled && !settings.muted);
    get("sound").textContent = settings.muted ? bellText.mute : bellText.on;
    get("master").textContent = settings.muted
      ? tr("解除靜音（K）")
      : tr("全部靜音（K）");
    get("master").setAttribute("aria-pressed", String(settings.muted));
    get("listen").textContent = enabled ? tr("停止播放") : tr("播放");
    status.textContent = settings.muted
      ? tr("已靜音，包含敲鈴音效")
      : active
        ? tr("正在播放") + "　" + title
        : tr("已停止");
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
          source.loopStart = overlap(buffer) / buffer.sampleRate;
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
            status.textContent = tr("音訊載入失敗，請重新開啟播放");
        }
      }),
    );
  }
  function unlock() {
    if (settings.stopped) return;
    if (!window.AudioContext) {
      status.textContent = tr("此瀏覽器不支援音訊");
      return;
    }
    enabled = true;
    void context()
      .resume()
      .catch(() => {
        status.textContent = tr("請再按一次播放");
      });
    void mix();
  }
  function update() {
    for (const level of levels)
      level.nextElementSibling!.textContent = level.value + "%";
    void mix();
  }
  levels.forEach((level) => {
    level.oninput = update;
    level.onchange = save;
  });
  select.onchange = () => {
    update();
    save();
  };
  button.onclick = () => {
    panel.showModal();
    unlock();
  };
  panel.onclose = () => void mix();
  get("listen").onclick = () => {
    settings.stopped = enabled;
    save();
    if (enabled) {
      enabled = false;
      void mix();
    } else unlock();
  };
  get("master").onclick = get("sound").onclick = () => {
    settings.muted = !settings.muted;
    save();
    if (!settings.muted && window.AudioContext) {
      void context().resume();
      if (!settings.stopped) enabled = true;
    }
    void mix();
  };
  document.addEventListener("visibilitychange", () => void mix());
  window.addEventListener("keydown", (e) => {
    if (
      e.key.toLowerCase() === "k" &&
      !e.repeat &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      get("master").click();
      return;
    }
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
    interrupt(value: boolean) {
      interrupted = value;
      void mix();
    },
    get muted() {
      return settings.muted;
    },
    get motionEnabled() {
      return enabled && !settings.stopped && !settings.muted && !interrupted;
    },
    scene(sky: number, track: string, playing: boolean, freeze: boolean) {
      const next = themeFor(sky, track, playing);
      if (next === theme && freeze === paused) return;
      theme = next;
      paused = freeze;
      void mix();
    },
  };
}
