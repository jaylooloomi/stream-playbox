import { tr } from "./lang.js";
import { stream } from "./seasons.js";
const halfZone = 0.13;

function timingTip(seconds) {
  const gap = Math.abs(seconds);
  const amount = gap < 0.1 ? tr("不到 0.1") : gap.toFixed(1);
  return seconds < 0
    ? tr`太早了 · 再等 ${amount} 秒`
    : tr`慢了一點 · 提早 ${amount} 秒`;
}
// Three optional timing windows per tour. The simulation clock stops in menus.
export function starRound(seed = 0, invited = false) {
  const random = stream(seed, 17);
  const centers = [0.56, 0.43 + 0.08 * random(), 0.57 + 0.09 * random()];
  const pending = [];
  const timings = [null, null, null];
  let start = -Infinity,
    reveal = -Infinity,
    result = "",
    played = false,
    stars = 0,
    attempts = 0;
  function peek(time) {
    const duration = attempts === 1 ? 4.4 : 3.6;
    const center = centers[attempts - 1] ?? 0.5;
    const progress = (time - start) / duration;
    const active = progress >= 0 && progress < 1;
    // Measure from the nearest scoring edge, not the midpoint of the gold bar.
    const offset = progress - center;
    const outside = Math.abs(offset) - halfZone;
    const ready = active && outside <= 1e-12;
    const shown = time - reveal < 1.45;
    // An unanswered cue is feedback only. Never record a spectator score.
    const missed =
      (invited || played) && progress >= 1 && time - start - duration < 1.45;
    return {
      active,
      progress,
      center,
      stars,
      attempts,
      listening: invited || played,
      visible: active || shown || missed,
      result: missed
        ? pending.length
          ? tr("錯過了 · 下一顆即將出現")
          : attempts < 3
            ? tr`錯過了 · 第 ${2 * (attempts + 1)} 壇再接`
            : tr("錯過了 · 星星已飛過金框")
        : shown
          ? result
          : "",
      ready,
      timingError: !active
        ? null
        : ready
          ? 0
          : Math.sign(offset) * outside * duration,
    };
  }
  function catchStar(time) {
    const state = peek(time);
    if (!state.active) return null;
    played = true;
    const caught = state.ready;
    timings[attempts - 1] = state.timingError;
    if (caught) stars++;
    result = caught
      ? stars === 3
        ? tr("三星全接 ✦ 完美巡禮")
        : tr`接住了 ✦ ${stars} / 3`
      : timingTip(state.timingError);
    start = -Infinity;
    reveal = time;
    return caught;
  }
  function advance(time) {
    if (!pending.length || peek(time).visible) return;
    attempts = pending.shift();
    start = time;
    reveal = -Infinity;
  }
  return {
    peek,
    advance,
    catchStar,
    caught: (index) => timings[index] === 0,
    completed(time) {
      if (!played || attempts !== 3 || peek(time).active) return null;
      return { seed, stars, timings: timings.slice() };
    },
    begin(count, time) {
      if (count % 2 || count <= (pending.at(-1) ?? attempts) * 2 || count > 6)
        return;
      pending.push(count / 2);
      advance(time);
    },
  };
}
export function starRecap(error) {
  if (error === null) return tr("未出手");
  if (error === 0) return tr("✦ 接住");
  const gap = Math.abs(error);
  const amount = gap < 0.1 ? "<0.1" : gap.toFixed(1);
  return error < 0 ? tr`早 ${amount} 秒` : tr`晚 ${amount} 秒`;
}

