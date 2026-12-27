import { coaching, type Summit } from "./summit";
const requested = new URLSearchParams(globalThis.location?.search)
  .get("lang")
  ?.toLowerCase()
  .split("-")[0];
const index = ["zh", "en", "ja", "ko"].indexOf(requested ?? "zh");
export const word = (zh: string, en: string, ja: string, ko: string) =>
  [zh, en, ja, ko][Math.max(0, index)];
export const bellText = {
  open: word("敲鈴挑戰", "Bell run", "ベル挑戦", "종 치기"),
  guide: word(
    "光圈變金色時，點山頂的鈴或按空白鍵！",
    "Ring on gold · tap or Space",
    "金色になったらタップかスペース",
    "금빛일 때 터치 또는 스페이스",
  ),
  wait: word("等金圈", "Wait for gold", "金色を待つ", "금빛 대기"),
  now: word("現在敲！", "Ring!", "今！", "지금!"),
  key: word(" · 空白鍵", " · Space", " · スペース", " · 스페이스"),
  again: word("再挑戰", "Retry", "もう一度", "다시"),
  mute: word("靜音中", "Muted", "消音中", "음소거"),
  on: word("聲音開", "Sound", "音あり", "소리 켬"),
  final: word("最後一鈴", "Final bell", "最後のベル", "마지막 종"),
  rising: word("加速", "Faster", "加速", "가속"),
  streak: word("連擊", "combo", "コンボ", "콤보"),
  points: word("分", "pts", "点", "점"),
  high: word("最高", "Top", "最高", "최고"),
  rescue: word(
    "下一鈴接回來",
    "Catch the next bell",
    "次で立て直そう",
    "다음 종에 다시",
  ),
  perfect: word("完美", "Perfect", "ぴったり", "완벽"),
  early: word("偏早", "Early", "早め", "조금 빠름"),
  late: word("偏晚", "Late", "遅め", "조금 늦음"),
  miss: word("錯過了", "Miss", "ミス", "놓침"),
};
export function setupBell() {
  document.documentElement.lang = word("zh-Hant", "en", "ja", "ko");
  const txt = (selector: string, value: string) => {
    document.querySelector(selector)!.textContent = value;
  };
  txt("#start span", bellText.open);
  txt(
    "#strike",
    navigator.maxTouchPoints > 0
      ? word("點我敲鈴", "Tap to ring", "タップで鳴らす", "눌러서 울리기")
      : word(
          "敲鈴 · 空白鍵",
          "Ring · Space",
          "鳴らす · スペース",
          "종 · 스페이스",
        ),
  );
  txt("#pass", word("換人對戰", "2P", "交代", "교대"));
  txt("#exit", word("沙盒", "Exit", "戻る", "나가기"));
  const button = document.querySelector<HTMLElement>("#bellTarget")!;
  button.dataset.wait = bellText.wait;
  button.dataset.now = bellText.now;
  button.ariaLabel = word(
    "敲山頂的鈴",
    "Ring summit bell",
    "山頂のベルを鳴らす",
    "정상의 종 치기",
  );
  if (index > 0) {
    txt(
      "h1",
      word("企鵝登登隊", "Penguin Peak", "ペンギン登頂隊", "펭귄 등반대"),
    );
    const laps = document.querySelector(".record")!;
    laps.firstChild!.textContent = word("登頂 ", "Summits ", "登頂 ", "등정 ");
    laps.lastChild!.textContent = "";
    txt("#ringGuide", bellText.guide);
  }
}
export function tip(s: Summit) {
  if (index <= 0) return coaching(s.history);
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
