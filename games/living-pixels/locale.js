const languages = ["zh-TW", "en", "ja", "ko"];
let index = 0;
try {
  index = Math.max(0, languages.indexOf(localStorage.getItem("pawty_portal_locale")));
} catch {
  // No saved preference outside the portal or when storage is unavailable.
}
export const locale = languages[index];
export function t(zh, en, ja, ko) {
  return [zh, en, ja, ko][index] ?? zh;
}

export function localizeTour() {
  document.querySelector("#shootingStar small").textContent = matchMedia("(pointer: coarse)").matches
    ? t("點我接住", "Tap me", "タップ", "터치")
    : t("接住我 · F", "Catch · F", "キャッチ · F", "잡기 · F");
  if (!index) return;
  const $ = (selector) => document.querySelector(selector);
  const labels = {
    "#recoverTitle": ["Restoring the harbor", "港を復元中", "항구 복구 중"],
    "#recover p": ["Your tour will resume here when the picture returns.", "画面が戻るとここから再開します。", "화면이 복구되면 여기서 다시 시작해요."],
    "#returnJournal": ["Back to album", "夜景帳へ", "야경첩으로"],
    "#mapPage > p:first-child": ["Choose a light or landmark to walk there via the bridges.", "灯りや目的地を選ぶと自動で橋を渡って向かいます。", "등불이나 명소를 누르면 다리를 건너 찾아가요."],
    ".legend span:first-child": ["○ Unlit", "○ 未点灯", "○ 꺼짐"],
    ".legend span:nth-child(2)": ["✓ Lit", "✓ 点灯済み", "✓ 켜짐"],
    ".legend span:last-child": ["◆ You", "◆ 現在地", "◆ 내 위치"],
    "#mixClose": ["Close", "閉じる", "닫기"],
    "#track option": ["Auto", "自動選曲", "자동 선곡"],
    "#now": ["Choose music or turn it on", "選曲または再生", "선곡하거나 음악을 켜세요"],
    "#sound": ["SFX off", "効果音オフ", "효과음 끔"],
    "#fxHelp": ["Steps, actions and wind", "足音、動作と風", "발걸음, 행동, 바람"],
    "#toLobby span": ["Lobby", "ロビー", "로비"],
    "#done": ["Done", "完了", "완료"],
    "#home": ["My harbor", "自分の港へ", "내 항구로"],
    "#editor section p": ["Tap a circle or use arrows. Gold marks your spot.", "円をタップ、または矢印キーで選択。金色が現在地です。", "원을 누르거나 방향키로 선택하세요. 금색이 현재 위치예요."],
    "#slot": ["Next", "次のマス", "다음 칸"],
    "#erase": ["Clear", "撤去", "지우기"],
    "#undo": ["Undo", "戻す", "실행 취소"],
  };
  for (const [selector, values] of Object.entries(labels))
    $(selector).textContent = values[index - 1];
  $("#musicLevel").previousSibling.textContent = t("", "Music", "音楽", "음악");
  $("#waterLevel").previousSibling.textContent = t("", "River", "川の音", "강물");
  $("#fxLevel").previousSibling.textContent = t("", "SFX", "効果音", "효과음");
  $("#track").ariaLabel = t("", "Track", "選曲", "선곡");
  $("#chart").ariaLabel = t("", "Destination", "行き先", "목적지");
  $("#marker").ariaLabel = t("", "You", "現在地", "내 위치");
  $("#west").ariaLabel = t("", "Previous area", "前の区画", "이전 구역");
  $("#east").ariaLabel = t("", "Next area", "次の区画", "다음 구역");
  $("#item").ariaLabel = t("", "Decor", "飾り", "장식");
  document.documentElement.lang = locale;
  document.title = $(".brand b").textContent =
    t("字海夜航", "Glyph Harbor", "文字の港", "글자 항구");
  $(".brand small").hidden = locale === "en";
  $("#toLobby").ariaLabel = $("#toLobby").title = t("回大廳", "Lobby", "ロビー", "로비");
  $(".mapLabel").textContent = t("地圖", "Map", "地図", "지도");
  $("#mapOpen").ariaLabel = t("地圖", "Map and lights", "地図と灯り", "지도와 등불");
  $("#options").ariaLabel = t("設定與玩法", "Guide and settings", "遊び方と設定", "도움말과 설정");
  $("#shootingStar").ariaLabel = t("接住流星，或按 F", "Catch the star or press F", "流れ星をタップ、または F キー", "별똥별을 누르거나 F 키로 잡기");
  $("#seed").ariaLabel = t("選擇樹種", "Choose a tree", "木を選ぶ", "나무 선택");
  $("#zoom").textContent = t("放大字元", "Zoom", "拡大", "확대");
  $("#music").textContent = t("♫ 配樂關", "♫ Off", "♫ オフ", "♫ 끔");
  $("#mixOpen").textContent = t("選曲", "Mix", "選曲", "선곡");
  $("#mixOpen").ariaLabel = t("選曲與音量", "Tracks and volume", "選曲と音量", "선곡과 음량");
  $(".tools").ariaLabel = t("港口活動", "Harbor activities", "港の遊び", "항구 활동");

  $("#guide").ariaLabel = t("", "Harbor guide", "港の案内", "항구 안내");
  $("#closeGuide").ariaLabel = t("", "Close", "閉じる", "닫기");
  $("#mapTab").textContent = t("", "Map", "地図", "지도");
  $("#tipsTab").textContent = t("", "Guide", "遊び方", "도움말");
  $("#tipsPage h3").textContent = t("", "Tonight at the harbor", "今夜の港", "오늘 밤 항구에서");
  $("#watch").textContent = t("", "Tour without UI", "画面を隠して散策", "화면 표시 없이 산책");
  $("#next").textContent = t("", "Next night", "次の夜へ", "다음 밤");
  $("#share").textContent = t("", "Copy map", "地図をコピー", "지도 복사");
  $("#motionHelp").textContent = t("", "Stops auto zoom and particles. Shows a still finale.", "自動ズームと粒子を止め、終幕を静止画にします。", "자동 확대와 입자 효과를 끄고 정지된 결말을 보여 줘요.");
  $("#tipsPage > small:last-child").textContent = t("", "Map links include decor and trees. A new night resets trees and lights.", "地図リンクには飾りと木が含まれます。次の夜には木と灯りがリセットされます。", "지도 링크에는 장식과 나무가 포함돼요. 다음 밤에는 나무와 등불이 초기화돼요.");
  const tips = [
    [t("", "Watch", "観賞", "감상"), t("", "Start a tour below. H toggles the interface. Tap once to show it, then tap the ground to walk. Arrow keys take over and show directions.", "下のボタンで自動散策。H で表示を切り替えます。タップで表示を戻し、地面をタップして歩けます。矢印キーでも操作に移り、道案内が表示されます。", "아래에서 산책을 시작하세요. H로 화면 표시를 바꿔요. 한 번 눌러 메뉴를 표시하고 바닥을 눌러 걸어요. 방향키로 직접 움직이면 길 안내가 표시돼요.")],
    [t("", "Catch a star", "流れ星", "별똥별"), t("", "Tap the star or press F for a nine-second trail. Missing it costs nothing.", "星をタップするか F キーで、9秒間星がついてきます。逃しても大丈夫。", "별을 누르거나 F 키를 누르면 9초간 별빛이 따라와요. 놓쳐도 괜찮아요.")],
    [t("", "Collect shows", "夜景を集める", "야경 수집"), t("", "Walk with WASD or tap. Plant on shore before the sixth light. The last tree left decides the show. Choose a different species nearby to swap or the same one to remove.", "タップか WASD で移動。六つ目の灯りがともる前に岸に植えましょう。最後に植えて残った木で夜景が決まります。木のそばで別種を選ぶと植替え、同種なら撤去できます。", "바닥을 누르거나 WASD로 이동하세요. 여섯 번째 불이 켜지기 전에 강가에 심은 마지막 나무가 결말을 정해요. 근처에서 다른 종류로 바꾸거나 같은 종류를 골라 뽑을 수 있어요.")],
    [t("", "Cat", "猫探し", "고양이"), t("", "Find the cat at a landmark. Walk home together or start a tour to guide it back.", "目印を頼りに猫を探し、一緒に帰るか自動散策で送ってあげましょう。", "명소에서 고양이를 찾고 함께 걷거나 자동 산책으로 데려다주세요.")],
    [t("", "Decor", "飾る", "꾸미기"), t("", "Place both requested objects side by side in one row, then visit the neighbor.", "住民の希望する二つの飾りを同じ列に並べて会いに行きましょう。", "주민이 원하는 두 물건을 같은 줄에 나란히 놓고 찾아가세요.")],
  ];
  document.querySelectorAll("#tipsPage > p").forEach((node, i) => {
    const heading = document.createElement("strong");
    heading.textContent = tips[i][0];
    node.replaceChildren(heading, " " + tips[i][1]);
  });
}
