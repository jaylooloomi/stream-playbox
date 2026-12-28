import { spellGap, tr } from "./lang.js";
export const towers = ["鏡湖", "回音", "雙生", "時鐘", "藏星"];
const twin = [1, 0, 3, 2, 5, 4];
const previews = [
  "進塔後先按右邊，再按左邊",
  "先看兩次亮光，再照順序按",
  "進塔後找出法術的搭檔",
  "先記住法術，等金光再按",
  "比對六種法術，找出缺字",
];
const resumeTips = [
  "按箭頭左邊的字",
  "看完再按第二個字",
  "找第二個字的搭檔",
  "等金光亮起再按",
  "找這次缺少的字",
];
export function towerPreview(chamber) {
  if (!chamber || chamber.step >= 2) return "";
  return chamber.step === 1
    ? tr("第二道") + " · " + tr(resumeTips[chamber.kind])
    : tr(previews[chamber.kind]);
}
const instructions = [
  "把箭頭兩端的法術倒過來念。先按右邊的字，再按左邊的字。",
  "先看兩次亮起的字，這時不用按。等提示要求施放，再依序按下。漏看了可以等下一輪重播。",
  "找引號裡那個字的搭檔。焰和泉、日和星、森和夢各是一對。",
  "記住「準備」時的字，等金光亮起、出現「現在施放」再按。第二道要等下一次金光。",
  "把提示裡的五個字和下方六個法術比一比，按下少的那個字。第二道會換一個缺字。",
];
export function towerGuide(chamber) {
  if (!chamber || chamber.step >= 2) return "";
  const { kind, step } = chamber;
  const rule = step === 1 ? tr(resumeTips[kind]) + tr("。") + "\n" : "";
  return [
    tr`${tr(towers[kind])}塔` + " · " + tr`第 ${step + 1} 道`,
    rule + tr(instructions[kind]),
    tr("答錯會回到第一道。閱讀時已暫停計時。"),
  ].join("\n");
}
export function seal(kind, random) {
  const first = Math.floor(random() * 6);
  return puzzle(kind, first, 1 + Math.floor(random() * 5));
}
function puzzle(kind, first, gap) {
  const clues = [first, (first + gap) % 6];
  const answers =
    kind === 0
      ? [...clues].reverse()
      : kind === 2
        ? clues.map((x) => twin[x])
        : clues;
  return { kind, clues, answers, step: 0, mistakes: 0, epoch: 0, retry: 0 };
}
export function towerPuzzles(kinds, random) {
  const original = kinds.map((kind) => seal(kind, random));
  const key = ({ answers: [a, b] }) => a * 6 + b;
  // Reserve later towers' answers too. Only duplicates change and no
  // additional draws shift the seed sequence.
  const reserved = new Set(original.map(key));
  const seen = new Set();
  return original.map((item) => {
    if (!seen.has(key(item))) {
      seen.add(key(item));
      return item;
    }
    const [a, b] = item.clues;
    const gap = (b - a + 6) % 6;
    // Each rule maps the 30 ordered pairs to 30 distinct answers.
    for (let i = 1; i < 30; i++) {
      const first = (a + i) % 6;
      const nextGap = 1 + ((gap - 1 + Math.floor(i / 6)) % 5);
      const candidate = puzzle(item.kind, first, nextGap);
      if (reserved.has(key(candidate))) continue;
      reserved.add(key(candidate));
      return candidate;
    }
    throw new RangeError("No unused spell pair remains");
  });
}
export function phase(c, t) {
  if (t < c.epoch) return -1;
  const elapsed = Math.max(0, t - c.epoch);
  if (c.kind === 1) {
    const beat = elapsed % 7;
    return beat < 1.2 ? 0 : beat < 2.4 ? 1 : -1;
  }
  if (c.kind === 3) return elapsed % 3 >= 1.4 ? c.step : -1;
  return c.step;
}
export function attempt(c, id, t) {
  if (c.step === 2) return "open";
  if (t < c.epoch) return "listen";
  const active = phase(c, t);
  if (c.kind === 1 && active !== -1) return "listen";
  if (c.kind === 3 && active === -1) {
    c.retry = t + 0.65;
    return "early";
  }
  c.retry = 0;
  if (id !== c.answers[c.step]) {
    c.step = 0;
    c.mistakes++;
    c.retry = t + 0.9;
    if (c.kind === 1 || c.kind === 3) c.epoch = c.retry;
    return "miss";
  }
  c.step++;
  if (c.kind === 3) c.epoch = t;
  return c.step === 2 ? "solved" : "next";
}
export function describe(c, t, names) {
  const { kind, step, clues, answers } = c;
  const active = phase(c, t);
  if (step === 2) return tr("封印解除");
  if (t < c.epoch)
    return tr(
      kind === 1 ? "順序有誤 · 再聽一次" : "法術不符 · 從第一道開始",
    );
  if (t < c.retry && (kind !== 3 || active === -1))
    return tr(kind === 3 ? "等金光再施法" : "再試一次 · 從第一道開始");
  if (kind === 1 && active >= 0)
    return (
      tr("記住順序") +
      "　" +
      (active + 1) +
      "　✦　" +
      tr(names[clues[active]])
    );
  if (kind === 3 && active === -1)
    return tr("等待金光") + "　" + tr`準備「${tr(names[answers[step]])}」`;
  if (kind !== 3 && c.mistakes >= 2)
    return tr("提示") + "　" + tr`這次施放「${tr(names[answers[step]])}」`;
  switch (kind) {
    case 0:
      return (
        tr("倒著施放") + "　" + clues.map((i) => tr(names[i])).join(" → ")
      );
    case 1:
      return tr("照剛才順序施放") + " · " + tr`第 ${step + 1} 道`;
    case 2:
      return (
        tr("焰↔泉 日↔星 森↔夢") + "　" + tr`找「${tr(names[clues[step]])}」的搭檔`
      );
    case 3:
      return tr`✦ 現在施放「${tr(names[answers[step]])}」`;
    case 4:
      return (
        tr("缺少哪一個？") +
        "　" +
        names
          .filter((_, i) => i !== answers[step])
          .map((name) => tr(name))
          .join(spellGap)
      );
  }
}
