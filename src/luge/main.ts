import {
  Color,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  Quaternion,
  Vector3,
} from "three";
import { tr, localize } from "./lang";
import { languagePicker } from "../i18n/tr";
import { suspension, compress } from "./suspension";
import { scatter, fly, clearCones, resize } from "./world";
import {
  clearEffects,
  confetti,
  crowdAt,
  danger,
  cloud,
  favourite,
  gloom,
  weep,
  trail,
  updateEffects,
  wind,
} from "./effects";
import { crossing } from "./race";
import { draft, wake, draftLabel } from "./draft";
import { weatherTime } from "./coast";
import { Soundtrack, playlist } from "./music";
import { Prediction, pickSeconds } from "./prediction";
import { TeamVotes, parseTeam } from "./chat";
import { TwitchChat, cleanChannel } from "../ring-sort/chat";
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
localize();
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
const teamVotes = new TeamVotes();
const chatSeconds = 15;
let twitch: TwitchChat | null = null,
  chatRound = false,
  chatCalled = false;
const pickPanel = ui("pick");
const countdown = pickPanel.querySelector("time")!;
const picks = colors.map((color, i) => {
  const button = document.createElement("button");
  button.style.setProperty("--c", color);
  button.onclick = () => {
    if (!prediction.open(time)) return;
    prediction.choose(i, time);
    if (!manual) focusId = i;
    notice(tr`★ 支持 ${nameOf(i)}`);
    picked = time;
    shout(tr`主播挺 ${nameOf(i)}！`, color, 1.8, last, i);
  };
  pickPanel.querySelector("nav")!.append(button);
  return button;
});
const settings = document.querySelector("details")!;
const measure = new URLSearchParams(location.search).get("bench") === "1";
let timing: RaceTiming | undefined;
const names = [...settings.querySelectorAll<HTMLInputElement>("input:not(#chatChannel)")];
for (const input of names) input.defaultValue = tr(input.defaultValue);
settings.append(languagePicker());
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
const venues = ["晴海", "夕照", "雪林"];
const mascot = ["牛角", "鯊鰭", "貓耳"];
const motto = ["天生不服輸", "耍帥第一名", "慢熱愛撒嬌"];
// Presentation state. None of it feeds back into the race.
const record = colors.map(() => ({ draws: 0, safe: 0, streak: 0 }));
let picked = -9,
  photo = false;
const boosts = colors.map(() => 0);
let lastPlace = -1,
  swapHold = 0,
  peekUntil = 0,
  nextPeek = 14,
  kick = 0,
  alertUntil = 0,
  revealSide = 0;
const alertBox = ui("alert"),
  behindChip = ui("behind");
// Photograph each rider once with the game's own renderer. The stills then
// put a face on the pick panel and the live calls at no per-frame cost.
const portraits = cars.map((c, i) => {
  const studio = new Scene(),
    lens = new PerspectiveCamera(25, 1, 0.1, 20),
    key = new DirectionalLight(0xffffff, 2.4);
  studio.background = new Color(["#5b1626", "#103766", "#6b4a08"][i]);
  key.position.set(-2, 4, -5);
  studio.add(key, new HemisphereLight(0xffffff, 0x8899bb, 1.7));
  c.model.position.set(0, 0, 0);
  c.model.rotation.set(0, 0, 0);
  studio.add(c.model);
  lens.position.set(0.62, 1.42, -2.9);
  lens.lookAt(0, 1.32, 0);
  renderer.setPixelRatio(1);
  renderer.setSize(144, 144);
  const shots = [1, -0.55].map((mood) => {
    c.model.express(mood > 0 ? "happy" : "panic");
    c.model.animate(0, 0, 0, 0, false, undefined, Math.max(-0.2, mood), 0);
    renderer.render(studio, lens);
    const still = document.createElement("canvas");
    still.width = still.height = 144;
    still.getContext("2d")!.drawImage(renderer.domElement, 0, 0);
    return "url(" + still.toDataURL("image/jpeg", 0.85) + ")";
  });
  scene.add(c.model);
  picks[i].style.setProperty("--face", shots[0]);
  return shots;
});
resize();
const pleas = [
  ["才不認輸！", "方向盤在搞鬼！", "好啦我抽…"],
  ["這、這是戰術…", "我在等背光", "別拍這段"],
  ["等等我啦～", "剛剛有魚嘛", "喵嗚嗚嗚"],
];
const cheers = ["牛勁大爆發！", "帥就一個字", "今晚吃罐罐！"];
let crowned = false;
const spoken = [0, 0, 0];
// Protest first. Only the hopeless close-up may concede.
const plea = (i: number, last = false) =>
  tr(pleas[i][last ? 2 : spoken[i]++ % 2]);
function shout(
  text: string,
  color: string,
  seconds: number,
  now = last,
  rider = -1,
  mood = 0,
  line = "",
) {
  alertBox.replaceChildren(text);
  alertBox.classList.toggle("face", rider >= 0);
  alertBox.classList.remove("champ");
  if (rider >= 0) alertBox.style.setProperty("--face", portraits[rider][mood]);
  if (line) {
    const quote = document.createElement("small");
    quote.textContent = tr`「${line}」`;
    alertBox.append(quote);
  }
  alertBox.style.setProperty("--c", color);
  alertBox.hidden = false;
  alertBox.style.animation = "none";
  void alertBox.offsetWidth;
  alertBox.style.animation = "";
  alertUntil = now + seconds * 1000;
}
// Hide host controls on stream until the mouse, a key or a touch wakes them.
let wakeAt = performance.now();
for (const type of ["pointermove", "pointerdown", "keydown", "focusin"])
  addEventListener(type, () => (wakeAt = performance.now()), { passive: true });
