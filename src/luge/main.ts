import { suspension, compress } from "./suspension";
import { scatter, fly } from "./world";
import { crossing } from "./race";
import { draft, wake, draftLabel } from "./draft";
import { weatherTime } from "./coast";
import { Soundtrack, playlist } from "./music";
import { Prediction, pickSeconds } from "./prediction";
import { RaceTiming } from "./timing";
import { RoadSound } from "./sound";
import {
  routes,
  gap,
  splitAt,
  type Fork,
  advance,
  finishers,
  seeded,
  tick,
  FinishTape,
} from "./race";
import {
  scene,
  camera,
  renderer,
  cart,
  colors,
  center,
  point,
  pose,
  build,
  lightAt,
  adaptResolution,
  performanceMode,
} from "./world";
let forks: Fork[] = [];
const hud = document.querySelector("main")!;
let hudWidth = hud.offsetWidth,
  hudX = hud.offsetLeft,
  hudY = hud.offsetTop;
new ResizeObserver(() => {
  hudWidth = hud.offsetWidth;
  hudX = hud.offsetLeft;
  hudY = hud.offsetTop;
}).observe(hud);
const ui = (id: string) => document.getElementById(id)!;
const prediction = new Prediction();
const pickPanel = ui("pick");
const countdown = pickPanel.querySelector("time")!;
const picks = colors.map((color, i) => {
  const button = document.createElement("button");
  button.style.setProperty("--c", color);
  button.onclick = () => {
    if (!prediction.open(time)) return;
    prediction.choose(i, time);
    if (!manual) focusId = i;
    notice("★ 支持 " + nameOf(i));
  };
  pickPanel.querySelector("nav")!.append(button);
  return button;
});
const settings = document.querySelector("details")!;
const measure = new URLSearchParams(location.search).get("bench") === "1";
let timing: RaceTiming | undefined;
const names = [...settings.querySelectorAll("input")];
settings.ontoggle = () => {
  timing?.interrupt();
  keys.clear();
  last = performance.now();
  if (settings.open) {
    settings.scrollTop = 0;
    panel(false);
  }
};
const cars = colors.map((color, i) => {
  const button = document.createElement("button");
  button.style.setProperty("--c", color);
  const rider = document.createElement("span"),
    difference = document.createElement("small");
  button.append(rider, difference);
  ui("rank").append(button);
  button.onclick = () => {
    focusId = i;
    manual = false;
  };
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.style.setProperty("--c", color);
  ui("labels").append(tag);
  return {
    tag,
    finishTime: 0,
    steering: 0,
    motion: suspension(),
    model: cart(color, i + 1),
    i,
    button,
    rider,
    difference,
    x: 0,
    s: 0,
    v: 0,
    target: 0,
    next: 0,
    place: 0,
  };
});
const team = ["紅", "藍", "黃"];
function nameOf(i: number) {
  const name = names[i].value.trim();
  return !name || name === names[i].defaultValue
    ? names[i].defaultValue
    : team[i] + "·" + name;
}
let focusId = 0,
  manual = false,
  paused = false,
  cam = 0,
  rate = 1,
  round = 0,
  time = 0,
  wait = 0,
  done = 0,
  pads: number[] = [],
  cones: number[] = [],
  flash = 0;
const result = document.querySelector("article")!,
  keys = new Set<string>();

let wakes = colors.map(wake),
  draftEnabled = true;
let seed = 0,
  random = seeded(0),
  tape = new FinishTape(),
  replay = -1,
  bank = 0;
let lastFinish: { round: number; link: string } | undefined;
// Optional, in-memory tally for a single moderated offline playtest.
let trial: ReturnType<typeof trialCounters> | undefined;
function trialCounters() {
  return {
    finishes: 0,
    rematches: 0,
    next: 0,
    auto: 0,
    replay: 0,
    manual: 0,
    reset: 0,
  };
}
let flank = 0,
  lastFlank = 0,
  previousView = -1;
