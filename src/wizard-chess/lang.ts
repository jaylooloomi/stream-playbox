import {
  languagePicker,
  locale,
  saveLocale,
  translator,
  type Locale,
} from '../i18n/tr';
import './language.css';

export const table = `
星夜巫師棋 · 2am Playbox|Astral Chess · 2am Playbox|星夜の魔法チェス · 2am Playbox|별밤의 마법 체스 · 2am Playbox
♞ 棋子圖鑑|♞ Pieces|♞ 駒図鑑|♞ 말 도감
⚔ 示範吃子|⚔ Attacks|⚔ 技の実演|⚔ 기술 시연
3D 棋盤初始化失敗|Could not start 3D chess|3D チェス盤の起動失敗|3D 체스판 초기화 실패
查看{1}棋子|Inspect {1}|{1}を見る|{1} 보기
星夜巫師棋|Astral Chess|星夜の魔法チェス|별밤의 마법 체스
十二式|Attacks|十二の技|기술
玩法|Rules|遊び方|규칙
棋子圖鑑|Pieces|駒図鑑|말 도감
聖殿騎士與黑曜城堡在燭光中交鋒|Ivory knight and obsidian rook clash by candlelight|燭光の中で戦う白のナイトと黒のルーク|촛불 아래 맞붙는 백기사와 흑요석 룩
鐘聲敲響，石像甦醒。|The bell tolls. Stone awakens.|鐘が鳴り、石像が目を覚ます。|종이 울리고 석상이 깨어납니다.
在魔法學院的長夜裡，指揮你的騎士將死對手。|Command your knights in a midnight duel at the academy.|真夜中の魔法学院で騎士を率いて勝利を目指そう。|한밤의 마법 학교에서 기사를 이끌고 승리하세요.
人機對戰|Vs AI|CPU戦|AI 대전
同機雙人|2 players|二人対戦|2인 대전
雙人對戰|2 players|二人対戦|2인 대전
探索十二式 ↓|Explore attacks ↓|十二の技を見る ↓|기술 둘러보기 ↓
石像十二式|Twelve strikes|石像の十二の技|석상의 열두 기술
聖殿守衛|Ivory|聖堂守衛|성전 수호대
黑曜軍團|Obsidian|黒曜軍団|흑요 군단
觀看 3D 招式 →|Watch in 3D →|3D 実演 →|3D로 보기 →
開始第一局|Your first game|初めての対局|첫 대국
01 選擇對手|01 Choose a rival|01 相手を選ぶ|01 상대 선택
挑戰電腦，或與朋友在同一台裝置輪流操作。白方先行。|Play the computer or take turns on one device. White moves first.|CPUと対戦するか、同じ端末で交互に指します。白が先手です。|컴퓨터와 대결하거나 한 기기에서 번갈아 두세요. 백이 먼저 둡니다.
02 點選棋子|02 Move a piece|02 駒を動かす|02 말 이동
點亮可走的格子，再點目的地。拖曳可旋轉視角，滾輪或雙指可縮放。|Select a piece and a highlighted square. Drag to rotate, scroll or pinch to zoom.|駒を選び、光るマスを押します。ドラッグで回転、ホイールやピンチで拡大縮小できます。|말을 고르고 표시된 칸을 누르세요. 드래그로 회전하고 휠이나 두 손가락으로 확대하세요.
03 將死國王|03 Checkmate|03 チェックメイト|03 체크메이트
讓對手的國王遭到攻擊，且無法移動、阻擋或吃掉攻擊者來解除將軍。|Attack the king so it cannot escape, block the attack or capture the attacker.|相手のキングを攻撃し、逃げる、遮る、攻撃駒を取る手段をすべて封じます。|상대 킹이 피하거나 공격을 막거나 공격한 말을 잡을 수 없게 만드세요.
進入棋局 →|Play now →|対局する →|시작하기 →
開啟魔法學院|Opening the academy|魔法学院へ|마법 학교 열기
展開星夜棋盤|Unfolding the board|盤を準備中|체스판 준비 중
喚醒石像|Awakening pieces|石像を召喚中|석상 소환 중
配置平面棋子|Placing pieces|駒を配置中|말 배치 중
點亮棋盤|Lighting the board|盤を点灯中|체스판 점등 중
棋局就緒|Ready|準備完了|준비 완료
棋局載入進度|Loading progress|読み込み進捗|로딩 진행률
兵|Pawn|ポーン|폰
城堡|Rook|ルーク|룩
主教|Bishop|ビショップ|비숍
國王|King|キング|킹
皇后|Queen|クイーン|퀸
騎士|Knight|ナイト|나이트
白|White|白|백
黑|Black|黒|흑
象牙|Ivory|白|백
黑曜|Obsidian|黒|흑
白方回合|White moves|白の手番|백 차례
黑方回合|Black moves|黒の手番|흑 차례
白方獲勝|White wins|白の勝ち|백 승리
黑方獲勝|Black wins|黒の勝ち|흑 승리
電腦思考中…|Thinking…|思考中…|생각 중…
和棋|Draw|引き分け|무승부
將死|Checkmate|メイト|체크메이트
逼和|Stalemate|ステイルメイト|스테일메이트
三次重複局面|Threefold repetition|同一局面3回|동일 국면 3회
子力不足|Insufficient material|戦力不足|기물 부족
五十回合規則|50-move rule|50手ルール|50수 규칙
將軍！請保護國王|Check!|チェック！|체크!
黑方正在施法|Black is thinking|黒が思考中|흑이 생각 중
選擇落點|Pick a square|移動先を選択|목적지 선택
點選棋子開始移動|Select a piece|駒を選択|말 선택
你執白棋，點選棋子移動|You are White. Select a piece.|あなたは白です。駒を選んでください。|백입니다. 말을 선택하세요.
在陣|Left|残り|남음
擊破|Taken|撃破|격파
✧ 尚未走棋 ✧|✧ No moves yet ✧|✧ まだ指し手なし ✧|✧ 아직 수가 없습니다 ✧
{0} 手|{0}|{0} 手|{0} 수
選擇升變棋子|Promote pawn|昇格する駒|승급할 말
招式演練|Attack demo|技の実演|기술 시연
撞擊音效 開|Sound on|効果音 オン|효과음 켜짐
撞擊音效 關|Sound off|効果音 オフ|효과음 꺼짐
▶ 繼續播放|▶ Resume|▶ 再生|▶ 계속
對弈紀錄|Move list|棋譜|기보
遊戲設定|Settings|設定|설정
切換場景|Change scene|背景変更|배경 변경
星軌天儀|Astral|星軌|별자리
雲海丹青|Mist|雲海|운해
熔火戰境|Forge|熔火|용암
選擇場景|Choose a scene|背景を選択|배경 선택
棋局工具|Tools|ツール|도구
查看黑曜軍團棋子|Inspect Obsidian|黒曜軍団を見る|흑요 군단 보기
查看聖殿守衛棋子|Inspect Ivory|聖堂守衛を見る|성전 수호대 보기
設定|Settings|設定|설정
場景|Scene|背景|배경
切換視角|Camera|視点変更|시점 변경
切換全盤視角並重設縮放｜拖曳旋轉、滾輪縮放|Switch view and reset zoom. Drag to rotate, scroll to zoom.|視点変更とズームリセット。ドラッグで回転、ホイールで拡大縮小。|시점 전환 및 확대 초기화. 드래그로 회전, 휠로 확대.
棋譜|Moves|棋譜|기보
回大廳|Lobby|ロビー|로비
3D 巫師棋盤|3D chessboard|3D チェス盤|3D 체스판
悔棋|Undo|待った|무르기
重新開局|Restart|やり直す|다시 시작
示範吃子|Attacks|技の実演|기술 시연
返回棋局|Back|対局に戻る|대국 복귀
原始設計圖|Concept art|原画|원화
原圖角度|Default|原画|기본
正面|Front|正面|정면
側面|Side|側面|측면
背面|Back|背面|후면
放大細節|Zoom|拡大|확대
全身|Full|全身|전체
左右拖曳 · 旋轉模型|Drag to rotate|ドラッグで回転|드래그로 회전
返回棋盤|Back to board|対局に戻る|체스판으로
巫師棋玩法|How to play|遊び方|게임 방법
chess.js 授權|chess.js license|chess.js ライセンス|chess.js 라이선스
王冠與聖劍|Crown and holy sword|王冠と聖剣|왕관과 성검
月冠與新月長戟|Moon crown and crescent halberd|月冠と三日月の槍斧|달 왕관과 초승달 미늘창
雙尖冠與牧杖|Mitre and crozier|司教冠と司教杖|주교관과 지팡이
馬首、長劍與鳶盾|Longsword and kite shield|長剣とカイトシールド|장검과 연 모양 방패
城垛塔盾與戰鎚|Tower shield and warhammer|大盾と戦槌|대형 방패와 전투 망치
長矛與圓盾|Spear and round shield|槍と丸盾|창과 원형 방패
日冕與黑曜巨劍|Sun crown and greatsword|日冠と大剣|태양관과 대검
日輪與雙鐮|Sun disc and twin scythes|日輪と双鎌|태양과 쌍낫
熔晶法杖|Ember staff|熔晶の杖|용암 수정 지팡이
焰鬃、長槍與日盾|Lance and sun shield|長槍と太陽の盾|기창과 태양 방패
重裝城垛與巨拳|Heavy armour and gauntlets|重装甲と巨拳|중갑과 거대 주먹
戰斧與圓盾|Axe and round shield|戦斧と丸盾|도끼와 원형 방패
王劍斷裁|Sovereign|王剣断罪|왕검 심판
月弧迴斬|Moon Arc|月弧斬|달빛 베기
聖光震波|Radiance|聖光波|성광 파동
躍步劈斬|Sky Cleave|飛翔斬|도약 베기
撼地戰鎚|Quake|地砕き|지진 강타
盾衛直刺|Spear Thrust|盾衛突き|방패 찌르기
裂焰橫掃|Flame Sweep|炎の薙ぎ払い|화염 휩쓸기
雙鐮交斬|Twin Reap|双鎌交差|쌍낫 베기
熔晶落雷|Thunderbolt|熔晶落雷|수정 낙뢰
焰鬃衝鋒|Fire Charge|炎の突撃|화염 돌진
鐵拳崩擊|Iron Fist|鉄拳崩撃|철권 강타
鉤斧劈砍|Hook Strike|鉤斧斬|갈고리 참격
白方先行。按住滑鼠左鍵左右拖曳可旋轉棋盤，上下拖曳可調整俯仰角，滾輪或雙指捏合可縮放。按相機按鈕可切換全盤斜視與俯視，並重設縮放。「示範吃子」可試玩十二種招式及開關音效，不影響棋局。點選棋子，再點光點移動或點紅圈吃子。將死對方國王即可獲勝。|White moves first. Drag to turn or tilt, scroll or pinch to zoom. The camera toggles views and resets zoom. Try any attack or change sound in Attacks without affecting your game. Select a piece, then a dot to move or a red ring to capture. Checkmate wins.|白が先手。ドラッグで視点を変え、ホイールやピンチで拡大縮小。カメラで視点と倍率をリセットできます。技の実演では対局を変えずに全12技と音を試せます。駒を選び光点で移動、赤い輪で駒を取ります。チェックメイトで勝利。|백이 먼저 둡니다. 드래그로 회전하고 휠이나 두 손가락으로 확대합니다. 카메라로 시점을 바꾸고 확대를 초기화하세요. 기술 시연에서 대국에 영향 없이 기술과 음향을 확인하세요. 말을 선택하고 빛나는 칸으로 이동하거나 빨간 원을 눌러 잡으세요. 체크메이트하면 승리합니다.
車走直線，主教走斜線，皇后兩者皆可。騎士跳日字，國王走一格。兵直行斜吃，起步可走兩格。|Rooks move straight, bishops diagonally and queens both ways. Knights jump in an L shape. Kings move one square. Pawns advance straight, up to two squares on their first move, and capture diagonally.|ルークは縦横、ビショップは斜め、クイーンは両方。ナイトはL字に跳び、キングは1マス進みます。ポーンは前進し初手だけ2マスも可能で、斜め前の駒を取ります。|룩은 직선, 비숍은 대각선, 퀸은 양쪽으로 움직입니다. 나이트는 L자로 뛰고 킹은 한 칸 이동합니다. 폰은 앞으로 이동하고 처음에는 두 칸도 가능하며 대각선으로 잡습니다.
支援王車易位、吃過路兵與升變。三次重複局面或五十回合未動兵且未吃子會自動和棋。切換模式會重新開局。|Castling, en passant and promotion are supported. Threefold repetition or 50 moves per side without a pawn move or capture draws the game. Changing modes starts a new game.|キャスリング、アンパッサン、昇格に対応。同一局面3回、または双方50手ずつポーンの移動や駒取りがないと引き分けです。モード変更で対局をやり直します。|캐슬링, 앙파상, 승급을 지원합니다. 동일 국면 3회 또는 양측 각 50수 동안 폰 이동과 포획이 없으면 무승부입니다. 모드를 바꾸면 새 대국이 시작됩니다.
`;

