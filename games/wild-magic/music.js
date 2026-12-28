import { tr } from "./lang.js";
export const tracks = {
  bloom: "花開巡禮",
  meadow: "晨露小徑",
  fox: "星狐足跡",
  tower: "塔中回聲",
  stars: "群星初醒",
  mist: "霧林微光",
};

export function soundtrack({
  inside,
  chasing,
  night,
  nightAge,
  idle,
  auto,
  time,
}) {
  if (inside) return "tower";
  if (chasing) return "fox";
  if (night) return nightAge < 16 ? "stars" : "mist";
  if (idle >= 12) return "mist";
  if (!auto) return "meadow";
  // Vary the background during unattended tours without restarting at a round boundary.
  return ["bloom", "meadow", "bloom", "mist"][
    Math.floor(Math.max(0, time) / 60) % 4
  ];
}

export function musicPlayer(button, dialog, volume, select, status, mute) {
  const key = "wild-magic.music.volume";
  const choiceKey = "wild-magic.music.track",
    muteKey = "wild-magic.music.muted";
  let muted = false;
  const quiet = () => muted || +volume.value === 0;
  let context,
    bus,
    current,
    loading,
    desired = "bloom",
    blocked = "",
    locked = "",
    timer;
  const cache = new Map();
  try {
    const choice = localStorage.getItem(choiceKey);
    if (choice && Object.hasOwn(tracks, choice)) locked = desired = choice;
    muted = localStorage.getItem(muteKey) === "1";
    const value = localStorage.getItem(key);
    if (value !== null && Number.isFinite(+value)) volume.value = value;
  } catch {}
  for (const [id, name] of Object.entries(tracks))
    select.add(new Option(tr(name), id));
  select.value = locked;
  function display() {
    mute.textContent = quiet() ? tr("恢復配樂") : tr("靜音配樂");
    mute.setAttribute("aria-pressed", String(quiet()));
    const name = tr(tracks[current?.id] || tracks[desired]);
    const running = context?.state === "running" && !document.hidden;
    button.textContent = quiet()
      ? tr("音樂 關")
      : blocked === desired
        ? tr("配樂重試")
        : running
          ? tr("♫ 配樂")
          : tr("♫ 播放");
    status.textContent = quiet()
      ? tr("音樂已靜音")
      : blocked === desired
        ? tr("音樂載入失敗，點此重試")
        : loading
          ? tr`載入中 · ${tr(tracks[loading.id])}`
          : running && current
            ? tr`播放中 · ${name}`
            : tr`點此播放 · ${name}`;
  }
  function sync() {
    clearTimeout(timer);
    if (context) {
      const suspend = document.hidden || quiet();
      bus.gain.setTargetAtTime(
        suspend ? 0 : +volume.value / 100,
        context.currentTime,
        0.045,
      );
      if (suspend)
        timer = setTimeout(() => {
          if (document.hidden || quiet())
            void context.suspend().catch(() => {});
        }, 320);
      else if (context.state !== "running")
        void context.resume().catch(() => {});
    }
    display();
  }
  function unlock() {
    if (document.hidden || quiet()) return;
    if (!context) {
      try {
        context = new AudioContext();
        bus = context.createGain();
        bus.gain.value = 0;
        bus.connect(context.destination);
        context.onstatechange = display;
      } catch {
        button.textContent = tr("音樂不可用");
        return;
      }
    }
    if (context.state !== "running") void context.resume().catch(() => {});
    sync();
    void change();
  }
  async function change() {
    if (loading && loading.id !== desired) {
      loading.controller.abort();
      loading = null;
      display();
    }
    if (
      !context ||
      loading ||
      document.hidden ||
      quiet() ||
      desired === current?.id ||
      blocked === desired
    )
      return;
    const id = desired;
    const request = { id, controller: new AbortController() };
    loading = request;
    const timeout = setTimeout(() => request.controller.abort(), 15000);
    display();
    try {
      let buffer = cache.get(id);
      if (!buffer) {
        const response = await fetch(
          import.meta.env.BASE_URL + "wild-magic/music/" + id + ".mp3",
          { signal: request.controller.signal },
        );
        if (!response.ok) throw Error("Missing score");
        const bytes = await response.arrayBuffer();
        clearTimeout(timeout);
        buffer = await context.decodeAudioData(bytes);
        // Decoding cannot be aborted. Ignore stale results, even after A → B → A.
        if (loading !== request) return;
        // Mist's left channel averages 11 dB below the right. Apply once
        // before caching, leaving a little of the original stereo bias.
        if (id === "mist" && buffer.numberOfChannels === 2) {
          const left = buffer.getChannelData(0);
          const trim = 10 ** (9 / 20);
          for (let i = 0; i < left.length; i++) left[i] *= trim;
        }
      }
      cache.delete(id);
      cache.set(id, buffer);
      if (cache.size > 3) cache.delete(cache.keys().next().value);
      if (id !== desired || document.hidden || quiet()) return;
      const src = context.createBufferSource(),
        gain = context.createGain();
      src.buffer = buffer;
      src.loop = true;
      src.connect(gain).connect(bus);
      const now = context.currentTime,
        fade = current ? 1.55 : 0.65;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1, now + fade);
      src.onended = () => {
        src.disconnect();
        gain.disconnect();
      };
      src.start(now);
      if (current) {
        const level = current.gain.gain;
        const from = level.value;
        level.cancelScheduledValues(now);
        level.setValueAtTime(from, now);
        level.linearRampToValueAtTime(0, now + fade);
        current.src.stop(now + fade + 0.03);
      }
      current = { id, src, gain };
      blocked = "";
    } catch {
      if (loading === request) blocked = id;
    } finally {
      clearTimeout(timeout);
      if (loading === request) {
        loading = null;
        display();
        if (desired !== id) void change();
      }
    }
  }
  function toggleMusic() {
    if (!+volume.value) {
      volume.value = volume.defaultValue;
      volume.oninput();
      return;
    }
    muted = !muted;
    try {
      localStorage.setItem(muteKey, muted ? "1" : "0");
    } catch {}
    if (muted) sync();
    else unlock();
  }
  mute.onclick = toggleMusic;
  function gesture(e) {
    if (
      e.type === "keydown" &&
      e.key.toLowerCase() === "m" &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.metaKey &&
      !e.isComposing &&
      !e.target.closest?.("input,select,textarea,[contenteditable]") &&
      !document.querySelector("dialog[open]:not(#jukebox)")
    ) {
      if (!e.repeat) toggleMusic();
      return;
    }
    if (e.target === mute) return;
    if (!context || context.state !== "running") unlock();
  }
  window.addEventListener("pointerdown", gesture, { capture: true });
  window.addEventListener("keydown", gesture, { capture: true });
  document.addEventListener("visibilitychange", () => {
    sync();
    void change();
  });
  volume.oninput = () => {
    muted = false;
    try {
      localStorage.setItem(key, volume.value);
      localStorage.removeItem(muteKey);
    } catch {}
    if (+volume.value) unlock();
    else sync();
  };
  button.onclick = () => {
    dialog.showModal();
    display();
  };
  status.onclick = () => {
    blocked = "";
    unlock();
  };
  let adaptive = "bloom";
  select.onchange = () => {
    locked = select.value;
    try {
      localStorage.setItem(choiceKey, locked);
    } catch {}
    desired = locked || adaptive;
    blocked = "";
    unlock();
  };
  display();
  return (id) => {
    adaptive = id;
    if (locked || id === desired) return;
    desired = id;
    void change();
  };
}
