import { locale, LOCALES } from "../i18n/tr";
import { tr } from "./lang";
import { coaching, type Summit } from "./summit";
const index = LOCALES.indexOf(locale);
/** For the few lines whose wording has no one-to-one Chinese source. */
export const word = (zh: string, en: string, ja: string, ko: string) =>
  [zh, en, ja, ko][index];
export const bellText = {
  open: tr("敲鈴挑戰"),
  guide: tr("光圈變金色時，點山頂的鈴或按空白鍵！"),
  wait: tr("等金圈"),
  now: tr("現在敲！"),
  key: tr(" · 空白鍵"),
  again: tr("再挑戰"),
  mute: tr("靜音中"),
  on: tr("聲音開"),
  final: tr("最後一鈴"),
  rising: tr("加速"),
  streak: tr("連擊"),
  points: tr("分"),
  high: tr("最高"),
  rescue: tr("下一鈴接回來"),
  perfect: tr("完美"),
  early: tr("偏早"),
  late: tr("偏晚"),
  miss: tr("錯過了"),
};
export function setupBell() {
  const txt = (selector: string, value: string) => {
    document.querySelector(selector)!.textContent = value;
  };
  txt("#start span", bellText.open);
  txt(
    "#strike",
    navigator.maxTouchPoints > 0
      ? tr("點我敲鈴")
      : tr("敲鈴 · 空白鍵"),
  );
  txt("#pass", tr("換人對戰"));
  txt("#exit", tr("沙盒"));
  const button = document.querySelector<HTMLElement>("#bellTarget")!;
  button.dataset.wait = bellText.wait;
  button.dataset.now = bellText.now;
  button.ariaLabel = tr("敲山頂的鈴");
  // Other languages read "Summits 000", without a counter after the number.
  if (index > 0) document.querySelector(".record")!.lastChild!.textContent = "";
}
export function tip(s: Summit) {
  if (index === 0) return coaching(s.history);
  const mistakes = s.history.filter((x) => x.zone !== "perfect");
  if (!mistakes.length)
    return word(
      "",
      "Repeat that rhythm on the final bell.",
      "最後のベルまで今のリズムで。",
      "마지막 종까지 이 리듬을 유지하세요.",
    );
  const early = mistakes.filter(
    (x) => x.offset !== null && x.offset > 0,
  ).length;
  const late = mistakes.filter((x) => x.offset !== null && x.offset < 0).length;
  if (mistakes.length - early - late >= Math.max(early, late))
    return word(
      "",
      "Tap when the ring turns gold.",
      "金色になった瞬間にタップ。",
      "금빛이 되는 순간 누르세요.",
    );
  return early > late
    ? word(
        "",
        "Wait for the center of the gold bar.",
        "金色の中央まで待とう。",
        "금색 막대 중앙까지 기다리세요.",
      )
    : word(
        "",
        "Tap as the marker enters gold.",
        "金色に入ったらすぐタップ。",
        "금색에 들어가자마자 누르세요.",
      );
}