let current = locale;
export let { tr, localize } = translator(table, current);

// Keep the original text nodes so switching languages never re-creates the canvas,
// event handlers or the active chess.js position.
export function bindLanguage(host: Element, change: () => void) {
  const sources: (() => void)[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text,
      source = node.data;
    if (
      !/[一-鿿]/.test(source) ||
      node.parentElement?.closest('script,style,#arrival')
    )
      continue;
    sources.push(() => {
      node.data = tr(source);
    });
  }
  for (const attr of ['title', 'aria-label', 'alt']) {
    for (const element of document.body.querySelectorAll('[' + attr + ']')) {
      const source = element.getAttribute(attr)!;
      if (/[一-鿿]/.test(source))
        sources.push(() => element.setAttribute(attr, tr(source)));
    }
  }
  const button = document.createElement('label');
  button.className = 'chess-language';
  button.innerHTML =
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2 12h20M4 6.5h16M4 17.5h16"/></svg><span></span>';
  const code = button.querySelector('span')!;
  host.append(button);
  function apply(next: Locale) {
    current = next;
    ({ tr, localize } = translator(table, next));
    document.documentElement.lang = next === 'zh-TW' ? 'zh-Hant' : next;
    document.title = tr('星夜巫師棋') + ' · 2am Playbox';
    code.textContent = {
      'zh-TW': '繁中',
      en: 'EN',
      ja: '日本語',
      ko: '한국어',
    }[next];
    for (const update of sources) update();
    for (const sel of document.querySelectorAll<HTMLSelectElement>(
      '.chess-picker',
    ))
      sel.value = next;
  }
  function picker() {
    const select = languagePicker();
    select.value = current;
    select.className = 'chess-picker';
    select.onchange = () => {
      const next = select.value as Locale;
      saveLocale(next);
      const url = new URL(location.href);
      url.searchParams.set('lang', next);
      history.replaceState(null, '', url);
      apply(next);
      change();
    };
    return select;
  }
  button.append(picker());
  apply(current);
  return picker;
}
export function localizedLink(path: string) {
  const url = new URL(path, location.href);
  url.searchParams.set('lang', current);
  return url.href;
}