const shot = { offset: 0, lift: 0, lead: 0, dolly: 0 };
function start(
  course?: number,
  classic = false,
  rematch = false,
  allowDraft = true,
) {
  flank = 0;
  previousView = -1;
  Object.assign(shot, { offset: 0, lift: 0, lead: 0, dolly: 0 });
  draftEnabled = allowDraft;
  if (measure) timing = new RaceTiming();
  wakes = colors.map(wake);
  if (round && !rematch && rotate.checked && sound?.state === "running") {
    track.selectedIndex = (track.selectedIndex + 1) % playlist.length;
    void music?.switchTo(track.selectedIndex);
  }
  prediction.reset(rematch);
  round++;
  seed =
    course ?? Math.floor(Math.random() * 100000000) * 3 + ((round - 1) % 3);
  forks = classic ? [] : routes(seed);
  random = seeded(seed ^ 0x58a215);
  tape = new FinishTape();
  replay = -1;
  bank = 0;
  ui("share").textContent =
    location.protocol === "file:" ? "複製賽道碼" : "複製賽道連結";
  const previous = ui("previous");
  const finished = lastFinish;
  if (finished) {
    previous.hidden = false;
    previous.textContent = "複製 R" + finished.round + " 賽道";
    previous.onclick = () => copyCourse(previous, finished.link);
  }
  ({ pads, cones } = build(seed % 3, seeded(seed), forks));
  time = done = wait = flash = 0;
  result.hidden = true;
  ui("event").textContent = "";
  ui("round").textContent =
    "R" + round + " · " + ["晴海", "夕照", "雪林"][seed % 3];
  cars.forEach((c, i) =>
    Object.assign(c, {
      x: (i - 1) * 2.8,
      motion: suspension(),
      target: (i - 1) * 2.8,
      s: 0,
      finishTime: 0,
      steering: 0,
      v: 12 + random(),
      next: 1,
      place: 0,
    }),
  );
}
ui("reset").onclick = () => {
  settings.open = false;
  if (trial) trial.reset++;
  start();
};
function courseLink() {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  if (forks.length) url.searchParams.set("v", draftEnabled ? "3" : "2");
  url.searchParams.set("course", String(seed));
  return url.protocol === "file:" ? url.search : url.href;
}
async function copyCourse(button: HTMLElement, link: string) {
  const requestedRound = round;
  try {
    await navigator.clipboard.writeText(link);
    if (round === requestedRound && button.isConnected)
      button.textContent = "已複製賽道";
  } catch {
    window.prompt("複製賽道（不含車手名稱與操控紀錄）", link);
  }
}
ui("share").onclick = () => copyCourse(ui("share"), courseLink());
const qualityLabel = performanceMode ? "標準畫質" : "流暢模式";
ui("quality").textContent = "切換" + qualityLabel;
ui("quality").onclick = () => {
  // MSAA is fixed when WebGL creates the drawing buffer.
  const url = new URL(courseLink(), location.href);
  if (!performanceMode) url.searchParams.set("quality", "fast");
  if (measure) url.searchParams.set("bench", "1");
  if (hud.hidden) url.searchParams.set("clean", "1");
  if (
    window.confirm(
      `切換至${qualityLabel}將重新載入目前賽道，重設車手名稱、音量、連勝和試玩記錄。繼續嗎？`,
    )
  )
    location.replace(url.href);
};
if (location.protocol === "file:") {
  const load = document.createElement("button");
  load.textContent = "輸入賽道碼";
  load.onclick = () => {
    const code = window.prompt("貼上賽道碼，例如 ?v=3&course=13042")?.trim();
    if (!code) return;
    if (/^\?(?:v=[23]&)?course=\d{1,9}$/.test(code))
      location.search = code + (performanceMode ? "&quality=fast" : "");
    else window.alert("請貼上完整的賽道碼");
  };
  const review = document.createElement("button");
  review.id = "trial";
  review.textContent = "開始試玩記錄";
  review.onclick = () => {
    if (!trial) {
      if (
        !window.confirm(
          "從本賽道重新出發，僅在本頁計數完賽、重播、接手和開局方式。沒有姓名，不上傳。重新整理會清除。開始記錄？",
        )
      )
        return;
      trial = trialCounters();
      review.textContent = "查看試玩記錄";
      manual = false;
      if (paused) ui("pause").click();
      start(seed, !forks.length, false, draftEnabled);
      settings.open = false;
      return;
    }
    const t = trial;
    const report = [
      `完賽 ${t.finishes} 局`,
      `主動重玩 ${t.rematches + t.next} 次（再戰 ${t.rematches}、下一局 ${t.next}）`,
      `自動出發 ${t.auto} 次、換賽道 ${t.reset} 次`,
      `重播 ${t.replay} 次、接手駕駛 ${t.manual} 次`,
    ].join("\n");
    if (window.confirm(report + "\n\n確定會結束並清除記錄，取消可繼續記錄。")) {
      trial = undefined;
      review.textContent = "開始試玩記錄";
    }
  };
  ui("share").after(load, review);
}
ui("pause").onclick = () => {
  timing?.interrupt();
  paused = !paused;
  keys.clear();
  last = performance.now();
  ui("pause").textContent = paused ? "繼續" : "暫停";
};
ui("manual").onclick = () => {
  manual = !manual;
  if (trial && manual && !wait) trial.manual++;
};
ui("cam").onclick = () => {
  cam = cam === 0 && previousView === 1 ? 2 : (cam + 1) % 3;
};
ui("rate").onclick = () => {
  rate = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1;
  ui("rate").textContent = rate + "×";
};
onkeydown = (e) => {
  if (hud.inert) return;
  if (settings.open) {
    if (e.key === "Escape" && !e.isComposing) {
      settings.open = false;
      settings.querySelector("summary")!.focus();
    }
    return;
  }
  if (
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLSelectElement
  )
    return;
  keys.add(e.key);
  if (
    e.key === " " &&
    !e.repeat &&
    !(e.target instanceof HTMLButtonElement) &&
    !(e.target instanceof HTMLElement && e.target.closest("summary"))
  ) {
    e.preventDefault();
    ui("pause").click();
  }
  if (e.key === "h" && !e.repeat) hud.hidden = !hud.hidden;
};
onkeyup = (e) => keys.delete(e.key);
onblur = () => keys.clear();
const driveButtons = document.querySelectorAll<HTMLButtonElement>("[data-key]");
driveButtons.forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.key!);
  };
  b.onlostpointercapture =
    b.onpointercancel =
    b.onpointerup =
      () => keys.delete(b.dataset.key!);
});
let sound: AudioContext | undefined, roadSound: RoadSound | undefined;
let music: Soundtrack | undefined;
const track = ui("track") as HTMLSelectElement,
  rotate = ui("rotate") as HTMLInputElement;