export function starGame(button, hero, part, gem, sound) {
  let invitedTour = false,
    pausedAt = null,
    hiddenTime = 0,
    priorTips = [],
    round = starRound(),
    signalled = 0,
    now = 0;
  const satellites = [0, 1, 2].map(() => {
    const m = part(hero, gem, 0xffdf69, 0, 0, 0, 0.085, 0.16);
    m.material.emissive.set(0xffbc34);
    m.visible = false;
    return m;
  });
  const touch = matchMedia("(pointer: coarse)");
  const caption = button.querySelector("span");
  button.style.setProperty("--zone-width", 200 * halfZone + "%");
  // Freeze only the invited challenge clock. The valley and clean broadcast
  // keep moving, and shrine arrivals queue on the frozen timeline.
  function cueTime(time) {
    if (!invitedTour) return time;
    if (document.body.classList.contains("clean")) {
      pausedAt ??= now;
      return pausedAt;
    }
    if (pausedAt !== null) {
      hiddenTime = time - pausedAt;
      pausedAt = null;
    }
    return time - hiddenTime;
  }
  function catchStar() {
    const success = round.catchStar(now);
    if (success !== null) {
      button.dataset.outcome = success ? "caught" : "miss";
      sound.effect(success ? "solved" : "miss");
      paint();
    }
  }
  // Judge the frame the player pressed on. A delayed release must not
  // consume a second star, even if the next cue has already started.
  button.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0 || button.disabled) return;
    catchStar();
  };
  button.onclick = (event) => {
    // Enter, assistive activation and HTMLElement.click() have no tap count.
    if (event.detail === 0) catchStar();
  };
  window.addEventListener("keydown", (e) => {
    if (
      e.code !== "Space" ||
      e.repeat ||
      document.querySelector("dialog[open]") ||
      document.body.classList.contains("clean") ||
      !round.peek(now).active
    )
      return;
    e.preventDefault();
    catchStar();
  });
  function paint() {
    const state = round.peek(now);
    if (button.hidden !== !state.visible) button.hidden = !state.visible;
    if (!state.visible) return;
    if (button.disabled !== !state.active) button.disabled = !state.active;
    button.classList.toggle("ready", state.ready);
    if (state.ready && state.attempts !== signalled) {
      signalled = state.attempts;
      if (state.listening && !document.body.classList.contains("clean"))
        sound.effect("starReady");
    }
    if (state.active) {
      if (button.hasAttribute("data-outcome")) delete button.dataset.outcome;
      button.style.setProperty("--progress", 100 * state.progress + "%");
      button.style.setProperty("--zone", 100 * (state.center - halfZone) + "%");
    }
    const reminder =
      state.active && state.progress < 0.21 && priorTips[state.attempts - 1];
    const text =
      state.result ||
      reminder ||
      (state.ready
        ? tr("現在接！")
        : state.timingError > 0
          ? tr("已出框 · 下次早點按")
          : touch.matches
            ? tr("星入金框時點這裡")
            : tr("星入金框 · 空白鍵或點我")) +
        "　" +
        state.stars +
        "/3";
    if (caption.textContent !== text) caption.textContent = text;
  }
  return {
    reset(seed, invited, priorTimings) {
      invitedTour = invited;
      pausedAt = null;
      hiddenTime = 0;
      priorTips =
        invited && priorTimings
          ? priorTimings.map((error) =>
              error ? tr`上次${starRecap(error)} · 看金框` : "",
            )
          : [];
      round = starRound(seed, invited);
      signalled = 0;
      now = 0;
      paint();
      satellites.forEach((m) => (m.visible = false));
    },
    begin(count, time) {
      if (invitedTour || !document.body.classList.contains("clean"))
        round.begin(count, cueTime(time));
    },
    update(time) {
      now = cueTime(time);
      round.advance(now);
      paint();
      const { stars } = round.peek(now);
      satellites.forEach((m, i) => {
        m.visible = i < stars;
        if (!m.visible) return;
        const a = (2 * Math.PI * i) / stars + time * 2;
        m.position.set(
          Math.sin(a) * 1.02,
          2.26 + 0.19 * Math.sin(a * 2),
          Math.cos(a) * 1.02,
        );
        m.rotation.y = a;
      });
    },
    get completed() {
      return round.completed(now);
    },
    caught: (index) => round.caught(index),
    get progress() {
      return round.peek(now);
    },
    get showing() {
      return (
        !document.body.classList.contains("clean") && round.peek(now).visible
      );
    },
  };
}