const dots = colors.map((color) => {
  const dot = document.createElement("i");
  dot.style.setProperty("--c", color);
  ui("lane").append(dot);
  return { dot, at: -1 };
});
function nameOf(i: number) {
  const name = names[i].value.trim();
  return !name || name === names[i].defaultValue
    ? names[i].defaultValue
    : tr(team[i]) + "·" + name;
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
  previousView = -1,
  previousStage = "";
const shot = { offset: 0, lift: 0, lead: 0, dolly: 0 };
function start(
  course?: number,
  classic = false,
  rematch = false,
  allowDraft = true,
) {
  clearEffects();
  boosts.fill(0);
  lastPlace = -1;
  swapHold = peekUntil = kick = 0;
  nextPeek = 14;
  picks.forEach((button, i) => {
    const { draws, safe } = record[i];
    button.dataset.note =
      tr(mascot[i]) +
      " · " +
      (draws + safe === 0
        ? tr(motto[i])
        : safe > 1
          ? tr`連 ${safe} 局安全`
          : tr`中籤 ${draws} 次`);
  });
  flank = 0;
  previousView = -1;
  photo = false;
  spoken.fill(0);
  crowned = false;
  picked = -9;
  Object.assign(shot, { offset: 0, lift: 0, lead: 0, dolly: 0 });
  draftEnabled = allowDraft;
  if (measure) timing = new RaceTiming();
  wakes = colors.map(wake);
  if (round && !rematch && rotate.checked && sound?.state === "running") {
    track.selectedIndex = (track.selectedIndex + 1) % playlist.length;
    void music?.switchTo(track.selectedIndex);
  }
  prediction.reset(rematch);
  prediction.seconds = twitch ? chatSeconds : pickSeconds;
  teamVotes.clear();
  chatRound = !rematch;
  chatCalled = false;
  round++;
  seed =
    course ?? Math.floor(Math.random() * 100000000) * 3 + ((round - 1) % 3);
  forks = classic ? [] : routes(seed);
  random = seeded(seed ^ 0x58a215);
  tape = new FinishTape();
  replay = -1;
  bank = 0;
  ui("share").textContent =
    location.protocol === "file:" ? tr("複製賽道碼") : tr("複製賽道連結");
  const previous = ui("previous");
  const finished = lastFinish;
  if (finished) {
    previous.hidden = false;
    previous.textContent = tr`複製 R${finished.round} 賽道`;
    previous.onclick = () => copyCourse(previous, finished.link);
  }
  ({ pads, cones } = build(seed % 3, seeded(seed), forks));
  time = done = wait = flash = 0;
  result.hidden = true;
  ui("reveal").hidden = true;
  if (!rematch) shout(tr("最後一名＝中籤"), "#ff8a3d", 2.4, performance.now());
  ui("event").textContent = "";
  ui("round").textContent =
    "R" + round + " · " + tr(venues[seed % 3]);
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
      button.textContent = tr("已複製賽道");
  } catch {
    window.prompt(tr("複製賽道（不含車手名稱與操控紀錄）"), link);
  }
}
ui("share").onclick = () => copyCourse(ui("share"), courseLink());
const qualityLabel = performanceMode ? tr("標準畫質") : tr("流暢模式");
ui("quality").textContent = tr`切換${qualityLabel}`;
ui("quality").onclick = () => {
  // MSAA is fixed when WebGL creates the drawing buffer.
  const url = new URL(courseLink(), location.href);
  if (!performanceMode) url.searchParams.set("quality", "fast");
  if (measure) url.searchParams.set("bench", "1");
  if (hud.hidden) url.searchParams.set("clean", "1");
  const lang = new URLSearchParams(location.search).get("lang");
  if (lang) url.searchParams.set("lang", lang);
  const channel = cleanChannel(chatChannel.value);
  if (twitch && channel) url.searchParams.set("chat", channel);
  if (
    window.confirm(
      tr`切換至${qualityLabel}將重新載入目前賽道，重設車手名稱、音量、連勝和試玩記錄。繼續嗎？`,
    )
  )
    location.replace(url.href);
};
// 聊天室押隊（只讀 Twitch）。網址帶 ?chat=頻道名 可直接連線。
const chatChannel = ui("chatChannel") as HTMLInputElement;
function chatStatus(text: string) {
  ui("chatState").textContent = text;
  ui("chatConnect").textContent = twitch ? tr("中斷聊天室") : tr("接聊天室");
}
function leaveChat() {
  twitch?.close();
  twitch = null;
  teamVotes.clear();
  prediction.seconds = pickSeconds;
  chatStatus("");
}
function joinChat() {
  const channel = cleanChannel(chatChannel.value);
  if (!channel) return chatStatus(tr("請輸入 Twitch 頻道名稱"));
  // 比賽跑到一半才接上，不要把已經關掉的押隊視窗重新打開
  if (time < pickSeconds) prediction.seconds = chatSeconds;
  twitch = new TwitchChat(
    channel,
    ({ user, text }) => {
      if (!chatRound || time >= prediction.seconds || wait) return;
      const team = parseTeam(text, names.map((input) => input.value));
      if (team >= 0) teamVotes.cast(user, team);
    },
    (status) =>
      chatStatus(
        status === "online"
          ? tr("聊天室已連線")
          : status === "connecting"
            ? tr("聊天室連線中…")
            : tr("聊天室斷線，重試中…"),
      ),
  );
  chatStatus(tr("聊天室連線中…"));
}
ui("chatConnect").onclick = () => (twitch ? leaveChat() : joinChat());
chatChannel.onkeydown = (e) => {
  if (e.key === "Enter") ui("chatConnect").click();
};
chatStatus("");
const askedChat = new URLSearchParams(location.search).get("chat");
if (askedChat) {
  chatChannel.value = askedChat;
  joinChat();
}
if (location.protocol === "file:") {
  const load = document.createElement("button");
  load.textContent = tr("輸入賽道碼");
  load.onclick = () => {
    const code = window.prompt(tr("貼上賽道碼，例如 ?v=3&course=13042"))?.trim();
    if (!code) return;
    if (/^\?(?:v=[23]&)?course=\d{1,9}$/.test(code))
      location.search = code + (performanceMode ? "&quality=fast" : "");
    else window.alert(tr("請貼上完整的賽道碼"));
  };
  const review = document.createElement("button");
  review.id = "trial";
  review.textContent = tr("開始試玩記錄");
  review.onclick = () => {
    if (!trial) {
      if (
        !window.confirm(
          tr("從本賽道重新出發，僅在本頁計數完賽、重播、接手和開局方式。沒有姓名，不上傳。重新整理會清除。開始記錄？"),
        )
      )
        return;
      trial = trialCounters();
      review.textContent = tr("查看試玩記錄");
      manual = false;
      if (paused) ui("pause").click();
      start(seed, !forks.length, false, draftEnabled);
      settings.open = false;
      return;
    }
    const t = trial;
    const report = [
      tr`完賽 ${t.finishes} 局`,
      tr`主動重玩 ${t.rematches + t.next} 次（再戰 ${t.rematches}、下一局 ${t.next}）`,
      tr`自動出發 ${t.auto} 次、換賽道 ${t.reset} 次`,
      tr`重播 ${t.replay} 次、接手駕駛 ${t.manual} 次`,
    ].join("\n");
    if (window.confirm(report + "\n\n" + tr("確定會結束並清除記錄，取消可繼續記錄。"))) {
      trial = undefined;
      review.textContent = tr("開始試玩記錄");
    }
  };
  ui("share").after(load, review);
}
ui("pause").onclick = () => {
  timing?.interrupt();
  paused = !paused;
  keys.clear();
  last = performance.now();
  ui("pause").textContent = paused ? tr("繼續") : tr("暫停");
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
  track.add(new Option(tr(title) + " · " + tr(genre), id));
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
    button.textContent = sound.state === "running" ? tr("關聲音") : tr("開聲音");
  } catch {
    button.textContent = tr("重試音效");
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
    wakes.forEach((w, i) => {
      if (w.cooldown === 5) boosts[i] = 1;
    });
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
    if (hit > 0) boosts[c.i] = Math.max(boosts[c.i], hit / 8);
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
  // Tips belong to a driver. Viewers get one headline at a time.
  if (effect && manual)
    notice(
      effect === 8
        ? tr("⚡ 精準加速！")
        : effect === 2
          ? tr("穩定加速")
          : effect === -3
            ? tr("偏離加速帶")
            : effect > 0
              ? tr("⚡ 加速！")
              : tr("碰到路錐！"),
    );
  const focus = cars[focusId];
  const entered = splitAt(focus.s, forks);
  if (manual && entered && focus.s - focus.v * dt < entered.start) {
    notice(
      focus.x * entered.fast > 0
        ? tr("高速線 · 對準窄條紋")
        : tr("穩定線 · 通過寬帶加速"),
    );
  }
  const upcoming = forks.find(
    (f) => f.start - focus.s > 0 && f.start - focus.s < 55,
  );
  if (manual && upcoming) {
    ui("event").textContent =
      (upcoming.fast < 0
        ? `← ${tr("︽高速")}　${tr("◇穩定")} →`
        : `← ${tr("◇穩定")}　${tr("︽高速")} →`) +
      "  " +
      Math.ceil(upcoming.start - focus.s) +
      " m";
    flash = time + 0.08;
  }
  if (lead > 40 && order()[0] !== oldLeader && time > flash)
    notice(tr`${nameOf(order()[0].i)} 搶下領先！`);
  for (const c of finishers(cars)) {
    c.finishTime = time - (c.s - 900) / c.v;
    c.place = ++done;
    if (done === 1) confetti(point(904), colors[c.i], 70);
    if (done === 3) {
      record.forEach((r, i) => {
        if (i === c.i) {
          r.draws++;
          r.streak++;
          r.safe = 0;
        } else {
          r.safe++;
          r.streak = 0;
        }
      });
      if (trial) trial.finishes++;
      wait = 7;
      panel(false);
      ui("event").textContent = "";
      const title = document.createElement("strong");
      result.style.setProperty("--draw", colors[c.i]);
      title.textContent = tr`抽中 ${nameOf(c.i)}`;
      result.replaceChildren(title);
      const ranked = order();
      const margin = document.createElement("span");
      margin.className = "finish-gap";
      const diff = c.finishTime - ranked[1].finishTime;
      margin.textContent =
        diff === 0
          ? tr("同時衝線 · 依賽序判定")
          : diff < 0.001
            ? tr("落後第二名 不足 0.001 秒")
            : tr`落後第二名 ${diff.toFixed(3)} 秒`;
      result.append(margin);
      const reveal = ui("reveal"),
        call = document.createElement("small"),
        name = document.createElement("strong"),
        gapLine = document.createElement("span");
      photo = diff < 0.1;
      reveal.classList.toggle("judge", photo);
      result.classList.toggle("judge", photo);
      result.classList.remove("nextup");
      call.textContent = photo ? tr("照片判定… 誰中籤？") : tr("本局中籤");
      name.textContent = tr`抽中 ${nameOf(c.i)}`;
      gapLine.textContent = margin.textContent;
      // A photo finish is easier to feel as a length than as milliseconds.
      reveal.dataset.verdict =
        diff > 0
          ? tr`照片判定！只差 ${Math.max(1, Math.round(diff * c.v * 100))} 公分`
          : tr("照片判定！");
      reveal.style.setProperty("--c", colors[c.i]);
      reveal.replaceChildren(call, name, gapLine);
      reveal.hidden = false;
      alertBox.hidden = true;
      if (sound?.state === "running") roadSound?.reveal(photo);
      const score = prediction.finish(ranked[0].i);
      if (score) {
        const summary = document.createElement("p");
        summary.textContent = score.correct
          ? tr("猜中冠軍！") + "　" + tr`連中 ${score.streak} 局`
          : "★ " +
            nameOf(prediction.pick!) +
            "　" +
            tr`獲第 ${cars[prediction.pick!].place} 名`;
        if (!score.correct) {
          const fate = document.createElement("q");
          fate.textContent =
            prediction.pick === c.i ? tr(" · 主播翻車！") : tr(" · 逃過一劫！");
          summary.append(fate);
        }
        result.append(summary);
      }
      for (const r of ranked) {
        const row = document.createElement("div"),
          stamp = document.createElement("span");
        row.style.setProperty("--c", colors[r.i]);
        stamp.textContent =
          r.place === 1
            ? tr`${r.finishTime.toFixed(3)} 秒`
            : tr`+${(r.finishTime - ranked[0].finishTime).toFixed(3)} 秒`;
        row.append(r.place + "　" + nameOf(r.i), stamp);
        result.append(row);
      }
      const watch = document.createElement("button"),
        retry = document.createElement("button"),
        next = document.createElement("button");
      watch.textContent = tr("衝線重播");
      watch.onclick = () => {
        if (trial) trial.replay++;
        replay = 0;
        result.hidden = true;
        ui("reveal").hidden = true;
        ui("event").textContent = "◉ " + tr("衝線重播") + "　0.5×";
      };
      retry.textContent = tr("再戰同場");
      retry.onclick = () => {
        if (trial) trial.rematches++;
        start(seed, !forks.length, true, draftEnabled);
      };
      next.textContent = tr("下一局");
      next.className = "active";
      next.onclick = () => {
        if (trial) trial.next++;
        start();
      };
      const link = courseLink();
      lastFinish = { round, link };
      const copy = document.createElement("button");
      copy.textContent = tr("複製賽道");
      copy.onclick = () => copyCourse(copy, link);
      const actions = document.createElement("nav");
      actions.append(copy, document.createElement("small"));
      result.append(watch, retry, next, actions);
      const tease = document.createElement("aside");
      tease.textContent = tr`下一局 · ${tr(venues[round % 3])}`;
      const dare = document.createElement("cite");
      dare.textContent = tr("　換誰墊底？");
      tease.append(dare);
      const stake = document.createElement("em");
      stake.textContent =
        record[c.i].streak > 1
          ? tr`${nameOf(c.i)} 連 ${record[c.i].streak} 抽，能脫身嗎？`
          : diff < 0.1
            ? tr`${nameOf(c.i)} 會連兩抽嗎？`
            : tr`${nameOf(c.i)} 能復仇嗎？`;
      tease.append(stake);
      const tally = document.createElement("span");
      tally.className = "tally";
      record.forEach((r, i) => {
        const chip = document.createElement("span");
        chip.style.setProperty("--face", portraits[i][r.draws ? 1 : 0]);
        chip.style.setProperty("--c", colors[i]);
        chip.textContent = tr`中籤 ${r.draws}`;
        tally.append(chip);
      });
      tease.append(tally);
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
function interval(metres: string, finishing: boolean, atRisk: boolean) {
  if (finishing) return tr`剩${metres} m`;
  return atRisk ? tr`離安全 ${metres} m` : "−" + metres + " m";
}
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
        ui("reveal").hidden = false;
        ui("event").textContent = "";
      } else if (replay >= tape.duration) {
        ui("event").textContent = tr("定格") + "　" + tr("最後一名抽中");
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
    const text = stopped ? tr("自動出發已暫停") : tr`${Math.ceil(wait)} 秒後自動出發`;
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
  const lastCar = states[ranked[2].i],
    second = states[ranked[1].i];
  const closing = lastCar.s >= 620;
  const separation = Math.max(0, Math.min(900, second.s) - lastCar.s);
  const duel = !second.place && separation <= 5;
  const solo = !!second.place || separation > 18;
  // When the danger drifts out of the chase shot, cut to it for a moment.
  const director = !manual && cam === 0 && replay < 0 && !wait && !closing;
  if (
    director &&
    time > nextPeek &&
    separation > 11 &&
    lastCar.s < 515 &&
    ranked[2].i !== focusId
  ) {
    peekUntil = time + 2.6;
    nextPeek = time + 10;
    shout(
      tr`${nameOf(ranked[2].i)} 危險！`,
      colors[ranked[2].i],
      2.2,
      last,
      ranked[2].i,
      1,
      plea(ranked[2].i),
    );
  }
  const peeking = director && time < peekUntil;
  const watched = followFinish || peeking ? ranked[2].i : focusId;
  if (replay < 0 && !wait && lastCar.s > 45 && ranked[2].i !== lastPlace) {
    // Wait a beat so two riders side by side do not spam the call.
    if (time > swapHold) {
      if (lastPlace >= 0) {
        shout(
          tr`中籤換人！${nameOf(ranked[2].i)}墊底`,
          colors[ranked[2].i],
          1.7,
          last,
          ranked[2].i,
          1,
          plea(ranked[2].i),
        );
        swapHold = time + 2.2;
      }
      lastPlace = ranked[2].i;
    }
  }
  // The winner gets a line, unless the fight for last still needs the screen.
  if (!crowned && replay < 0 && !wait && states[ranked[0].i].place) {
    crowned = true;
    const champion = ranked[0].i;
    // Never talk over the last rider reaching the line.
    if (!duel && lastCar.s < 865) {
      shout(
        tr`${nameOf(champion)} 奪冠！`,
        colors[champion],
        1.6,
        last,
        champion,
        0,
        tr(cheers[champion]),
      );
      alertBox.classList.add("champ");
    }
  }
  if (!alertBox.hidden && !stopped && now > alertUntil) alertBox.hidden = true;
  // Staged shots around the race: meet the riders, then face the drawn one.
  const peril =
    closing &&
    solo &&
    !manual &&
    cam === 0 &&
    !wait &&
    replay < 0 &&
    lastCar.s < 885 &&
    (lastCar.s - 640) % 110 > 55 &&
    lastCar.s > 640;
  const judging = photo && 7 - wait < 1.2;
  const stage =
    wait > 0 && replay < 0
      ? judging
        ? "photo"
        : "reveal"
      : peril
        ? "peril"
        : replay < 0 && !manual && cam === 0 && time < 2.5 && round > 0
          ? "intro"
          : "";
  if (closing && !flank) {
    const outside = lastCar.x < second.x ? -1 : 1;
    flank = lastFlank === outside ? -outside : outside;
    lastFlank = flank;
  }
  const view =
    replay >= 0 ||
    followFinish ||
    ((closing || lastCar.s > 580) && !manual && cam === 0)
      ? 1
      : cam;
  const previousPose = railPose.clone();
  const shown = {
    position: camera.position.clone(),
    pose: camera.quaternion.clone(),
    fov: camera.fov,
    zoom: camera.zoom,
  };
  const focus = states[watched];
  ranked.forEach((c, i) => {
    const state = states[c.i];
    // For the photo, slide the frozen pair back together until the first nose
    // touches the line. Their true separation is untouched.
    const back = stage === "photo" ? states[ranked[1].i].s + 1.17 - 900 : 0;
    pose(c.model, state.s - back, state.x);
    const curvature =
      point(state.s + 1, state.x).x +
      point(state.s - 1, state.x).x -
      2 * point(state.s, state.x).x;
    const behindGap = i === 0 ? state.s - states[ranked[1].i].s : 99;
    const beat = (time + c.i) % 3.4;
    const glance =
      behindGap < 8 && beat < 0.8 && !state.place && !stage
        ? 1.5 * Math.sin((beat / 0.8) * Math.PI)
        : stage === "peril" && i === 2
          ? 0.5 * Math.sin(time * 6)
          : stage === "reveal" && i === 2
            ? 0.3 * Math.sin((7 - wait) * 5) * Math.exp((wait - 7) * 0.5)
            : 0;
    const leading = i === 0 && behindGap < 14;
    c.model.express(
      stage === "photo"
        ? "panic"
        : stage === "reveal"
          ? i === 2
            ? "cry"
            : "happy"
          : i === 2 && lastCar.s > 45 && !stage
            ? "panic"
            : stage === "peril" && i === 2
              ? "panic"
              : stage === "intro" || state.place
                ? "happy"
                : leading
                  ? "smug"
                  : "calm",
    );
    const mood =
      stage === "peril" && i === 2
        ? 0.55 + 0.45 * Math.sin(time * 13)
        : time - picked < 1.3 && prediction.pick === c.i && !wait
          ? 1
          : stage === "reveal" && i === 2
            ? -Math.min(1, (7 - wait) * 1.6)
            : state.place && i < 2 && stage !== "photo"
              ? replay >= 0
                ? 1
                : Math.min(
                    1,
                    (time - c.finishTime + (wait > 0 ? 7 - wait : 0)) * 4,
                  )
              : stage === "intro" && time < 1.7
                ? Math.max(0, Math.sin(time * 4.2 - c.i * 0.9)) * 0.9
                : 0;
    c.model.animate(
      state.s,
      state.v,
      curvature,
      state.steering,
      view === 2 && c.i === focusId && !stage,
      state.motion,
      mood,
      glance,
    );
    c.button.style.order = String(i);
    c.button.classList.toggle("lot", i === 2 && lastCar.s > 45);
    c.button.classList.toggle("active", c.i === watched);
    const branch = splitAt(state.s, forks);
    const label = branch
      ? branch.fast * state.x > 0
        ? tr(" ︽高速")
        : tr(" ◇穩定")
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
    const ahead = states[ranked[Math.max(0, i - 1)].i];
    // Every row shows the interval to the rider directly ahead.
    const behind = Math.max(0, Math.min(900, ahead.s) - state.s);
    const delta = state.place
      ? state.place === 1
        ? tr("冠軍")
        : tr`+${(c.finishTime - ranked[0].finishTime).toFixed(3)} 秒`
      : i === 0
        ? tr("領先")
        : behind < 0.05
          ? ahead.place
            ? tr("即將衝線")
            : tr("並駕齊驅")
          : interval(
              behind.toFixed(behind < 10 ? 1 : 0),
              !!ahead.place,
              i === 2 && lastCar.s > 45,
            );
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
  // Looking back uphill needs the scenery behind the riders as well.
  lightAt(
    ["reveal", "peril", "photo"].includes(stage)
      ? s - 90
      : stage === "intro"
        ? 0
        : s,
  );
  camera.position.copy(point(s - [5.1, 10, 0.18][view], x));
  if (view === 1) {
    const spread = gap(s + 5, forks) / 6.5;
    camera.position.y += spread * (camera.aspect < 1 ? 10 : 3.5);
    camera.position.z += spread * (camera.aspect < 1 ? 10 : 0);
  }
  camera.position.y += [1.6, 4.35, 1.34][view];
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
  railPose.copy(camera.quaternion);
  previousView = stage ? -1 : view;
  if (stage) {
    const clock = stage === "intro" ? time : 7 - wait - (photo ? 1.2 : 0);
    const drawn = states[ranked[2].i];
    if (stage === "intro") {
      const mid = (states[0].s + states[1].s + states[2].s) / 3;
      camera.position.copy(point(mid + 6.6 - clock * 0.5, 1.9 - clock * 1.5));
      camera.position.y += 1.25 + clock * 0.12;
      const face = point(mid, 0);
      face.y += 0.95;
      camera.lookAt(face);
    } else if (stage === "photo") {
      // Side-on at the line, from whichever wall is farther from both noses.
      const rival = states[ranked[1].i];
      const wall = drawn.x + rival.x > 0 ? -1 : 1;
      // The lens sits exactly in the plane of the line, so the judging line
      // drawn down the centre of the overlay is that plane.
      camera.position.copy(point(900, wall * 4.4));
      camera.position.y += 3.9;
      const line = point(900, (drawn.x + rival.x) / 2);
      line.y += 0.5;
      camera.lookAt(line);
    } else if (stage === "peril") {
      camera.position.copy(point(drawn.s + 4.7, drawn.x * 0.6 + flank * 1.5));
      camera.position.y += 1.05;
      const face = point(drawn.s, drawn.x);
      face.y += 0.95;
      camera.lookAt(face);
      camera.rotateZ(flank * 0.085);
    } else {
      // Pick the clear side once, so no other cart blocks the drawn rider.
      if (previousStage !== stage) {
        const clear = (x: number) =>
          Math.min(
            ...states.map((o) =>
              o === drawn
                ? 9
                : Math.hypot(o.s - drawn.s - 3.4, o.x - drawn.x - x),
            ),
          );
        revealSide = clear(1.7) > clear(-1.7) ? 1 : -1;
      }
      const reach = 4.5 - 0.8 * Math.min(1, clock / 5);
      camera.position.copy(point(drawn.s + reach, drawn.x + revealSide * 1.7));
      camera.position.y = point(drawn.s).y + 0.95;
      const face = point(drawn.s, drawn.x);
      face.y += 0.86;
      // Leave the left of a wide frame to the standings.
      if (camera.aspect > 1.2) {
        const across = face.clone().sub(camera.position).setY(0).normalize();
        face.add(new Vector3(across.z, 0, -across.x).multiplyScalar(1.15));
      }
      camera.lookAt(face);
    }
  }
  // Glide between the director's own shots. A small hop reads as a glitch.
  const rail = view === 1 ? -1 : watched;
  const smooth = !stage && !previousStage && replay < 0 && !stopped;
  if (!smooth || cam !== glide.cam || time < glide.time) glide.left = 0;
  else if (rail !== glide.rail && !manual && cam === 0) {
    // The old shot keeps rolling with the race while it fades out.
    const roll = focus.v * elapsed;
    const from = shown.position.clone();
    from.z += point(s + roll).z - point(s).z;
    from.y += point(s + roll).y - point(s).y;
    glide.offset.copy(from.sub(camera.position));
    glide.turn.copy(camera.quaternion).invert().multiply(shown.pose);
    glide.fov = shown.fov;
    glide.zoom = shown.zoom;
    glide.left = glide.offset.length() < 60 ? 1 : 0;
  }
  Object.assign(glide, { rail, cam, time });
  glide.left = Math.max(0, glide.left - elapsed / 1.4);
  const hold = glide.left * glide.left * (3 - 2 * glide.left);
  camera.position.addScaledVector(glide.offset, hold);
  // Rise over the riders when dropping back, never through them.
  if (view === 0) camera.position.y += 10 * hold * (1 - hold);
  camera.quaternion.multiply(new Quaternion().slerp(glide.turn, hold));
  if (stage === "reveal" && previousStage !== stage) clearEffects();
  if (stage === "peril" && previousStage !== stage)
    shout(
      lastCar.s > 780
        ? tr`${nameOf(ranked[2].i)} 放棄治療`
        : tr`${nameOf(ranked[2].i)} 慌了！`,
      colors[ranked[2].i],
      1.8,
      last,
      ranked[2].i,
      1,
      plea(ranked[2].i, lastCar.s > 780),
    );
  if (stage === "peril") clearCones(lastCar.s - 1, lastCar.s + 7);
  else clearCones();
  if (hud.classList.contains("intro") !== (stage === "intro"))
    hud.classList.toggle("intro", stage === "intro");
  previousStage = stage;
  kick +=
    ((boosts[watched] > 0.2 ? 7 : 0) - kick) * (1 - Math.exp(-elapsed * 6));
  camera.fov =
    (stage === "intro"
      ? 50
      : stage === "photo"
        ? 56 +
          7 *
            Math.max(
              0,
              Math.abs(states[ranked[2].i].x - states[ranked[1].i].x) - 1.8,
            )
        : stage === "reveal" || stage === "peril"
          ? 46
          : view === 1
            ? 73
            : 54 + focus.v * 1.16 + kick) + (innerWidth < innerHeight ? 15 : 0);
  camera.fov += (glide.fov - camera.fov) * hold;
  camera.zoom = 1;
  // The broadcast rail never looks at anything close. A far near plane keeps
  // gate legs and spectators from slicing across the lens as it passes.
  camera.near = view === 1 && !stage && !hold ? 2.4 : 0.08;
  // A chasing rider can pass straight through the chase camera. Skip it then.
  for (const c of cars)
    c.model.visible =
      stage !== "" ||
      view !== 0 ||
      c.i === watched ||
      c.model.position.distanceTo(camera.position) > 4.6;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (view === 1 && !stage) {
    // Keep the outside riders inside the portrait frame when the route widens.
    const margin = Math.max(0.58, 1 - 88 / innerWidth);
    // Close in on the final pair over the last seventy metres.
    const push =
      closing && !second.place && !wait && replay < 0
        ? Math.min(1, Math.max(0, (lastCar.s - 815) / 45))
        : 0;
    const extent = Math.max(
      margin * (1 - 0.36 * push),
      ...(push ? [ranked[1], ranked[2]] : cars).map((c) => {
        const p = c.model.position.clone();
        p.y += 0.85;
        p.project(camera);
        return Math.max(Math.abs(p.x), (Math.abs(p.y) * margin) / 0.68);
      }),
    );
    camera.zoom = Math.max(0.57, margin / extent);
    camera.zoom += (glide.zoom - camera.zoom) * hold;
    camera.updateProjectionMatrix();
  }
  const taken: { x: number; y: number; half: number }[] = [];
  for (const c of ranked.slice().reverse()) {
    const p = c.model.position.clone();
    p.y += 2.02;
    p.project(camera);
    const boosting = wakes[c.i].cooldown > 4.2;
    const status =
      !draftEnabled ||
      replay >= 0 ||
      states[c.i].place ||
      !(boosting || (manual && c.i === focusId))
        ? ""
        : draftLabel(wakes[c.i]);
    // Reserve the CSS width without forcing a layout read for each car.
    const half = status ? 100 : 60;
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
    const hideTag =
      (view === 2 && c.i === focusId && !stage) ||
      (!result.hidden &&
        stage !== "photo" &&
        !(stage === "reveal" && photo && c === ranked[1])) ||
      (!pickPanel.hidden &&
        hudWidth > 900 &&
        top < 330 &&
        Math.abs(left - hudWidth / 2) < 290 + half) ||
      !c.model.visible ||
      Math.abs(p.z) > 1 ||
      top < 80 ||
      anchor < 0 ||
      anchor > hudWidth ||
      (hudWidth > 900 && left - half < 250 && top < 215) ||
      states[c.i].s - s > 55;
    if (c.tag.hidden !== hideTag) c.tag.hidden = hideTag;
    if (hideTag) continue;
    taken.push({ x: left, y: top, half });
    c.tag.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0) translate(-50%,-100%)`;
    // Nobody wears the mark while the photo is still being judged.
    c.tag.classList.toggle(
      "lot",
      c === ranked[2] && lastCar.s > 45 && stage !== "photo",
    );
    c.tag.classList.toggle("boost", !!status);
    c.tag.classList.toggle("mine", prediction.pick === c.i);
    const tagText =
      (stage === "reveal"
        ? tr("逃過一劫")
        : (prediction.pick === c.i ? "★ " : "") + nameOf(c.i)) +
      (status ? " · " + status : "");
    if (c.tag.textContent !== tagText) c.tag.textContent = tagText;
  }

  if (followFinish && !wait) {
    showEvent(tr("末位追蹤") + " · " + nameOf(watched));
  } else if (
    (!closing || view !== 1) &&
    ui("event").textContent?.startsWith(tr("末位追蹤") + " · ")
  ) {
    ui("event").textContent = "";
  } else if (draftEnabled && replay < 0 && !wait && time > flash) {
    const msg = focus.place
      ? ""
      : (manual && draftLabel(wakes[focusId], true)) ||
        (time > 9 && !peeking && ranked[2].i !== focusId && separation > 1
          ? tr`${nameOf(ranked[2].i)}墊底 · 差 ${Math.round(separation)} m`
          : "");
    if (!closing || view !== 1) showEvent(msg);
  }
  if (closing && !wait && replay < 0 && !followFinish && view === 1) {
    const finishMessage = second.place
      ? tr`中籤倒數 · ${nameOf(ranked[2].i)} 還有 ${Math.ceil(900 - lastCar.s)} m`
      : tr`${duel
          ? separation < 2
            ? tr("並肩決勝")
            : tr("緊咬不放")
          : solo
            ? tr`${nameOf(ranked[2].i)} 獨自墊底`
            : tr("追趕中")} · 相差 ${
          separation > 0 && separation < 0.1 ? "<0.1" : separation.toFixed(1)
        } m`;
    const lead = Math.max(0, states[ranked[0].i].s - second.s);
    showEvent(
      solo && !second.place && lead < 6 && stage !== "peril"
        ? tr`冠軍之爭 ${lead.toFixed(1)} m · ${nameOf(ranked[2].i)}落單`
        : finishMessage,
    );
  }
  // The chase follows the favourite, so point at whoever is last off screen.
  const lost = cars[ranked[2].i];
  const seen = lost.model.position.clone().setY(lost.model.position.y + 0.85);
  seen.project(camera);
  const away =
    replay < 0 &&
    !wait &&
    view === 0 &&
    !stage &&
    !manual &&
    lastCar.s > 45 &&
    pickPanel.hidden &&
    alertBox.hidden &&
    (Math.abs(seen.x) > 0.97 || Math.abs(seen.y) > 1 || Math.abs(seen.z) > 1);
  if (behindChip.hidden === away) behindChip.hidden = !away;
  if (away) {
    const text = tr`${nameOf(ranked[2].i)}墊底`;
    const note = tr`離安全 ${Math.round(separation)} m`;
    if (behindChip.dataset.at !== text + note) {
      behindChip.dataset.at = text + note;
      behindChip.style.setProperty("--face", portraits[ranked[2].i][1]);
      behindChip.firstElementChild!.textContent = text;
      behindChip.lastElementChild!.textContent = note;
    }
  }
  // The final duel happens with both backs to the lens. Put the faces beside
  // the gap, and let the orange frame jump to whoever is last.
  const facing = closing && duel && !wait && replay < 0 && !stage;
  const pill = ui("event");
  const pair = [ranked[1].i, ranked[2].i].sort();
  const faces = facing ? pair.join("") + ranked[2].i : "";
  if ((pill.dataset.faces ?? "") !== faces) {
    pill.dataset.faces = faces;
    pill.classList.toggle("duel", facing);
    pill.classList.toggle("right", facing && pair[1] === ranked[2].i);
    if (facing)
      pair.forEach((i, k) =>
        pill.style.setProperty(
          k ? "--right" : "--left",
          portraits[i][i === ranked[2].i ? 1 : 0],
        ),
      );
  }
  const bigEvent = closing && !wait && replay < 0;
  if (ui("event").classList.contains("big") !== bigEvent)
    ui("event").classList.toggle("big", bigEvent);
  const idle =
    now - wakeAt > 5000 && !paused && !settings.open && ui("mix").hidden;
  if (hud.classList.contains("idle") !== idle)
    hud.classList.toggle("idle", idle);
  if (wait > 0 && replay < 0) {
    const nextup = wait < 3.2;
    if (result.classList.contains("nextup") !== nextup)
      result.classList.toggle("nextup", nextup);
    const card = ui("reveal");
    if (card.classList.contains("judge") && !judging) {
      card.classList.remove("judge");
      result.classList.remove("judge");
      card.firstElementChild!.textContent = card.dataset.verdict!;
    }
  }
  const laneWidth = ui("lane").clientWidth;
  dots.forEach((d, i) => {
    // Four-pixel steps keep the overlay from repainting every frame.
    const x = (s: number) =>
      Math.round((Math.min(1, s / 900) * laneWidth) / 4) * 4;
    const at = x(states[i].s);
    // Fan out dots that would hide each other.
    const crowdedDot = states.some(
      (o, j) => j !== i && Math.abs(x(o.s) - at) < 16,
    );
    const y = crowdedDot ? (i - 1) * 11 : 0;
    if (at * 100 + y !== d.at) {
      d.at = at * 100 + y;
      d.dot.style.transform = `translate(${at}px,${y}px)`;
    }
    const role =
      (i === ranked[2].i && lastCar.s > 45 ? "lot" : "") +
      (prediction.pick === i ? " mine" : "");
    if (d.dot.className !== role) d.dot.className = role;
  });
  // 接了聊天室，主播先押了也讓觀眾投到時間到
  const chatOpen = !!twitch && chatRound && time < prediction.seconds;
  if (twitch && chatRound && !chatCalled && time >= prediction.seconds) {
    chatCalled = true;
    const team = teamVotes.favourite();
    if (team >= 0) shout(tr`聊天室挺 ${nameOf(team)}！`, colors[team], 1.8, last, team);
  }
  const hidePicks = settings.open || !(prediction.open(time) || chatOpen) || !!wait;
  if (pickPanel.hidden !== hidePicks) pickPanel.hidden = hidePicks;
  if (!pickPanel.hidden) {
    pickPanel.classList.toggle("driving", manual);
    const secondsLeft = tr`${Math.ceil(prediction.seconds - time)} 秒`;
    if (countdown.textContent !== secondsLeft)
      countdown.textContent = secondsLeft;
    const counts = teamVotes.counts();
    picks.forEach((b, i) => {
      const name = twitch ? `${nameOf(i)} · ${counts[i]}` : nameOf(i);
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
  const distance = Math.min(progress.max, states[ranked[0].i].s);
  if (progress.value !== distance) progress.value = distance;
  const remaining = ui("remaining");
  const trailing = states[ranked[2].i];
  const line = trailing.place
    ? tr("全員完賽")
    : tr`尾車剩 ${Math.ceil(progress.max - trailing.s)} m`;
  if (remaining.textContent !== line) remaining.textContent = line;
  document.querySelector("footer nav")!.toggleAttribute("inert", replay >= 0);
  const hideDrive = settings.open || !manual || !!wait || followFinish;
  const drive = ui("drive");
  if (drive.hidden !== hideDrive) drive.hidden = hideDrive;
  ui("manual").toggleAttribute("disabled", followFinish && !wait);
  ui("cam").toggleAttribute("disabled", followFinish && !wait);
  const cameraLabel = tr(["追車視角", "轉播視角", "第一人稱"][view]);
  if (ui("cam").textContent !== cameraLabel)
    ui("cam").textContent = cameraLabel;
  if (manual)
    for (const b of driveButtons)
      b.classList.toggle("pressed", keys.has(b.dataset.key!));
  const driverLabel = manual ? tr("交回自駕") : tr("接手駕駛");
  if (ui("manual").textContent !== driverLabel)
    ui("manual").textContent = driverLabel;
  // Keep countdowns, controls and audio live without redrawing a static scene.
  const sceneTime = replay >= 0 ? time - tape.secondsFromEnd(replay) : time;
  const frozen = stopped || replay >= tape.duration;
  const key = frozen ? [round, sceneTime, view, focusId].join("/") : "";
  if (!frozen || key !== frozenFrame) {
    fly(sceneTime);
    weatherTime(sceneTime);
    dress(sceneTime, elapsed, stage);
    renderer.render(scene, camera);
    frozenFrame = key;
  }
  requestAnimationFrame(frame);
}
const railPose = new Quaternion();
const glide = {
  left: 0,
  offset: new Vector3(),
  turn: new Quaternion(),
  fov: 60,
  zoom: 1,
  rail: 0,
  cam: 0,
  time: 0,
};
function dress(sceneTime: number, elapsed: number, stage: string) {
  const running = !paused && !settings.open;
  const dt = running ? elapsed * (replay >= 0 ? 0.5 : 1) : 0;
  const states = replay >= 0 ? tape.sample(replay) : cars;
  const tail = order()[2];
  crowdAt(states[tail.i].s, last / 1000);
  danger.visible =
    stage !== "photo" &&
    replay < 0 &&
    states[tail.i].s > 45 &&
    !(manual && tail.i === focusId && cam === 2);
  if (danger.visible) {
    const p = tail.model.position;
    danger.position.set(p.x, p.y + 0.055, p.z);
    danger.quaternion.copy(tail.model.quaternion);
    const pulse = 0.5 + 0.5 * Math.sin(sceneTime * 7);
    danger.scale.setScalar(1 + 0.07 * pulse);
    (danger.material as { opacity: number }).opacity = 0.5 + 0.45 * pulse;
  }
  const mine = prediction.pick === null ? undefined : cars[prediction.pick];
  // Hopeless on the last stretch: the rain cloud finds the straggler early.
  const doomed = stage === "peril" && tail.s > 780;
  cloud.visible = stage === "reveal" || doomed;
  favourite.visible = !!mine && mine !== tail && !stage && replay < 0;
  if (mine && favourite.visible) {
    favourite.position.copy(mine.model.position);
    favourite.position.y += 0.05;
    favourite.quaternion.copy(mine.model.quaternion);
  }
  if (!dt) return;
  if (stage === "reveal" || doomed) {
    const head = tail.model.position.clone();
    cloud.position.copy(head).add(new Vector3(0, 2.38, 0));
    head.y += 1.5;
    gloom(head, dt);
    weep(
      [-0.17, 0.17].map((x) =>
        tail.model.localToWorld(new Vector3(x, 1.13, -0.62)),
      ),
      dt,
    );
  }
  for (const c of cars) {
    const state = states[c.i];
    boosts[c.i] = Math.max(0, boosts[c.i] - dt * 1.25);
    if (stage === "reveal" || stage === "photo") continue;
    const forward = point(state.s + 1, state.x)
      .sub(point(state.s, state.x))
      .normalize();
    trail(
      {
        position: c.model.position,
        forward,
        color: colors[c.i],
        speed: state.v,
        boost: replay < 0 ? boosts[c.i] : 0,
        slip: state.motion?.slip ?? 0,
        scrape:
          Math.abs(state.x) > 4.03 && !state.place ? Math.sign(state.x) : 0,
      },
      seed % 3,
      dt,
    );
    if (c.i === focusId && !stage && replay < 0 && !state.place)
      wind(camera.position, forward, state.v + (boosts[c.i] ? 5 : 0), dt);
  }
  updateEffects(dt);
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
