import { tr } from "./lang.js";
// Sound effects only. Noise buffers are shared; one-shot sources stop themselves.
export function valleyAudio(button) {
  const key = "wild-magic.volume.v1";
  const levels = [0, 0.32, 0.72];
  let level = 0,
    engine,
    paused = false;
  try {
    const n = Number(localStorage.getItem(key));
    if ([1, 2].includes(n)) level = n;
  } catch {}
  function sync() {
    button.textContent =
      level && !engine
        ? tr("啟用音效")
        : tr(["音效 關", "音效 小", "音效 開"][level]);
    button.title = tr("切換音效音量");
    engine?.volume(paused || document.hidden ? 0 : levels[level]);
  }
  function unlock() {
    if (!level || document.hidden || paused) return;
    try {
      if (!engine) {
        engine = createSoundscape(new AudioContext());
        sync();
      }
      engine.resume();
    } catch {
      level = 0;
      sync();
      button.textContent = tr("音效不可用");
      button.disabled = true;
    }
  }
  button.onclick = () => {
    if (!level || engine) level = (level + 1) % levels.length;
    try {
      localStorage.setItem(key, String(level));
    } catch {}
    unlock();
    sync();
    if (level) engine?.effect("toggle");
  };
  function gesture(e) {
    if (e.target !== button) unlock();
  }
  window.addEventListener("pointerdown", gesture, { capture: true });
  window.addEventListener("keydown", gesture, { capture: true });
  document.addEventListener("visibilitychange", sync);
  sync();
  return {
    pause(value) {
      paused = value;
      sync();
    },
    effect(...args) {
      if (level && !paused && !document.hidden) engine?.effect(...args);
    },
    update(...args) {
      if (level && !paused && !document.hidden) engine?.update(...args);
    },
  };
}