for (const [id, title, genre] of playlist)
  track.add(new Option(title + " · " + genre, id));
const volume = (id: string) => (ui(id) as HTMLInputElement).valueAsNumber / 100;
function levels() {
  music?.level(volume("bgm"), volume("ocean"));
  if (roadSound) roadSound.volume = volume("road");
}
for (const id of ["bgm", "ocean", "road"]) ui(id).oninput = levels;
function panel(show: boolean) {
  ui("mix").hidden = !show;
  ui("mixTrigger").setAttribute("aria-expanded", String(show));
}
ui("mixTrigger").onclick = () => panel(ui("mix").hidden);
ui("mixClose").onclick = () => panel(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") panel(false);
});
track.onchange = () => {
  rotate.checked = false;
  ui("mixError").textContent = "";
  if (!sound) ui("sound").click();
  else {
    void music?.switchTo(track.selectedIndex);
    if (sound.state !== "running") ui("sound").click();
  }
};
document.addEventListener("visibilitychange", () => {
  timing?.interrupt();
  last = performance.now();
  keys.clear();
  if (document.hidden) {
    music?.state(false, false);
    roadSound?.silence();
  }
});
ui("sound").onclick = async () => {
  const button = ui("sound") as HTMLButtonElement;
  button.disabled = true;
  try {
    if (!sound) {
      sound = new AudioContext();
      roadSound = new RoadSound(sound);
      music = new Soundtrack(
        sound,
        (msg) => (ui("mixError").textContent = msg),
      );
      levels();
      void music.switchTo(track.selectedIndex);
      await sound.resume();
    } else if (sound.state === "running") await sound.suspend();
    else await sound.resume();
    button.textContent = sound.state === "running" ? "關聲音" : "開聲音";
  } catch {
    button.textContent = "重試音效";
  } finally {
    button.disabled = false;
  }
};
function showEvent(text: string) {
  const el = ui("event");
  if (el.textContent !== text) el.textContent = text;
}
function notice(text: string) {
  ui("event").textContent = text;
  flash = time + 1;
}
function step(dt: number) {
  time += dt;
  if (time > flash && time - dt <= flash) ui("event").textContent = "";
  const oldLeader = order()[0];
  const lead = Math.max(...cars.map((c) => c.s));
  if (draftEnabled) {
    draft(cars, wakes, forks);
    if (wakes[focusId].cooldown === 5 && sound?.state === "running")
      roadSound?.effect(5);
  }
  const previous = cars.map((c) => ({ s: c.s, x: c.x }));
  const effect = advance(
    cars,
    time,
    lead,
    random,
    center,
    pads,
    cones,
    {
      driver: manual ? focusId : -1,
      steer: +keys.has("ArrowRight") - +keys.has("ArrowLeft"),
      brake: keys.has("ArrowDown"),
      watch: focusId,
    },
    forks,
  );
  for (const c of cars) {
    const old = previous[c.i];
    const here = point(c.s, c.x);
    const bend = point(c.s + 1, c.x).x + point(c.s - 1, c.x).x - 2 * here.x;
    const hit = crossing(old.s, c.s, c.x, pads, cones, forks);
    if (hit === -5)
      scatter(
        Math.floor(c.s / 80) - 1,
        time,
        c.x > cones[Math.floor(c.s / 80) - 1] ? -1 : 1,
      );
    const joint =
      Math.floor(old.s / 20) !== Math.floor(c.s / 20) && !gap(c.s, forks);
    if (joint && c.i === focusId && !c.place && sound?.state === "running")
      roadSound?.seam(c.v);
    compress(
      c.motion,
      dt,
      here.distanceTo(point(old.s, old.x)),
      Math.max(-1, Math.min(1, (bend * c.v * c.v) / 13 + c.steering * 0.62)),
      hit,
      joint,
    );
  }
  if (effect && sound?.state === "running") roadSound?.effect(effect);
  if (effect)
    notice(
      effect === 8
        ? "⚡ 精準加速！"
        : effect === 2
          ? "穩定加速"
          : effect === -3
            ? "偏離加速帶"
            : effect > 0
              ? "⚡ 加速！"
              : "碰到路錐！",
    );
  const focus = cars[focusId];
  const entered = splitAt(focus.s, forks);
  if (entered && focus.s - focus.v * dt < entered.start) {
    notice(
      focus.x * entered.fast > 0
        ? "高速線 · 對準窄條紋"
        : "穩定線 · 通過寬帶加速",
    );
  }
  const upcoming = forks.find(
    (f) => f.start - focus.s > 0 && f.start - focus.s < 55,
  );
  if (upcoming) {
    ui("event").textContent =
      (upcoming.fast < 0 ? "← ︽高速　◇穩定 →" : "← ◇穩定　︽高速 →") +
      "  " +
      Math.ceil(upcoming.start - focus.s) +
      " m";
    flash = time + 0.08;
  }
  if (lead > 40 && order()[0] !== oldLeader && time > flash)
    notice(nameOf(order()[0].i) + " 搶下領先！");
  for (const c of finishers(cars)) {
    c.finishTime = time - (c.s - 900) / c.v;
    c.place = ++done;
    if (done === 3) {
      if (trial) trial.finishes++;
      wait = 7;
      panel(false);
      ui("event").textContent = "";
      const title = document.createElement("strong");
      result.style.setProperty("--draw", colors[c.i]);
      title.textContent = "抽中 " + nameOf(c.i);
      result.replaceChildren(title);
      const ranked = order();
      const margin = document.createElement("span");
      margin.className = "finish-gap";
      const diff = c.finishTime - ranked[1].finishTime;
      margin.textContent =
        diff === 0
          ? "同時衝線 · 依賽序判定"
          : "落後第二名 " +
            (diff < 0.001 ? "不足 0.001" : diff.toFixed(3)) +
            " 秒";
      result.append(margin);
      const score = prediction.finish(ranked[0].i);
      if (score) {
        const summary = document.createElement("p");
        summary.textContent = score.correct
          ? "猜中冠軍！　連中 " + score.streak + " 局"
          : "★ " +
            nameOf(prediction.pick!) +
            "　獲第 " +
            cars[prediction.pick!].place +
            " 名";
        result.append(summary);
      }
      for (const r of ranked) {
        const row = document.createElement("div"),
          stamp = document.createElement("span");
        row.style.setProperty("--c", colors[r.i]);
        stamp.textContent =
          (r.place === 1
            ? r.finishTime.toFixed(3)
            : "+" + (r.finishTime - ranked[0].finishTime).toFixed(3)) + " 秒";
        row.append(r.place + "　" + nameOf(r.i), stamp);
        result.append(row);
      }
      const watch = document.createElement("button"),
        retry = document.createElement("button"),
        next = document.createElement("button");
      watch.textContent = "衝線重播";
      watch.onclick = () => {
        if (trial) trial.replay++;
        replay = 0;
        result.hidden = true;
        ui("event").textContent = "◉ 衝線重播　0.5×";
      };
      retry.textContent = "再戰同場";
      retry.onclick = () => {
        if (trial) trial.rematches++;
        start(seed, !forks.length, true, draftEnabled);
      };
      next.textContent = "下一局";
      next.className = "active";
      next.onclick = () => {
        if (trial) trial.next++;
        start();
      };
      const link = courseLink();
      lastFinish = { round, link };
      const copy = document.createElement("button");
      copy.textContent = "複製賽道";
      copy.onclick = () => copyCourse(copy, link);
      const actions = document.createElement("nav");
      actions.append(copy, document.createElement("small"));
      result.append(watch, retry, next, actions);
      const tease = document.createElement("aside");
      tease.textContent =
        "下一局 · " +
        ["晴海", "夕照", "雪林"][round % 3] +
        " ｜ " +
        nameOf(c.i) +
        " 能逆轉嗎？";
      result.append(tease);
      if (timing) {
        const stats = document.createElement("output");
        stats.textContent = timing.summary();
        result.append(stats);
        timing = undefined;
      }
      result.hidden = false;
    }
  }
  if (lead > 550) tape.record(cars);
}
function order() {
  return [...cars].sort((a, b) => (a.place || 4) - (b.place || 4) || b.s - a.s);
}
let last = performance.now();
let frozenFrame = "";
function invalidateFrame() {
  frozenFrame = "";
}
addEventListener("resize", invalidateFrame);
document.addEventListener("visibilitychange", invalidateFrame);
renderer.domElement.addEventListener("webglcontextlost", (event) => {
  timing?.interrupt();
  event.preventDefault();
  hud.inert = true;
  ui("graphics").hidden = false;
  keys.clear();
  music?.state(false, false);
  roadSound?.silence();
});
renderer.domElement.addEventListener("webglcontextrestored", () => {
  invalidateFrame();
  last = performance.now();
  keys.clear();
  hud.inert = false;
  ui("graphics").hidden = true;
});
function frame(now: number) {
  if (hud.inert) {
    requestAnimationFrame(frame);
    return;
  }
  const stopped = paused || settings.open;
  if (stopped || document.hidden) timing?.interrupt();
  else timing?.frame(now);
  if (!stopped && !document.hidden && !wait)
    adaptResolution((now - last) / 1000);
  const elapsed = Math.max(0, Math.min(0.15, (now - last) / 1000));
  last = now;
  if (document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  if (!stopped) {
    if (replay >= 0) {
      replay += elapsed * 0.5;
      // Hold the last recorded frame for 1.5 real seconds at half speed.
      if (replay >= tape.duration + 0.75) {
        replay = -1;
        wait = 7;
        result.hidden = false;
        ui("event").textContent = "";
      } else if (replay >= tape.duration) {
        ui("event").textContent = "定格　最後一名抽中";
      }
    } else if (wait > 0) {
      wait -= elapsed;
      if (wait <= 0) {
        if (trial) trial.auto++;
        start();
      }
    } else {
      bank +=
        elapsed * rate * (Math.min(...cars.map((c) => c.s)) > 880 ? 0.55 : 1);
      while (bank >= tick && !wait) {
        bank -= tick;
        step(tick);
      }
    }
  }
  if (!result.hidden) {
    const countdown = result.querySelector("small")!;
    const text = stopped ? "自動出發已暫停" : Math.ceil(wait) + " 秒後自動出發";
    if (countdown.textContent !== text) countdown.textContent = text;
    result.style.setProperty("--remaining", String(wait / 7));
  }
  const states = replay >= 0 ? tape.sample(replay) : cars;
  const ranked = cars
    .slice()
    .sort(
      (a, b) =>
        (states[a.i].place || 4) - (states[b.i].place || 4) ||
        states[b.i].s - states[a.i].s,
    );
  // Let a close finish play out without a cut. Only the broadcast follows
  // the trailing car; player input and next-round selection stay on focusId.
  const followFinish =
    replay < 0 &&
    cars[focusId].place > 0 &&
    time - cars[focusId].finishTime > 0.35;
  const watched = followFinish ? ranked[2].i : focusId;
  const lastCar = states[ranked[2].i],
    second = states[ranked[1].i];
  const closing = lastCar.s >= 620;
  const separation = Math.max(0, Math.min(900, second.s) - lastCar.s);
  const duel = !second.place && separation <= 5;
  const solo = !!second.place || separation > 18;
  if (closing && !flank) {
    const outside = lastCar.x < second.x ? -1 : 1;
    flank = lastFlank === outside ? -outside : outside;
    lastFlank = flank;
  }
  const view =
    replay >= 0 || followFinish || (closing && !manual && cam === 0) ? 1 : cam;
  const previousPose = camera.quaternion.clone();
  const focus = states[watched];
  ranked.forEach((c, i) => {
    const state = states[c.i];
    pose(c.model, state.s, state.x);
    const curvature =
      point(state.s + 1, state.x).x +
      point(state.s - 1, state.x).x -
      2 * point(state.s, state.x).x;
    c.model.animate(
      state.s,
      state.v,
      curvature,
      state.steering,
      view === 2 && c.i === focusId,
      state.motion,
    );
    c.button.style.order = String(i);
    c.button.classList.toggle("lot", i === 2);
    c.button.classList.toggle("active", c.i === watched);
    const branch = splitAt(state.s, forks);
    const label = branch
      ? branch.fast * state.x > 0
        ? " ︽高速"
        : " ◇穩定"
      : state.place
        ? " ✓"
        : "";
    const text =
      i +
      1 +
      "　" +
      (prediction.pick === c.i ? "★ " : "") +
      nameOf(c.i) +
      label;
    if (c.rider.textContent !== text) c.rider.textContent = text;
    const leader = states[ranked[0].i];
    const behind = Math.max(0, Math.min(900, leader.s) - state.s);
    const delta = state.place
      ? state.place === 1
        ? "冠軍"
        : "+" + (c.finishTime - ranked[0].finishTime).toFixed(3) + " 秒"
      : i === 0
        ? "領先"
        : behind < 0.05
          ? leader.place
            ? "即將衝線"
            : "並駕齊驅"
          : (leader.place ? "剩" : "−") +
            behind.toFixed(behind < 10 ? 1 : 0) +
            " m";
    if (c.difference.textContent !== delta) c.difference.textContent = delta;
  });

  const tail = Math.min(...states.map((c) => c.s));
  const s =
    replay >= 0 && tape.duration > 2.5
      ? Math.max(tail, 885)
      : view === 1
        ? tail
        : focus.s;
  const x = view === 1 ? 0 : focus.x;
  lightAt(s);
  camera.position.copy(point(s - [5.25, 10, 0.18][view], x));
  if (view === 1) {
    const spread = gap(s + 5, forks) / 6.5;
    camera.position.y += spread * (camera.aspect < 1 ? 10 : 3.5);
    camera.position.z += spread * (camera.aspect < 1 ? 10 : 0);
  }
  camera.position.y += [2.42, 4.35, 1.34][view];
  const aim = point(s + [6, 4, 13][view], x * 0.68);
  aim.y += 1.1;
  if (view === 1) {
    // Anticipate a pass by the relative closing speed. Keep the tail as
    // the camera rail even while leading the threatened pair with the lens.
    let eta = 1.65,
      target = 0;
    for (let i = 1; i < 3; i++) {
      const front = states[ranked[i - 1].i],
        back = states[ranked[i].i];
      const seconds = (front.s - back.s) / (back.v - front.v);
      if (!front.place && seconds > 0 && seconds < eta && front.s - tail < 20) {
        eta = seconds;
        target = front.s - tail + 1;
      }
    }
    const fork = Math.max(gap(s + 5, forks), gap(s + 15, forks)) / 6.5;
    const wake = replay < 0 && wakes.some((w) => w.charge > 0.1 || w.ready > 0);
    const final = s > 790;
    const blend = stopped ? 0 : 1 - Math.exp(-elapsed * 4);
    const pan = target ? Math.min(5, target * 0.44) : 0;
    shot.lead += (pan - shot.lead) * blend;
    shot.lift +=
      (fork * 1.5 + (target ? 1.2 : final ? 1 : wake ? -0.7 : 0) - shot.lift) *
      blend;
    shot.dolly +=
      ((target ? 1.3 : final ? 1.6 : wake ? 2 : 0) - shot.dolly) * blend;
    shot.offset +=
      ((final ? -2.5 : target ? 1.45 : wake ? -0.8 : 0) - shot.offset) * blend;
    const ease = closing ? 1 - Math.exp(-elapsed * 3) : 0;
    if (closing) {
      const side = flank * (duel ? 3.6 : solo ? 2.3 : 0.9);
      shot.offset += (side - shot.offset) * ease * 2;
      shot.lift += ((duel ? 1.6 : solo ? -1.25 : 0.45) - shot.lift) * ease * 2;
      shot.dolly += ((duel ? 2 : solo ? 4.2 : 0.3) - shot.dolly) * ease * 2;
      aim.x += (lastCar.x + (solo ? lastCar.x : second.x)) * 0.23;
    }
    camera.position.x += shot.offset;
    camera.position.z -= shot.dolly;
    camera.position.y += shot.lift;
    // Descend before the leading rider reaches the lintel. Stay below it
    // until the camera itself has cleared the last beam of the bridge.
    const clearance = Math.min(
      ...[90, 270, 450, 630, 810, 900].map((g) =>
        Math.max(g - 20 - s, s - g - 28, 0),
      ),
    );
    const a = Math.min(1, clearance / 24);
    const blendHeight = a * a * (3 - 2 * a);
    const low = point(s - 10).y + 3.15;
    camera.position.y = low + (camera.position.y - low) * blendHeight;
    aim.lerp(point(s + 4 + shot.lead), 0.72);
    aim.y += 0.42;
  } else {
    const m = focus.motion;
    if (m) {
      const weight = view === 2 ? 1 : 0.55;
      camera.position.y += weight * (m.heave * 0.65 + m.pitch * 0.2);
      camera.position.x -= weight * m.roll * 0.22;
      aim.x += weight * (m.slip * 1.35 + focus.steering * 0.55);
      aim.y += weight * (m.pitch * 1.65 - m.heave * 1.2);
    }
  }
  camera.lookAt(aim);
  if (view !== 1)
    camera.rotateZ((focus.motion?.roll ?? 0) * (view === 2 ? 0.048 : 0.023));
  if (view === 1 && previousView === 1 && elapsed > 0) {
    camera.quaternion.copy(
      previousPose.rotateTowards(camera.quaternion, elapsed * 0.96),
    );
  }
  previousView = view;
  camera.fov =
    (view === 1 ? 73 : 55 + focus.v * 0.85) +
    (innerWidth < innerHeight ? 15 : 0);
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (view === 1) {
    // Keep the outside riders inside the portrait frame when the route widens.
    const margin = Math.max(0.58, 1 - 88 / innerWidth);
    const extent = Math.max(
      margin,
      ...cars.map((c) => {
        const p = c.model.position.clone();
        p.y += 0.85;
        p.project(camera);
        return Math.max(Math.abs(p.x), (Math.abs(p.y) * margin) / 0.68);
      }),
    );
    camera.zoom = Math.max(0.57, margin / extent);
    camera.updateProjectionMatrix();
  }
  const taken: { x: number; y: number; half: number }[] = [];
  for (const c of ranked.slice().reverse()) {
    const p = c.model.position.clone();
    p.y += 2.02;
    p.project(camera);
    const status =
      !draftEnabled || replay >= 0 || states[c.i].place
        ? ""
        : draftLabel(wakes[c.i]);
    // Reserve the CSS width without forcing a layout read for each car.
    const half = status ? 83 : 56;
    const anchor = ((p.x + 1) * innerWidth) / 2 - hudX;
    const left = Math.max(half, Math.min(hudWidth - half, anchor));
    let top = ((1 - p.y) * innerHeight) / 2 - hudY;
    while (
      taken.some(
        (t) =>
          Math.abs(left - t.x) < half + t.half + 2 && Math.abs(top - t.y) < 28,
      )
    )
      top -= 28;
    c.tag.hidden =
      (view === 2 && c.i === focusId) ||
      !result.hidden ||
      Math.abs(p.z) > 1 ||
      top < 80 ||
      anchor < 0 ||
      anchor > hudWidth ||
      states[c.i].s - s > 55;
    if (c.tag.hidden) continue;
    taken.push({ x: left, y: top, half });
    c.tag.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0) translate(-50%,-100%)`;
    c.tag.classList.toggle("lot", c === ranked[2]);
    c.tag.classList.toggle("boost", !!status);
    const tagText =
      (prediction.pick === c.i ? "★ " : "") +
      nameOf(c.i) +
      (status ? " · " + status : "");
    if (c.tag.textContent !== tagText) c.tag.textContent = tagText;
  }

  if (followFinish && !wait) {
    showEvent("末位追蹤 · " + nameOf(watched));
  } else if (
    (!closing || view !== 1) &&
    ui("event").textContent?.startsWith("末位追蹤 · ")
  ) {
    ui("event").textContent = "";
  } else if (draftEnabled && replay < 0 && !wait && time > flash) {
    const msg = focus.place ? "" : draftLabel(wakes[focusId], manual);
    if (!closing || view !== 1) showEvent(msg);
  }
  if (closing && !wait && replay < 0 && !followFinish && view === 1) {
    const finishMessage = second.place
      ? "最後衝線 · " +
        nameOf(ranked[2].i) +
        " 還有 " +
        Math.ceil(900 - lastCar.s) +
        " m"
      : (duel ? "並肩決勝" : solo ? "末位追蹤" : "追趕中") +
        " · 相差 " +
        (separation > 0 && separation < 0.1 ? "<0.1" : separation.toFixed(1)) +
        " m";
    showEvent(finishMessage);
  }
  pickPanel.hidden = settings.open || !prediction.open(time) || !!wait;
  if (!pickPanel.hidden) {
    pickPanel.classList.toggle("driving", manual);
    countdown.textContent = Math.ceil(pickSeconds - time) + " 秒";
    picks.forEach((b, i) => {
      const name = nameOf(i);
      if (b.textContent !== name) b.textContent = name;
    });
  }
  music?.approach(
    wait || replay >= 0 ? 0 : Math.min(1, Math.max(0, (tail - 620) / 280)),
  );
  music?.state(!stopped && !document.hidden, !!wait || done > 0);
  if (sound?.state === "running") {
    const curve =
      point(focus.s + 1, focus.x).x +
      point(focus.s - 1, focus.x).x -
      2 * point(focus.s, focus.x).x;
    roadSound?.update(
      states,
      watched,
      gap(focus.s, forks),
      curve,
      manual && !followFinish && keys.has("ArrowDown") && replay < 0,
      stopped || !result.hidden || document.hidden,
      draftEnabled && replay < 0 ? wakes[watched].charge : 0,
    );
  }
  const speedometer = document.querySelector("b")!;
  const speed = String(Math.round(focus.v * 3.6));
  if (speedometer.textContent !== speed) speedometer.textContent = speed;
  const progress = document.querySelector("progress")!;
  progress.value = states[ranked[0].i].s;
  const remaining = ui("remaining");
  const trailing = states[ranked[2].i];
  const line = trailing.place
    ? "全員完賽"
    : "尾車剩 " + Math.ceil(progress.max - trailing.s) + " m";
  if (remaining.textContent !== line) remaining.textContent = line;
  document.querySelector("footer nav")!.toggleAttribute("inert", replay >= 0);
  ui("drive").hidden = settings.open || !manual || !!wait || followFinish;
  ui("manual").toggleAttribute("disabled", followFinish && !wait);
  ui("cam").toggleAttribute("disabled", followFinish && !wait);
  const cameraLabel = ["追車視角", "轉播視角", "第一人稱"][view];
  if (ui("cam").textContent !== cameraLabel)
    ui("cam").textContent = cameraLabel;
  if (manual)
    for (const b of driveButtons)
      b.classList.toggle("pressed", keys.has(b.dataset.key!));
  const driverLabel = manual ? "交回自駕" : "接手駕駛";
  if (ui("manual").textContent !== driverLabel)
    ui("manual").textContent = driverLabel;
  // Keep countdowns, controls and audio live without redrawing a static scene.
  const sceneTime = replay >= 0 ? time - tape.secondsFromEnd(replay) : time;
  const frozen = stopped || !result.hidden || replay >= tape.duration;
  const key = frozen ? [round, sceneTime, view, focusId].join("/") : "";
  if (!frozen || key !== frozenFrame) {
    fly(sceneTime);
    weatherTime(sceneTime);
    renderer.render(scene, camera);
    frozenFrame = key;
  }
  requestAnimationFrame(frame);
}
if (location.search.includes("clean=1"))
  document.querySelector("main")!.hidden = true;
const course = new URLSearchParams(location.search).get("course");
const valid = course !== null && /^\d{1,9}$/.test(course);
start(
  valid ? Number(course) : undefined,
  valid &&
    !["2", "3"].includes(new URLSearchParams(location.search).get("v") || ""),
  false,
  !valid || new URLSearchParams(location.search).get("v") === "3",
);
requestAnimationFrame(frame);
