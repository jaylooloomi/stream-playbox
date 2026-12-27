import { t as translate } from "./locale.js";
import { cue, tracks } from "./score.js";
export function bindMusic(recovery) {
  const $ = (id) => document.getElementById(id);
  const button = $("music"),
    picker = $("track"),
    status = $("now");
  tracks.forEach((name, i) => picker.add(new Option(name, String(i))));
  let ctx,
    main,
    river,
    bank,
    active,
    lastRiver = -1,
    riverStarted = false,
    preparingFestival = false,
    requested = -1,
    enabled = false,
    automatic = 0,
    serial = 0;
  const cached = new Map();
  // Only the four recurring tour layers stay decoded across night changes.
  const positions = new Map();
  function load(i) {
    if (!cached.has(i)) {
      const url = import.meta.env.BASE_URL + "glyph-music/" + (i + 1) + ".mp3";
      cached.set(
        i,
        fetch(url)
          .then((r) => {
            if (!r.ok) throw new Error("audio");
            return r.arrayBuffer();
          })
          .then((data) => ctx.decodeAudioData(data))
          .catch((err) => {
            cached.delete(i);
            throw err;
          }),
      );
    }
    return cached.get(i);
  }
  function start(buffer, output, volume, offset = 0) {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = volume;
    source.connect(gain).connect(output);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start(0, offset);
    return { source, gain };
  }
  function volumes() {
    if (!ctx) return;
    main.gain.setTargetAtTime(
      Number($("musicLevel").value) / 100,
      ctx.currentTime,
      0.05,
    );
    lastRiver = -1;
  }
  async function select() {
    const i = picker.value === "auto" ? automatic : Number(picker.value);
    if (!enabled || requested === i) return;
    requested = i;
    const id = ++serial;
    status.textContent = translate("載入中…", "Loading…", "読み込み中…", "불러오는 중…");
    try {
      const data = await load(i);
      if (id !== serial) return;
      const t = ctx.currentTime;
      const resume = picker.value === "auto" && i !== 3;
      const offset = resume ? (positions.get(i) ?? 0) % data.duration : 0;
      const next = start(data, main, 0, offset);
      next.gain.gain.setValueAtTime(0, t);
      next.gain.gain.linearRampToValueAtTime(1, t + 1.1);
      if (active) {
        positions.set(active.index, active.offset + t - active.started);
        const g = active.gain.gain;
        if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
        else {
          const level = g.value;
          g.cancelScheduledValues(t);
          g.setValueAtTime(level, t);
        }
        g.linearRampToValueAtTime(0, t + 1.1);
        active.source.stop(t + 1.15);
      }
      active = { ...next, index: i, started: t, offset };
      bank.gain.setTargetAtTime(i === 5 ? 0 : 1, t, 0.25);
      status.textContent = tracks[i];
      // Avoid fetching and decoding the same two cues every 20 seconds.
      // The editor and escort still release their buffers when leaving.
      for (const key of cached.keys())
        if ((key === 1 || key === 2) && key !== i)
          cached.delete(key);
    } catch {
      if (id === serial) {
        requested = -1;
        status.textContent = translate("載入失敗，請重新選曲", "Load failed. Pick again.", "読込失敗。選び直してください", "불러오기 실패. 다시 선택하세요");
      }
    }
  }
  function label() {
    button.setAttribute("aria-pressed", String(enabled));
    button.textContent = enabled ? translate("♫ 配樂開", "♫ On", "♫ オン", "♫ 켬")
      : translate("♫ 配樂關", "♫ Off", "♫ オフ", "♫ 끔");
  }
  async function sync() {
    if (!ctx) return;
    if (enabled && !document.hidden && !recovery.open) await ctx.resume();
    else await ctx.suspend();
  }
  async function toggle() {
    try {
      if (!ctx) {
        ctx = new AudioContext();
        main = ctx.createGain();
        const output = ctx.createGain();
        output.gain.value = 0.7;
        output.connect(ctx.destination);
        main.connect(output);
        river = ctx.createGain();
        river.gain.value = 0;
        river.connect(output);
        bank = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.value = 110;
        bank.connect(filter).connect(river);
        main.gain.value = Number($("musicLevel").value) / 100;
      }
      enabled = !enabled;
      label();
      await sync();
      if (enabled) {
        if (!riverStarted) {
          riverStarted = true;
          load(5)
            .then((data) => start(data, bank, 1))
            .catch(() => {
              riverStarted = false;
              $("waterLevel").title = translate("環境音載入失敗", "Ambience unavailable", "環境音の読込失敗", "환경음 로드 실패");
            });
        }
        select();
      }
    } catch {
      enabled = false;
      label();
      status.textContent = translate("無法播放", "Playback failed", "再生できません", "재생 실패");
    }
  }
  button.onclick = toggle;
  $("mixOpen").onclick = () => {
    $("mix").hidden = !$("mix").hidden;
  };
  $("mixClose").onclick = () => {
    $("mix").hidden = true;
  };
  $("musicLevel").oninput = volumes;
  $("waterLevel").oninput = volumes;
  picker.onchange = () => {
    if (!enabled) toggle();
    else select();
  };
  document.addEventListener("visibilitychange", () => sync().catch(() => {}));
  recovery.addEventListener("renderstatechange", () => sync().catch(() => {}));
  return (state, z) => {
    // Warm the short finale once per approach. A failed fetch is retried
    // by select() when the last lamp lights, never on every animation frame.
    const prepare = enabled && picker.value === "auto" &&
      state.nearFinale && !state.editing && !state.festival;
    if (prepare !== preparingFestival) {
      preparingFestival = prepare;
      if (prepare) load(3).catch(() => {});
    }
    const i = cue(state);
    if (i !== automatic) {
      automatic = i;
      select();
    }
    if (enabled) {
      const proximity = 0.18 + 0.8 * Math.exp(-Math.abs(z) * 0.39);
      const level = (proximity * Number($("waterLevel").value)) / 100;
      if (Math.abs(level - lastRiver) > 0.001 || (!level && lastRiver)) {
        river.gain.setTargetAtTime(level, ctx.currentTime, 0.28);
        lastRiver = level;
      }
    }
  };
}