export function createSoundscape(ctx) {
  const master = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor();
  master.gain.value = 0;
  limiter.threshold.value = -12;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.004;
  master.connect(limiter).connect(ctx.destination);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function noise(freq, q) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    source.connect(filter);
    return { source, filter };
  }
  const airflow = ctx.createStereoPanner();
  airflow.connect(master);
  function bed(freq, q, output = master) {
    const { source, filter } = noise(freq, q),
      gain = ctx.createGain();
    gain.gain.value = 0;
    filter.connect(gain).connect(output);
    source.start(0, Math.random() * 3);
    return gain.gain;
  }
  const wind = bed(410, 0.8, airflow),
    leaves = bed(3150, 0.65, airflow),
    slide = bed(1500, 2),
    shower = bed(1800, 0.55);
  let lastHit = -1,
    nextBird = 0,
    nextFox = 0,
    lastMix = -1,
    lastCue = "",
    enabled = false;
  let idleTimer;
  const voices = new Set();
  function burst(from, to, duration, amp, pan = 0, delay = 0, q = 0) {
    if (!enabled || voices.size >= 32) return;
    const at = ctx.currentTime + delay,
      end = at + duration;
    let source, out, hz;
    if (q) {
      const n = noise(from, q);
      source = n.source;
      out = n.filter;
      hz = out.frequency;
    } else {
      source = ctx.createOscillator();
      out = source;
      hz = source.frequency;
    }
    hz.setValueAtTime(from, at);
    hz.exponentialRampToValueAtTime(to, end);
    const env = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    stereo.pan.value = Math.max(-1, Math.min(1, pan));
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(
      amp,
      at + Math.min(0.035, duration * 0.15),
    );
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    out.connect(env).connect(stereo).connect(master);
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      out.disconnect();
      env.disconnect();
      stereo.disconnect();
    };
    if (q) source.start(at, Math.random() * 3);
    else source.start(at);
    source.stop(end + 0.01);
  }
  function foxCall(pan, level) {
    burst(1070, 570, 0.27, 0.105 * level, pan);
    burst(1650, 840, 0.23, 0.13 * level, pan, 0, 2.3);
  }
  function effect(event, id = 0, pan = 0) {
    if (!enabled) return;
    const now = ctx.currentTime;
    if (event === "spell") {
      if (now - lastHit < 0.07) return;
      lastHit = now;
      const f = [220, 1100, 1750, 2400, 510, 830][id];
      burst(f * 0.55, f * 1.7, 0.58, 0.34, 0, 0, 1.4);
      burst(f, f * (id % 2 ? 0.48 : 2.3), 0.39, 0.085, 0, 0.09);
      if (id === 1)
        for (let i = 0; i < 5; i++)
          burst(
            490 + Math.random() * 420,
            1670,
            0.08,
            0.06,
            Math.random() - 0.5,
            0.17 + i * 0.044,
          );
    } else if (event === "miss" || event === "early") {
      burst(180, 71, 0.2, 0.16);
      burst(610, 150, 0.18, 0.28, 0, 0, 1);
    } else if (event === "starReady") {
      // A single short upward chirp leaves room for the catch response.
      burst(1280, 1930, 0.115, 0.09);
    } else if (event === "solved") {
      burst(830, 3900, 1.2, 0.38, 0, 0, 1.7);
      for (const f of [730, 1540, 2493]) burst(f, f * 0.997, 1.25, 0.061);
    } else if (event === "firework") {
      burst(900, 160, 0.5, 0.16, pan, 0, 0.8);
      burst(2600 + id * 130, 1500, 0.7, 0.04, pan, 0.08);
    } else if (event === "habitat") {
      // A rising pentatonic answer to the two spell sounds.
      for (const [i, f] of [392, 494, 587, 784, 988].entries()) {
        burst(
          f,
          f * 1.002,
          1.1 - i * 0.08,
          0.085,
          i * 0.2 - 0.4,
          0.12 + i * 0.085,
        );
        burst(f * 2, f * 2.003, 0.5, 0.022, 0.4 - i * 0.2, 0.12 + i * 0.085);
      }
      burst(520, 5200, 1.1, 0.2, 0, 0.05, 1.2);
    } else if (event === "fox") {
      foxCall(pan, 1);
    } else if (event === "bond") {
      burst(490, 940, 0.23, 0.09);
      burst(910, 460, 0.25, 0.08, 0, 0.17);
    } else if (event === "toggle") burst(560, 920, 0.14, 0.1);
  }
  return {
    resume() {
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    },
    volume(v) {
      enabled = v > 0;
      master.gain.setTargetAtTime(v, ctx.currentTime, 0.012);
      clearTimeout(idleTimer);
      if (enabled) {
        if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      } else {
        idleTimer = setTimeout(() => {
          if (!enabled && ctx.state === "running")
            void ctx.suspend().catch(() => {});
        }, 180);
        for (const source of voices) source.stop(ctx.currentTime + 0.05);
        // A paused hunt resumes at the same simulation time.
        if (lastCue !== "fox") lastCue = "";
      }
    },
    effect,
    update({
      rain = 0,
      gust = 1,
      windSide = 0,
      night,
      inside,
      speed,
      surface,
      height,
      cue,
      foxTime = 0,
      trackFox = false,
      pan,
      foot,
    }) {
      const now = ctx.currentTime;
      if (!enabled || ctx.state !== "running") return;
      if (now - lastMix > 0.08) {
        // Compensate for equal-power mono panning at centre. Keep gusts
        // subtle enough that directional fox calls remain distinct.
        const air = Math.SQRT2 * (inside ? 0.13 : 1) * (0.28 + 0.72 * gust);
        airflow.pan.setTargetAtTime(inside ? 0 : windSide * 0.24, now, 0.18);
        shower.setTargetAtTime(0.14 * rain * (inside ? 0.23 : 1), now, 0.35);
        wind.setTargetAtTime(0.17 * air, now, 0.24);
        leaves.setTargetAtTime(0.036 * air * (1 - night * 0.65), now, 0.3);
        slide.setTargetAtTime(
          surface === 1 || height > 0.1 ? Math.min(0.13, speed * 0.017) : 0,
          now,
          0.07,
        );
        lastMix = now;
      }
      if (foot && height < 0.1 && surface !== 1) {
        const drift = 0.88 + 0.24 * Math.random();
        burst(
          (inside ? 198 : 119) * drift,
          61,
          0.14,
          inside ? 0.145 : 0.081,
          foot * 0.09,
        );
        burst(
          (inside ? 1100 : 3200) * drift,
          490,
          0.14,
          inside ? 0.135 : 0.21,
          foot * 0.09,
          0,
          0.8,
        );
      }
      if (!inside && now >= nextBird) {
        const side = Math.random() * 1.6 - 0.8;
        if (night > 0.55) {
          for (let i = 0; i < 4; i++)
            burst(3650, 3880, 0.065, 0.018, side, i * 0.12);
        } else {
          const f = 1900 + Math.random() * 740;
          burst(f, f * 1.51, 0.16, 0.039, side);
          burst(f * 1.35, f * 0.86, 0.21, 0.033, side, 0.18);
        }
        nextBird = now + 4 + Math.random() * 7;
      }
      // Use game time so opening a menu never spends a tracking interval.
      if (
        cue === "fox" &&
        (lastCue !== cue || (trackFox && foxTime >= nextFox))
      ) {
        foxCall(pan, lastCue === cue ? 0.62 : 1);
        nextFox = foxTime + 3.5;
      }
      if (lastCue !== cue) {
        if (cue === "clock") burst(1680, 1580, 0.24, 0.072);
        if (cue.startsWith("echo")) effect("spell", Number(cue.at(-1)));
        lastCue = cue;
      }
    },
  };
}
