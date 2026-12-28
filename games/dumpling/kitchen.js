import { tr } from "./lang.js";

// Short filtered noise envelopes model soft impacts and dry flour friction.
// No audio context or audio output until a deliberate button press.
export function kitchenAudio(button) {
  let context,
    noise,
    enabled = false;
  const id = (name) => document.getElementById(name);
  const track = id("track"),
    repeat = id("repeat"),
    music = id("music"),
    ambience = id("ambience"),
    effects = id("effects");
  const urls = import.meta.glob("./audio/*.mp3", {
    eager: true,
    query: "?url",
    import: "default",
  });
  const key = "dumpling.mix.v1";
  const controls = [track, repeat, music, ambience, effects];
  try {
    const mix = JSON.parse(localStorage.getItem(key));
    for (const control of controls) {
      if (
        control.options &&
        !Array.from(control.options).some(
          (option) => option.value === mix?.[control.id],
        )
      )
        continue;
      if (mix?.[control.id] != null) control.value = mix[control.id];
    }
  } catch {}
  const buffers = new Map();
  let song,
    room,
    output,
    air,
    generation = 0;
  // Blend once before caching. The final sample then leads directly into
  // the next sample of the intro, even when the main thread is busy.
  function prepareLoop(buffer) {
    const frames = Math.min(Math.round(buffer.sampleRate * 0.032), Math.floor(buffer.length / 2));
    if (frames < 2) return { buffer, offset: 0 };
    const tail = buffer.length - frames;
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const samples = buffer.getChannelData(channel);
      for (let i = 0; i < frames; i++) {
        const phase = (Math.PI / 2) * i / (frames - 1);
        samples[tail + i] = samples[tail + i] * Math.cos(phase) + samples[i] * Math.sin(phase);
      }
    }
    return { buffer, offset: frames / buffer.sampleRate };
  }
  function load(name) {
    if (!buffers.has(name)) {
      buffers.set(
        name,
        fetch(urls["./audio/" + name + ".mp3"])
          .then((response) => {
            if (!response.ok) throw Error();
            return response.arrayBuffer();
          })
          .then((data) => context.decodeAudioData(data))
          .then(prepareLoop)
          .catch((err) => {
            buffers.delete(name);
            throw err;
          }),
      );
    }
    return buffers.get(name);
  }
  function loop({ buffer, offset }, destination, fade = 0.65) {
    const node = context.createBufferSource(),
      gain = context.createGain();
    node.buffer = buffer;
    node.loop = true;
    node.loopStart = offset;
    node.connect(gain).connect(destination);
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + fade);
    node.start(0, offset);
    return {
      start: now,
      duration: buffer.duration - offset,
      stop(seconds = 0.65) {
        const t = context.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(Math.min(1, (t - now) / fade), t);
        gain.gain.linearRampToValueAtTime(0, t + seconds);
        node.stop(t + seconds + 0.01);
      },
    };
  }
  function volumes() {
    if (!context) return;
    output.gain.setTargetAtTime(+music.value / 100, context.currentTime, 0.025);
    air.gain.setTargetAtTime(+ambience.value / 100, context.currentTime, 0.025);
  }
  // The audio clock stops while muted or hidden. A delayed download can
  // safely miss its cue because the previous buffer keeps looping.
  let timer,
    pendingTrack = false,
    playingTrack,
    switching = false,
    retry = false;
  const overlap = 1.8;
  function nextIndex() {
    return (track.selectedIndex + 1) % track.options.length;
  }
  function schedule() {
    clearTimeout(timer);
    if (
      switching ||
      repeat.value !== "all" ||
      context.state !== "running" ||
      document.hidden
    )
      return;
    if (retry || !song) {
      timer = setTimeout(() => advance(true), 5000);
      return;
    }
    const elapsed = context.currentTime - song.start;
    const left = song.duration - (elapsed % song.duration) - overlap;
    if (left <= 0) {
      advance(true);
      return;
    }
    if (left <= 4.1) load(track.options[nextIndex()].value).catch(() => {});
    timer = setTimeout(
      schedule,
      Math.max(20, 1000 * (left > 4.1 ? left - 4 : left)),
    );
  }
  function advance(automatic = false) {
    track.selectedIndex = nextIndex();
    save();
    choose(automatic ? overlap : 0.65);
  }
  id("skip").onclick = () => advance();
  function syncPlayback() {
    if (pendingTrack && !document.hidden && context.state === "running")
      choose();
    else schedule();
  }
  async function choose(fade = 0.65) {
    clearTimeout(timer);
    switching = true;
    const token = ++generation;
    const name = track.value;
    // Suspended contexts cannot finish scheduled fades. Keep only the user's
    // final selection, without starting sources or fetching skipped tracks.
    pendingTrack = document.hidden || context.state !== "running";
    if (pendingTrack) {
      id("audioNote").textContent = tr("恢復播放時套用選曲");
      return;
    }
    if (playingTrack === name && room) {
      switching = retry = false;
      id("audioNote").textContent = "";
      schedule();
      return;
    }
    id("audioNote").textContent = tr("準備音樂中…");
    const jobs = [
      load(name).then(
        (buffer) => {
          if (token !== generation) return;
          song?.stop(fade);
          song = loop(buffer, output, fade);
          playingTrack = name;
          retry = false;
          switching = false;
          schedule();
        },
        (err) => {
          if (token === generation) {
            retry = true;
            switching = false;
            schedule();
          }
          throw err;
        },
      ),
    ];
    if (!room)
      jobs.push(
        load("kitchen").then((buffer) => {
          if (token === generation) room = loop(buffer, air);
        }),
      );
    const results = await Promise.allSettled(jobs);
    if (token === generation)
      id("audioNote").textContent = results.some((r) => r.status === "rejected")
        ? retry && repeat.value === "all"
          ? tr("載入失敗，稍後跳至下一首")
          : tr("部分音軌載入失敗，請重新選曲")
        : "";
  }
  function save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify(
          Object.fromEntries(controls.map((c) => [c.id, c.value])),
        ),
      );
    } catch {}
  }
  // Suspending Web Audio freezes scheduled sources. Only continuous music
  // and room tone should resume when the player returns.
  const activeEffects = new Set();
  function effectSource() {
    const source = context.createBufferSource();
    activeEffects.add(source);
    source.onended = () => activeEffects.delete(source);
    return source;
  }
  function stopEffects() {
    for (const source of activeEffects) {
      source.stop();
      source.disconnect();
    }
    activeEffects.clear();
  }
  for (const control of controls)
    control.oninput = () => {
      save();
      volumes();
      if (control === effects && effects.value === "0") stopEffects();
      if (context && control === repeat) schedule();
      if (context && control === track) choose();
    };
  function burst(delay, duration, cutoff, gain, q = 1) {
    if (!enabled || effects.value === "0" || context.state !== "running")
      return;
    const source = effectSource();
    const filter = context.createBiquadFilter();
    const volume = context.createGain();
    const start = context.currentTime + delay;
    source.buffer = noise;
    filter.type = "lowpass";
    filter.Q.value = q;
    filter.frequency.setValueAtTime(cutoff, start);
    filter.frequency.exponentialRampToValueAtTime(
      cutoff * 0.28,
      start + duration,
    );
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.linearRampToValueAtTime(
      (gain * Number(effects.value)) / 100,
      start + 0.006,
    );
    volume.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(volume).connect(context.destination);
    source.start(start, Math.random() * 0.4, duration);
  }
  // Short inharmonic impacts. Reuse two mono buffers for the whole session.
  const impacts = new Map();
  function impact(ceramic, delay, level) {
    if (!enabled || effects.value === "0" || context.state !== "running") return;
    if (!impacts.has(ceramic)) {
      const rate = context.sampleRate;
      const buffer = context.createBuffer(1, Math.ceil(rate * 0.14), rate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const t = i / rate;
        const phase = 2 * Math.PI * t * (ceramic ? 1430 : 310);
        const body = Math.sin(phase) + 0.36 * Math.sin(phase * 2.73);
        const edge = 0.22 * Math.sin(phase * 4.17) * Math.exp(-260 * t);
        const envelope = Math.min(1, t * 1000) * Math.exp(-(ceramic ? 48 : 80) * t);
        samples[i] = (body + edge) * envelope;
      }
      impacts.set(ceramic, buffer);
    }
    const source = effectSource();
    const gain = context.createGain();
    source.buffer = impacts.get(ceramic);
    gain.gain.value = level * Number(effects.value) / 100;
    source.connect(gain).connect(context.destination);
    source.start(context.currentTime + delay);
  }
  function play(stage, points) {
    if (points === 20) impact(false, 0.085, 0.16);
    if (points >= 70) impact(true, 0.085, 0.09);
    if (points === 100) impact(true, 0.185, 0.075);
    if (stage === 0) {
      burst(0, 0.2, 480, 0.43, 3);
      burst(0.022, 0.13, 2300, 0.09);
    } else if (stage === 1) {
      for (let i = 0; i < 3; i++) burst(0.063 * i, 0.11, 2700 - i * 300, 0.075);
    } else if (stage === 2) {
      burst(0, 0.13, 910, 0.23, 3);
      burst(0.026, 0.11, 540, 0.16, 2);
    } else {
      burst(0, 0.22, 320, 0.44, 5);
      burst(0.04, 0.25, 1360, 0.08, 4);
    }
  }
  async function toggle() {
    try {
      if (!context) {
        context = new AudioContext();
        context.onstatechange = syncPlayback;
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++)
          samples[i] = Math.random() * 2 - 1;
        output = context.createGain();
        output.connect(context.destination);
        air = context.createGain();
        const filter = context.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.value = 170;
        air.connect(filter).connect(context.destination);
        volumes();
        choose();
      }
      if (enabled) {
        stopEffects();
        await context.suspend();
      } else await context.resume();
      enabled = context.state === "running";
      button.dataset.on = String(enabled);
      button.textContent = enabled ? tr("♫ 播放中") : tr("♫ 靜音");
      id("mute").textContent = enabled ? tr("全部靜音") : tr("開啟聲音");
      if (enabled) play(0);
    } catch {
      id("audioNote").textContent = tr("無法播放，請檢查瀏覽器聲音權限");
    }
  }
  id("mute").onclick = toggle;
  button.onclick = () => {
    id("mixer").showModal();
    if (!context) toggle();
  };
  document.addEventListener("visibilitychange", () => {
    if (!enabled) return;
    if (document.hidden) {
      stopEffects();
      context.suspend();
    } else context.resume();
  });
  return play;
}
