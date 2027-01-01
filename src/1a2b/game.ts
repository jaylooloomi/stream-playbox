import "./style.css";
import { host } from "./cat";
import { languagePicker } from "../i18n/tr";
import { localize, tr } from "./lang";
import { arrangements, nearest, codes, narrow, score } from "./rules";
import { GuessRound, parseGuess } from "./chat";
import { TwitchChat, cleanChannel, type ChatStatus } from "../ring-sort/chat";
const el = (selector: string) => document.querySelector<HTMLElement>(selector)!;
localize();
el("nav").append(languagePicker());
const act = host(el("#stage"));
const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];
let auto = true,
  round = 0,
  tries = 0,
  secret = "",
  input = "",
  finished = false,
  pool = codes,
  timer = 0;
const stage = el("section");
const rack = document.createElement("div");
rack.id = "rack";
stage.append(rack);
let bottles = false,
  confident = false,
  turn = 0,
  cooldown = 0;
let order = "";
let chatMode = false,
  chat: TwitchChat | null = null;
const votes = new GuessRound(15);
const guessed = new Set<string>();
const colors = ["#d63255", "#783ebf", "#077f95", "#c77809"];
function shelf(row: string, label: string) {
  const shelf = document.createElement("div");
  shelf.textContent = tr(label);
  for (const digit of row) {
    const bottle = document.createElement("b");
    bottle.textContent = digit;
    bottle.style.setProperty("--juice", colors[[...row].sort().indexOf(digit)]);
    shelf.append(bottle);
  }
  rack.append(shelf);
}
const recent: string[] = [];
function say(action: string, ...lines: string[]) {
  act(action);
  const bubble = el("output");
  const fresh = lines.filter((line) => !recent.includes(line));
  const line = fresh.length
    ? pick(fresh)
    : lines.reduce((a, b) =>
        recent.lastIndexOf(a) < recent.lastIndexOf(b) ? a : b,
      );
  recent.push(line);
  if (recent.length > 8) recent.shift();
  bubble.textContent = tr(line);
}
function later(fn: () => void, ms: number) {
  clearTimeout(timer);
  timer = window.setTimeout(fn, ms);
}
function render() {
  el("#code").innerHTML = Array.from(
    (bottles ? order : input).padEnd(4, "·"),
    (x) => "<div>" + x + "</div>",
  ).join("");
  el("#count").textContent = tr`${tries} 次猜測`;
}
function start() {
  clearTimeout(timer);
  for (const animation of stage.getAnimations({ subtree: true })) {
    if (animation.effect?.getTiming().iterations !== Infinity)
      animation.cancel();
  }
  stage.querySelectorAll(".confetti").forEach((dot) => dot.remove());
  rack.replaceChildren();
  bottles = auto && round % 2 === 0;
  stage.classList.toggle("bottles", bottles);
  secret = pick(codes);
  pool = codes;
  if (bottles) {
    pool = arrangements(secret);
    order = pick(pool);
    shelf(order, "喵探");
    shelf(secret, "解答");
  }
  confident = false;
  tries = 0;
  input = "";
  finished = false;
  votes.clear();
  guessed.clear();
  renderVotes();
  el("#round").textContent = "ROUND " + String(++round).padStart(2, "0");
  el("aside").textContent = tr(
    chatMode ? "● 聊天室挑戰" : bottles ? "● 換瓶挑戰" : auto ? "● 自動演出" : "● 玩家挑戰",
  );
  el("#mode").textContent = tr(auto || chatMode ? "自己玩" : "自動演出");
  el("#log").textContent = tr("還沒有線索，先猜一組吧！");
  render();
  say(
    "wink",
    ...(auto
      ? ["直覺告訴我…", "這次三回合搞定！", "讓我試試手氣～"]
      : [chatMode ? "聊天室打四個數字！" : "換你來猜，我幫你記！"]),
  );
  el("article").classList.toggle("spectate", bottles);
  el("article label").firstChild!.textContent = tr(
    bottles ? "四瓶換位 · 找出正確順序 " : "輸入四個不重複的數字 ",
  );
  if (auto) later(plan, 1300);
}
function plan() {
  turn++;
  const roll = turn > cooldown ? Math.random() : 1;
  if (roll < 0.62) cooldown = turn + 1 + Math.floor(Math.random() * 2);
  confident = pool.length > 1 && roll >= 0.46 && roll < 0.62;
  if (bottles) {
    const target = tries ? pick(nearest(pool, order)) : order;
    let reconsider = roll < 0.28;
    function move() {
      const i = [...order].findIndex((d, k) => target[k] !== d);
      if (i < 0 && !reconsider) {
        input = order;
        render();
        if (confident) say("wink", "這次絕對對！");
        later(() => press("送出"), 620);
        return;
      }
      const from = reconsider ? Math.floor(Math.random() * 4) : i;
      const to = reconsider ? (from + 1) % 4 : order.indexOf(target[i]);
      if (reconsider) say("think", "先換這兩瓶？", "等等…再試一下！");
      reconsider = false;
      const row = rack.firstElementChild!;
      const left = row.children[from],
        right = row.children[to];
      const dx =
        right.getBoundingClientRect().left - left.getBoundingClientRect().left;
      act("lift");
      for (const [node, offset, height] of [
        [left, dx, -38],
        [right, -dx, -12],
      ] as const) {
        node.animate(
          [
            "none",
            "translateY(-12px)",
            "translate(" + offset + "px," + height + "px)",
            "translateX(" + offset + "px)",
          ].map((transform) => ({ transform })),
          { duration: 780, easing: "ease-in-out" },
        );
      }
      later(() => {
        const digits = [...order];
        [digits[from], digits[to]] = [digits[to], digits[from]];
        order = digits.join("");
        render();
        for (const d of order)
          row.append([...row.children].find((b) => b.textContent === d)!);
        act("tap");
        later(move, 250 + Math.random() * 600);
      }, 780);
    }
    say(
      roll >= 0.28 && roll < 0.46 ? "adjust" : "think",
      "紅瓶放哪裡？",
      "我想一下順序…",
      "從左邊看過去…",
    );
    later(move, 900 + Math.random() * 1100);
    return;
  }
  const guess = pick(pool);
  const error = roll < 0.28 ? Math.floor(Math.random() * 4) : -1;
  let corrected = false,
    rethink = roll >= 0.28 && roll < 0.46;
  function type() {
    if (input.length === error && !corrected) {
      corrected = true;
      press(pick([..."0123456789"].filter((x) => !guess.includes(x))));
      later(() => {
        say("oops", "啊！按歪了！", "等等，手滑啦！", "這隻爪子不聽話…");
        later(() => {
          press("⌫");
          say("wink", "當作沒看到喔～", "重來重來！");
          later(type, 780);
        }, 900);
      }, 360);
    } else if (input.length === 4 && rethink) {
      rethink = false;
      say("adjust", "最後一個…再想想！");
      later(() => {
        press("⌫");
        later(type, 1200);
      }, 650);
    } else if (input.length === 4) {
      if (confident) say("wink", "這組穩了啦！");
      later(() => press("送出"), confident ? 930 : 390);
    } else {
      press(guess[input.length]);
      later(type, 190 + Math.random() ** 2 * 830);
    }
  }
  say(
    "think",
    ...(pool.length === 1
      ? ["只剩一種可能！"]
      : ["把位置換一下…", "嗯…會是這組嗎？", "先試試這幾個！", "讓我算一下…"]),
  );
  later(type, 550 + Math.random() * 950);
}
function press(x: string) {
  if (finished) return;
  const key = buttons.find((b) => b.dataset.key === x);
  key?.classList.add("hit");
  setTimeout(() => key?.classList.remove("hit"), 180);
  if (x === "⌫") {
    input = input.slice(0, -1);
    act("tap");
  } else if (x === "送出") {
    if (input.length !== 4) return say("oops", "需要四個數字喔！");
    if (chatMode) {
      // 主播自己送出的也算猜過；畫面上這輪的票作廢，重新投
      guessed.add(input);
      votes.clear();
      renderVotes();
    }
    const { a, b } = score(secret, input);
    if (!tries++) el("#log").textContent = "";
    el("#log").insertAdjacentHTML(
      "afterbegin",
      "<p><small>#" +
        tries +
        "</small><b>" +
        input +
        "</b><span>" +
        a +
        "A</span><em>" +
        b +
        "B</em></p>",
    );
    el("#log").scrollTop = 0;
    const surprise = pool.length > 1;
    pool = narrow(pool, input, a, b);
    if (a === 4) {
      finished = true;
      if (surprise) say("win", "咦？！真的中了！", "居然猜對了！");
      else
        say("win", tr`猜中了！第 ${tries} 次破案！`, "4A！今天也很聰明！");
      later(() => {
        for (let i = 0; i < 55; i++) {
          const dot = document.createElement("div");
          dot.className = "confetti";
          dot.style.cssText =
            "position:absolute;top:-20px;width:10px;height:16px;left:" +
            Math.random() * 100 +
            "%;background:" +
            pick(["#ff7898", "#8774ff", "#ffd345", "#fff"]);
          el("section").append(dot);
          dot.animate(
            [
              { transform: "translateY(0)" },
              { transform: "translateY(650px) rotate(720deg)" },
            ],
            {
              duration: 1800 + Math.random() * 1700,
              delay: Math.random() * 500,
            },
          ).onfinish = () => dot.remove();
        }
        if (auto || chatMode) later(start, chatMode ? 8000 : 4200);
      }, 520);
    } else {
      if (a === 3 || (a === 2 && b === 2))
        say(
          "oops",
          a === 3
            ? "就差一個啊！"
            : pick(["只差兩個互換！", "哎呀，兩個反了！", "再換一對就好…"]),
        );
      else if (confident) say("oops", "剛剛太有自信了…", "我收回那句話！");
      else if (!a && !b) say("oops", "全錯？！", "一個都沒有喵…");
      else if (a >= 2) say("wink", "快了快了！", "這局有希望！");
      else if (bottles)
        say(
          "think",
          a ? "有一瓶對了！" : "四瓶都要挪…",
          tr`還有 ${pool.length} 種排法`,
        );
      else if (a + b === 4) say("oops", "全都在！順序錯了！");
      else say("think", tr`還有 ${pool.length} 種可能…`, tr`${b} 個要換位置…`);
      input = "";
      if (auto) later(plan, 1700 + Math.random() * 1000);
    }
  } else {
    if (input.includes(x)) return say("oops", "數字不能重複喔！");
    if (input.length === 4) return say("think", "按送出看看吧！");
    input += x;
    act("tap");
    if (!auto)
      el("output").textContent =
        input.length === 4
          ? tr("準備揭曉！")
          : tr`還差 ${4 - input.length} 個…`;
  }
  render();
}
const buttons = [..."1234567890", "⌫", "送出"].map((x) => {
  const b = document.createElement("button");
  b.dataset.key = x;
  b.textContent = tr(x);
  b.onclick = () => {
    if (!auto) press(x);
  };
  el("#keys").append(b);
  return b;
});
el("#mode").onclick = () => {
  leaveChat();
  auto = !auto;
  start();
};
el("#next").onclick = start;
const toggle = () => document.body.classList.toggle("clean");
el("#hide").onclick = toggle;
if (new URLSearchParams(location.search).get("clean") === "1") toggle();
window.onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
  if (e.key.toLowerCase() === "h") toggle();
  if (!auto && /^(\d|Enter|Backspace)$/.test(e.key)) {
    e.preventDefault();
    press(e.key === "Enter" ? "送出" : e.key === "Backspace" ? "⌫" : e.key);
  }
};
const channelInput = el("#channel") as HTMLInputElement;
function renderVotes() {
  const rows = votes.tally().slice(0, 3);
  el("#tally").replaceChildren(
    ...rows.map(({ guess, votes: n }) => {
      const li = document.createElement("li");
      const code = document.createElement("b");
      code.textContent = guess;
      li.append(code, tr`${n} 票`);
      return li;
    }),
  );
  el("#vote-state").textContent = !chat
    ? tr("輸入頻道名稱後按連線")
    : votes.voters
      ? tr`${Math.ceil(votes.remaining)} 秒後送出票最多的一組`
      : tr("在聊天室打四個不重複的數字，例如 1234");
  el("#connect").textContent = tr(chat ? "中斷" : "連線");
}
function chatStatus(s: ChatStatus) {
  el("#chat-state").textContent = tr(
    s === "online" ? "已連線" : s === "connecting" ? "連線中…" : "斷線，重試中…",
  );
}
function disconnect() {
  chat?.close();
  chat = null;
  votes.clear();
  el("#chat-state").textContent = "";
}
function connect() {
  const channel = cleanChannel(channelInput.value);
  if (!channel) {
    el("#chat-state").textContent = tr("頻道名稱是 3～25 個英文、數字或底線");
    return;
  }
  chat = new TwitchChat(
    channel,
    ({ user, text }) => {
      const guess = parseGuess(text);
      // 猜過的組合不收，免得浪費一回合
      if (!guess || finished || guessed.has(guess)) return;
      votes.cast(user, guess);
      renderVotes();
    },
    chatStatus,
  );
  renderVotes();
}
function enterChat() {
  chatMode = true;
  auto = false;
  document.body.classList.add("chatting");
  start();
}
function leaveChat() {
  if (!chatMode) return;
  disconnect();
  chatMode = false;
  auto = true; // 呼叫端接著切換，回到「自己玩」
  document.body.classList.remove("chatting");
}
el("#chat").onclick = () => {
  if (chatMode) {
    leaveChat();
    start();
  } else enterChat();
};
el("#chat-form").onsubmit = (e) => {
  e.preventDefault();
  if (chat) disconnect();
  else connect();
  renderVotes();
};
setInterval(() => {
  const guess = votes.tick(0.25);
  if (guess && !finished) {
    guessed.add(guess);
    input = guess;
    render();
    press("送出");
  }
  if (chat) renderVotes();
}, 250);

const asked = new URLSearchParams(location.search).get("chat");
if (asked) {
  channelInput.value = asked;
  enterChat();
  connect();
} else start();
