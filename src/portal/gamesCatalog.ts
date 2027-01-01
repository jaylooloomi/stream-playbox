import { paperGames } from './paperCatalog';
export type PortalLocale = 'zh-TW' | 'en' | 'ja' | 'ko';

/**
 * Card sizing metadata retained for catalog compatibility.
 * Playable showcase renders in kumao.app's clean 6-column poster grid;
 * coming-soon showcase renders in a neat 3-column shelf underneath.
 */
export type PortalGameSize = 'feature' | 'half' | 'third' | 'quarter' | 'wide';

interface PortalGameBase {
  id: string;
  size: PortalGameSize;
  /** Relative path from site root, resolved with import.meta.env.BASE_URL */
  coverImage: string;
  /** 封面圖內有文字：英、日、韓改用 portal/l10n/<同名>-<語言>.jpg（scripts/portal-covers/render.py） */
  coverHasText?: boolean;
  copy: Record<PortalLocale, { title: string; description: string }>;
}

export interface PortalPlayableGame extends PortalGameBase {
  status: 'playable';
  /** Relative path from site root, resolved with import.meta.env.BASE_URL */
  route: string;
  demo?: {
    video: string;
    query: string;
    label: Record<PortalLocale, string>;
    challenge: Record<PortalLocale, string>;
    join?: { query: string; label: Record<PortalLocale, string> };
  };
  /** Optional playable scenes linked from the guide. */
  scenes?: readonly {
    image: string;
    query: string;
    label: Record<PortalLocale, string>;
  }[];
  /** Optional portrait artwork */
  coverImageTall?: string;
  /** Optional localStorage personal best key */
  bestStorageKey?: string;
  scoreUnit?: 'twd' | 'bites' | 'seconds' | 'levels' | 'points';
  copy: Record<
    PortalLocale,
    {
      title: string;
      description: string;
      playLabel: string;
      howToLabel: string;
      howToSteps: readonly string[];
      tip: string;
    }
  >;
}

/**
 * Coming-soon entries are display-only: no route, no play button, no stats.
 * They must never render as links, so keyboard and screen-reader users can tell them apart.
 */
export interface PortalComingSoonGame extends PortalGameBase {
  status: 'coming-soon';
}

export type PortalGameEntry = PortalPlayableGame | PortalComingSoonGame;

/** The cover to show in this language, relative to the site root. */
export function coverFor(game: PortalGameEntry, locale: PortalLocale): string {
  if (!game.coverHasText || locale === 'zh-TW') return game.coverImage;
  return game.coverImage.replace(/portal\/(?:thumb-)?(.+)\.jpg$/, `portal/l10n/$1-${locale}.jpg`);
}

/**
 * Handcrafted indie game catalog for 直播小遊戲 (Stream Playbox).
 * Modeled after kumao.app: concrete, warm, funny copy — zero AI hype!
 */
export const PORTAL_GAMES: readonly PortalGameEntry[] = [
  {
    id: 'wizard-chess',
    status: 'playable',
    size: 'half',
    route: 'games/wizard-chess/',
    coverImage: 'portal/thumb-wizard.webp',
    copy: {
      "zh-TW": {
        "title": "星夜巫師棋",
        "description": "在魔法學院下 3D 西洋棋。挑戰電腦或同機對戰，體驗雙方十二種武器招式。",
        "playLabel": "開始對弈",
        "howToLabel": "玩法說明",
        "howToSteps": [
          "選人機或同機雙人，白方先行。",
          "點棋子再選落點，將死對方國王。"
        ],
        "tip": "拖曳旋轉棋盤，滾輪縮放。按「示範吃子」可挑選十二種招式。"
      },
      "en": {
        "title": "Astral Chess",
        "description": "Lead ivory knights against the Obsidian Legion. Watch stone shatter with every capture.",
        "playLabel": "Play now",
        "howToLabel": "How to play",
        "howToSteps": [
          "Choose the computer or a local friend. White moves first.",
          "Pick a piece and a destination. Checkmate the opposing king."
        ],
        "tip": "Try the capture demo to see a knight strike."
      },
      "ja": {
        "title": "星夜の魔法チェス",
        "description": "象牙の騎士を率いて黒曜石の軍団に挑もう。駒を取ると石像が砕ける！",
        "playLabel": "プレイ",
        "howToLabel": "遊び方",
        "howToSteps": [
          "CPU 対戦か同じ端末での二人対戦を選択。白が先手。",
          "駒と移動先を選び、相手のキングを詰ませよう。"
        ],
        "tip": "実演ボタンで騎士の攻撃を見てみよう。"
      },
      "ko": {
        "title": "별밤의 마법 체스",
        "description": "상아 기사단을 이끌고 흑요석 군단에 맞서세요. 말을 잡으면 석상이 부서집니다.",
        "playLabel": "플레이",
        "howToLabel": "게임 방법",
        "howToSteps": [
          "컴퓨터 또는 한 기기에서 두 명이 대결합니다. 백이 먼저 둡니다.",
          "말과 이동할 칸을 선택해 상대 왕을 체크메이트하세요."
        ],
        "tip": "시연 버튼으로 기사의 공격을 확인하세요."
      }
    },
  },
  {
    id: 'fruit-slice',
    status: 'playable',
    size: 'half',
    route: 'games/fruit-slice/',
    coverImage: 'portal/thumb-fruit.jpg',
    copy: {
      'zh-TW': {
        title: '無限切水果',
        description:
          '一顆接一顆，切到天荒地老。50 種水果自動跳上砧板，切片、對半、切塊隨機來，每一顆的紋路和刀法都不一樣；手癢了就挑戰五刀，看你能不能切得剛剛好。',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '什麼都不用按，放著就會一直切下去，很適合當直播背景。',
          '按「平分挑戰」，照題目一刀切出指定比例，五刀滿分 500。',
          '在砧板上拖曳畫一條線，刀子就沿著那條線切下去，任何角度都可以。',
          '點一下後面的水果可以指定下一顆；按空白鍵換下一顆，按 H 隱藏介面。',
        ],
        tip: '直播疊圖時在網址加上 ?ui=0，畫面就只剩水果和刀。',
      },
      en: {
        title: 'Endless Fruit Slicing',
        description:
          'One fruit after another, forever. 50 kinds hop onto the board and get sliced, halved, or chopped at random, so no two rounds look the same. Then try the five-cut challenge and see how evenly you can slice.',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Do nothing and it keeps slicing. Great as a stream background.',
          'Press the yellow challenge button: one cut per fruit, match the ratio, 500 points max.',
          'Drag a line across the board and the knife cuts along it, at any angle.',
          'Click a fruit in the pile to choose the next one. Space skips ahead, H hides the controls.',
        ],
        tip: 'Streaming? Add ?ui=0 to the URL for a clean view with only fruit and knife.',
      },
      ja: {
        title: '無限フルーツカット',
        description:
          '次から次へと、ずっと切り続ける。50種類の果物がまな板に飛び乗り、スライス、半割り、角切りをランダムに。模様も切り方も毎回違います。5回勝負の「平分チャレンジ」で、ぴったり切れるか試せます。',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '何もしなくても切り続けます。配信の背景にもどうぞ。',
          '黄色いボタンで平分チャレンジ。お題の比率を一刀で狙い、5回で500点満点。',
          'まな板の上でドラッグして線を引くと、その線に沿って包丁が入ります。角度は自由です。',
          '奥の果物をクリックすると次に切る果物を選べます。スペースで次へ、Hで操作ボタンを隠します。',
        ],
        tip: '配信ではURLに ?ui=0 を付けると、果物と包丁だけの画面になります。',
      },
      ko: {
        title: '무한 과일 자르기',
        description:
          '하나 또 하나, 끝없이 자릅니다. 50가지 과일이 도마 위로 뛰어올라 얇게, 반으로, 깍둑썰기로 무작위로 잘립니다. 무늬도 칼질도 매번 다르고, 직접 선을 그어 자를 수도 있어요.',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '아무것도 하지 않아도 계속 자릅니다. 방송 배경으로도 좋아요.',
          '노란 버튼을 누르면 도전 시작. 제시된 비율로 한 번에 자르세요. 다섯 번, 500점 만점.',
          '도마 위에서 드래그해 선을 그으면 그 선을 따라 칼이 들어갑니다. 각도는 자유예요.',
          '뒤쪽 과일을 클릭하면 다음 과일을 고를 수 있어요. 스페이스는 다음 과일, H는 버튼 숨기기입니다.',
        ],
        tip: '방송할 때 주소에 ?ui=0 을 붙이면 과일과 칼만 보입니다.',
      },
    },
  },
  {
    id: 'crush',
    status: 'playable',
    size: 'quarter',
    route: 'games/crush/',
    coverImage: 'portal/crush.png',
    copy: {
      'zh-TW': {
        title: '賽博壓縮機',
        description:
          '按住往下壓，爆掉之前放手。五件東西一局，50 種道具隨你壓，也能匯入自己的 CAD 模型。',
        playLabel: '開始破壞',
        howToLabel: '玩法',
        howToSteps: [
          '按住按鈕加壓，越接近極限分數越高，爆掉就 0 分。',
          '最後一段沒有刻度，看裂痕、聽聲音決定何時放手。',
          '「自由壓」可換液壓機或絞碎機，也能匯入模型。',
        ],
        tip: '壓完可以分享連結，讓朋友挑戰同樣五件。',
      },
      en: {
        title: 'Crush Lab',
        description:
          'Hold to press, let go before it bursts. Five items a round, 50 to crush, or import your own CAD model.',
        playLabel: 'Play',
        howToLabel: 'How to play',
        howToSteps: [
          'Hold the button to press. Closer to the limit scores more, a burst scores 0.',
          'The last stretch has no scale. Watch the cracks and listen.',
          'Free mode has a press, a shredder and model import.',
        ],
        tip: 'Share your link so a friend can try the same five items.',
      },
      ja: {
        title: '圧縮ラボ',
        description:
          '長押しで加圧、壊れる前に離そう。1回5個、全50種類。自分の CAD モデルも読み込めます。',
        playLabel: '遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          'ボタンを長押しして加圧。限界に近いほど高得点、壊れたら0点。',
          '最後は目盛りが消えます。ひびと音で判断しよう。',
          '自由モードではプレス機や粉砕機、モデル読込が使えます。',
        ],
        tip: 'リンクを共有すると、友だちが同じ5個に挑戦できます。',
      },
      ko: {
        title: '압축 실험실',
        description:
          '길게 눌러 압축하고, 터지기 전에 손을 떼세요. 한 판에 다섯 개, 총 50가지. 내 CAD 모델도 불러올 수 있어요.',
        playLabel: '시작',
        howToLabel: '게임 방법',
        howToSteps: [
          '버튼을 길게 눌러 압축하세요. 한계에 가까울수록 고득점, 터지면 0점입니다.',
          '마지막 구간은 눈금이 없습니다. 금과 소리로 판단하세요.',
          '자유 모드에서는 프레스, 분쇄기, 모델 불러오기를 쓸 수 있어요.',
        ],
        tip: '링크를 공유하면 친구가 같은 다섯 개에 도전할 수 있어요.',
      },
    },
  },
  {
    id: 'bubble-rush',
    status: 'playable',
    size: 'half',
    route: 'games/bubble-rush/',
    coverImage: 'portal/thumb-bubble.jpg', coverHasText: true,
    bestStorageKey: 'pawty_best_bubble_v2',
    scoreUnit: 'levels',
    copy: {
      'zh-TW': {
        title: '啵啵快手機',
        description:
          '亮哪顆按哪顆！十顆矽膠泡泡、七種玩法，每一關燈型都重新洗牌。每次進場都換一間房子和一台新配色的機器，老厝、和室、太空艙、鬼屋都有。想放空也能切紓壓模式，或讓它自己一直玩。',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '時間條歸零前，把亮著的泡泡全部按掉；手機直接點，鍵盤用 W E R／A S D F／Z X C 對應十顆泡泡。',
          '有 ✕ 的是地雷不要按，有兩個點的要按兩次，記憶燈會先亮再熄，憑印象按。',
          '挑戰模式有三顆心，每十關一個魔王，打贏補回一顆。',
        ],
        tip: '連擊 15、35、70 下分別是 2、3、5 倍分數，寧可慢一點也不要按錯！',
      },
      en: {
        title: 'Pop Rush',
        description:
          'If it lights up, pop it! Ten squishy bubbles, seven level types, and a freshly shuffled pattern every level. Every visit opens in a different house with a new machine in new colours. Play it, chill with it, or let it play itself.',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Pop every lit bubble before the bar runs out. Tap, or use W E R / A S D F / Z X C for the ten bubbles.',
          'Never pop an ✕. Two dots means pop it twice. Memory lights go dark first, so press from memory.',
          'Challenge mode gives you three hearts, with a boss every ten levels that restores one.',
        ],
        tip: 'Combos of 15, 35, and 70 multiply points by 2, 3, and 5. Clean beats fast!',
      },
      ja: {
        title: 'ぷちぷちラッシュ',
        description:
          '光ったら押す！10個のぷにぷにバブルと7種類の遊び方。毎レベル配置がシャッフルされ、遊ぶたびに違う家と新しい色のマシンが登場します。のんびりモードや自動プレイも。',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          'タイムバーがなくなる前に、光ったバブルを全部押します。タップ、または W E R／A S D F／Z X C キーで操作。',
          '✕ は押さないこと。点が2つなら2回押し。記憶ライトは消えてから思い出して押します。',
          'チャレンジはハート3つ。10レベルごとのボスに勝つと1つ回復します。',
        ],
        tip: '15・35・70コンボで得点が2・3・5倍。速さより正確さが大事！',
      },
      ko: {
        title: '뽁뽁 러시',
        description:
          '불이 켜지면 눌러요! 말랑한 버블 10개와 7가지 방식, 매 단계 새로 섞이는 패턴. 들어올 때마다 다른 집과 새로운 색의 기계가 나옵니다. 힐링 모드와 자동 플레이도 있어요.',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '시간 막대가 끝나기 전에 켜진 버블을 모두 누르세요. 터치하거나 W E R / A S D F / Z X C 키를 사용합니다.',
          '✕ 표시는 누르면 안 됩니다. 점 두 개는 두 번, 기억 불빛은 꺼진 뒤 외워서 누르세요.',
          '도전 모드는 하트 3개, 10단계마다 나오는 보스를 이기면 하나 회복합니다.',
        ],
        tip: '15·35·70 콤보에서 점수가 2·3·5배! 빠르기보다 정확하게 누르세요.',
      },
    },
  },
  {
    id: 'spin-arena',
    status: 'playable',
    size: 'half',
    route: 'games/spin-arena/',
    coverImage: 'portal/thumb-spin.jpg',
    copy: {
      'zh-TW': {
        title: '陀螺擂台',
        description:
          '廟口銅盤上，兩顆陀螺只能留一顆！拉繩抓準亮區發射，走位衝撞、放必殺，把對手撞停、撞出場、或直接撞碎。可以打電腦，也能兩個人同機對戰。',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '按住空白鍵（手機按住畫面）拉繩，指針到亮區放手，陀螺轉得最久。',
          '方向鍵／WASD 或拖曳走位，空白鍵衝刺。主動撞上去的一方占便宜，但會耗轉速。',
          '氣條滿了按 E 放必殺。對手蓄力時衝刺撞他，可以打斷！三戰兩勝。',
        ],
        tip: '三門擂台的閘門 8 秒後才打開。先搶中間，等鑼一響再把對手往缺口撞！場上的道具滾過去就吃得到，陀螺頭上還能掛自己的小頭貼。',
      },
      en: {
        title: 'Last Top Spinning',
        description:
          'Two tops drop into a temple gong and only one stays up! Rip the cord in the bright zone, then ram, dodge and unleash your special to stall, shove out or smash your rival. Play the CPU or a friend on the same device.',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Hold Space (or hold the screen) to pull the cord. Let go in the bright zone for the longest spin.',
          'Steer with arrows / WASD or by dragging, and dash with Space. Ramming first hits harder but costs spin.',
          'Press E when the gauge is full. Dash into a charging rival to break their special. Best of three!',
        ],
        tip: 'At Three Gates the exits only open after 8 seconds. Take the middle, wait for the gong, then shove! Roll over items to use them, and pin your own picture above your top.',
      },
      ja: {
        title: 'けんかゴマ土俵',
        description:
          '銅鑼の上で二つのコマがぶつかり合う！光る所で紐を離して放ち、体当たりと必殺技で相手を止める、落とす、砕く。CPU戦も、一台でのふたり対戦もできます。',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          'スペース長押し（スマホは画面長押し）で紐を引き、光る所で離すと一番長く回ります。',
          '矢印・WASD・ドラッグで移動、スペースでダッシュ。先にぶつけた方が有利ですが回転を使います。',
          'ゲージが満タンならEで必殺技。ため中の相手はダッシュで崩せます。二本先取！',
        ],
        tip: '三門の台は8秒たつと門が開きます。真ん中を取って、銅鑼が鳴ったら押し出そう！アイテムは上を通れば使え、コマの上に自分のアイコンも出せます。',
      },
      ko: {
        title: '팽이 한판',
        description:
          '징 위에서 두 팽이가 맞붙고 하나만 남는다! 밝은 곳에서 줄을 놓아 발사하고, 들이받고 필살기를 써서 상대를 멈추거나 밀어내거나 부숴 보세요. CPU전도, 한 기기 2인 대결도 됩니다.',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '스페이스(또는 화면)를 길게 눌러 줄을 당기고 밝은 곳에서 놓으면 가장 오래 돕니다.',
          '방향키·WASD·드래그로 이동, 스페이스로 돌진. 먼저 받는 쪽이 유리하지만 회전을 씁니다.',
          '게이지가 차면 E로 필살기! 기 모으는 상대는 돌진으로 끊을 수 있어요. 3판 2선승.',
        ],
        tip: '세 문 경기장은 8초 뒤에 문이 열립니다. 가운데를 지키다 징이 울리면 밀어내세요! 아이템은 지나가면 쓸 수 있고, 팽이 위에 내 사진도 달 수 있어요.',
      },
    },
  },
  {
    id: 'mrt-dash',
    status: 'playable',
    size: 'half',
    route: 'games/mrt-dash/',
    coverImage: 'portal/thumb-mrt.jpg', coverHasText: true,
    bestStorageKey: 'pawty_best_mrt',
    scoreUnit: 'seconds',
    copy: {
      'zh-TW': {
        title: '搶上捷運',
        description:
          '早八尖峰車門一開，上班族、巨型後背包、29 吋行李箱與低頭暴衝族一湧而出！左右閃避、被推就猛按往前擠，擋路的還能直接按空白鍵「👊 揍飛」開出一條血路！',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '點「衝進月台」開戰，用方向鍵／WASD 或直接拖曳畫面左右閃開湧下車的人潮。',
          '按空白鍵（或點右下角「👊 揍人」）揮出重拳直接把擋路人潮揍飛上天！一次扁飛 2 人以上冷卻減半！',
          '29 吋巨無霸行李箱重達兩拳才打飛；被擠出底部黃線外即結束，結算還會公開處刑元兇！',
        ],
        tip: '大行李箱第一拳會先震退暈眩、補第二拳直接全壘打轟飛，抓準時機清場超紓壓！',
      },
      en: {
        title: 'MRT Rush',
        description:
          'Morning rush hour doors fly open and waves of commuters, giant backpacks, 29-inch suitcases, and phone-staring sprinters pour out! Weave past the crowd and push upstream before you get shoved over the yellow line.',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Move left & right with Arrow keys / WASD—or drag anywhere on screen—to dodge surging commuters.',
          'Heavy suitcases and backpacks physically shove you backward; hold Up (or drag up) to fight upstream!',
          'Get pushed past the yellow platform edge and you miss the train—complete with a spotlight on the exact culprit who bumped you off!',
        ],
        tip: 'Never face-tank a rolling suitcase—slip through the gaps to unlock legendary Taipei rush-hour ranks!',
      },
      ja: {
        title: 'ギリギリ乗車ダッシュ',
        description:
          '朝のラッシュでドアが開いた瞬間、降りてくるサラリーマンや巨大リュック、スーツケースの波が押し寄せる！左右によけて前へ押し返し、黄色い線の外へ押し出されずに耐え抜け！',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '矢印キー・WASD（または画面ドラッグ）で左右によけながら押し寄せる人波をかわします。',
          '大荷物にぶつかると後ろへ押し戻されます。↑キー（または上ドラッグ）で前へ押し返そう！',
          '手前の黄色い線から落ちたら乗り遅れ確定。リザルトではあなたを押し出した張本人が公開されます！',
        ],
        tip: '大型スーツケースは押し出し力最強！隙間を見つけてすり抜け、伝説の通勤マスターを目指そう。',
      },
      ko: {
        title: '지하철 막차 돌진',
        description:
          '출근길 문이 열리자마자 쏟아져 나오는 직장인, 거대 백팩, 29인치 캐리어와 폰 보며 돌진하는 인파! 좌우로 피하고 밀리면 앞으로 버텨 노란 안전선 밖으로 쫓겨나지 마세요!',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '방향키·WASD 또는 화면 드래그로 쏟아져 나오는 하차 인파를 좌우로 피하세요.',
          '큰 가방이나 캐리어에 부딪히면 뒤로 밀려납니다. ↑ 키(또는 위로 드래그)로 다시 앞으로 밀고 올라가세요!',
          '아래쪽 노란 안전선 밖으로 밀려나면 열차를 놓칩니다. 결과 화면에서 당신을 밀어낸 범인도 공개돼요!',
        ],
        tip: '거대 캐리어는 밀어내는 힘이 엄청나니 정면 승부 대신 빈틈을 파고들어 전설의 출근왕 칭호에 도전하세요!',
      },
    },
  },
  {
    id: 'pawty-crasher',
    status: 'playable',
    size: 'feature',
    route: 'games/pawty-crasher/',
    coverImage: 'portal/thumb-pawty.jpg', coverHasText: true,
    bestStorageKey: 'pawty_best_cat',
    scoreUnit: 'twd',
    copy: {
      'zh-TW': {
        title: '喵的破壞王',
        description:
          '趁主人盯著螢幕，把桌上的馬克杯、筆電跟限定公仔一個個推下去。主人有預兆時立刻放手裝乖舔爪；被抓現行就會被抱起來猛吸貓肚。',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '按住螢幕或空白鍵，伸出貓掌偷偷把桌上東西往桌緣推。',
          '推下桌後右下角會即時直擊地板碎裂現場，碎片跟咖啡漬會越積越慘烈。',
          '看到主人耳側出現黃色 « 預兆就立刻放開裝乖舔爪，撐完 60 秒就是完美犯罪。',
        ],
        tip: '開場畫面還能自由切換「男主書房／女生房間（專屬女主人）」與白天、傍晚、晚上三種時段光影！',
      },
      en: {
        title: 'Paw-ty Crasher',
        description:
          'Knock mugs, laptops, and rare figures off the desk while your human stares at the screen. Let go the second they twitch to lick your paw innocently—or get scooped up for belly huffing.',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Hold the screen or Spacebar to sneakily push desk items toward the edge.',
          'Watch the live bottom-right Floor Cam as ceramic shatters, coffee splashes, and wreckage piles up.',
          'Release the moment yellow « warning chevrons appear beside your human—survive 60 seconds for a Perfect Crime.',
        ],
        tip: 'Switch between Studio Room & Girls Room (with its own female owner) across Day, Sunset, and Night!',
      },
      ja: {
        title: 'ニャン破壊王',
        description:
          '飼い主が画面を見ている隙に、マグカップやノートPC、限定フィギュアを机から落としていきます。振り向く気配がしたらすぐ離して知らんぷり。現行犯だと全力もふもふの刑です。',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '画面長押し、またはスペースキーで机の物を端へそっと押します。',
          '落ちた瞬間は右下の床カメラで粉砕＆コーヒー飛び散りを中継します。',
          '飼い主の耳元に黄色い « マークが出たらすぐ離して毛づくろい。60秒逃げ切れば完全犯罪です。',
        ],
        tip: '書斎・マイルーム（女性飼い主）と、昼・夕方・夜の時間帯も切り替えられます。',
      },
      ko: {
        title: '냥이 파괴왕',
        description:
          '집사가 화면에 집중한 틈을 타 책상 위 머그컵, 노트북, 한정 피규어를 하나씩 밀어 떨어뜨리세요. 뒤돌아볼 낌새가 보이면 즉시 손을 떼고 얌전히 발을 핥으세요. 들키면 배 냄새 맡기 형벌입니다.',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '화면이나 스페이스바를 길게 눌러 책상 위 물건을 가장자리로 몰래 미세요.',
          '떨어지는 순간 우측 하단 바닥 카메라가 깨지는 현장과 커피 자국을 실시간 중계합니다.',
          '집사 귀 옆에 노란 « 신호가 뜨면 바로 손을 떼고 시치미 떼기! 60초 버티면 완전범죄입니다.',
        ],
        tip: '시작 화면에서 남자 서재 / 여자 방(전용 여자 집사)과 낮·노을·밤 시간대도 바꿀 수 있어요!',
      },
    },
  },
  {
    id: 'serpent-apex',
    status: 'playable',
    size: 'half',
    route: 'serpent-apex/',
    coverImage: 'portal/thumb-serpent.jpg', coverHasText: true,
    copy: {
      'zh-TW': {
        title: '雙人 3D 貪食蛇',
        description:
          '支援 1P 對戰電腦（簡單／中等／困難 AI）與 2P 同螢幕 90 秒搶分對決！每人每局有 1 次「⚔ 刀光」王牌，開啟後可直接斬斷對手尾巴爆成高分球逆轉翻盤！',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '可自由選擇「1P 單人」、「1P vs 電腦（簡單／中等／困難）」或「2P 同螢幕對戰」，90 秒分數高者勝出。',
          '玩家一：WASD（單人／打電腦也可用方向鍵）轉向、Shift 加速、E 鍵開啟「⚔ 刀光」（每局 1 次，持續 3.5 秒）。',
          '雙人對戰玩家二：方向鍵轉向、空白鍵加速、/（或 Enter）開啟「⚔ 刀光」；開刀光衝向對手身體即可斬斷尾巴爆出高分球反超！',
        ],
        tip: '困難 AI 會主動搶高分稜鏡球並找機會開刀光腰斬你，雙刀光正面相撞還會觸發「雙刀互拼」彈開抵消！',
      },
      en: {
        title: 'SERPENT // APEX',
        description:
          'Battle an AI bot (Easy / Medium / Hard) or a friend in a 90-second 3D score duel! Each side gets 1 Energy Blade per match to slice their rival’s tail short into bonus orbs for a comeback!',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Choose 1P Solo, 1P vs AI (Easy / Medium / Hard), or 2P Local Duel—highest score after 90s wins.',
          'Player 1: WASD (or Arrow Keys in Solo/vs-AI) to steer, Shift to boost, E for ⚔ Energy Blade (1 charge, 3.5s).',
          'Player 2 (2P Duel): Arrow Keys to steer, Spacebar to boost, / (or Enter) for ⚔ Energy Blade—slice your rival’s tail to steal high-value orbs!',
        ],
        tip: 'Hard AI actively races for Prism orbs and hunts your tail with its Energy Blade—clash blades head-on to parry!',
      },
      ja: {
        title: 'SERPENT // APEX',
        description:
          '1人対CPU（かんたん／ふつう／むずかしい）も2人対戦も遊べる90秒3Dスコア対決！1試合1回の「⚔ ブレード」で相手の尻尾を斬り落とし、高得点オーブに変えて大逆転しよう。',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '「1P」「1P vs CPU（かんたん／ふつう／むずかしい）」「2P対戦」から選んで90秒バトル！',
          '1P：WASD（対CPUでは矢印キーも可）で移動、Shiftで加速、Eで「⚔ ブレード」発動（1回・3.5秒）。',
          '2P対戦時：矢印キー移動、スペース加速、/（または Enter）でブレード発動！相手の体を斬って逆転を狙おう。',
        ],
        tip: '「むずかしい」CPUは高得点オーブを狙い、隙を見てブレードで斬りかかってきます！正面衝突でつば迫り合いも発生。',
      },
      ko: {
        title: '2인 3D 스네이크',
        description:
          '컴퓨터 AI 대전(쉬움·보통·어려움)과 2인 로컬 90초 점수 대결 모두 지원! 판당 1회 「⚔ 검광」으로 상대 꼬리를 잘라 고득점 구슬로 바꾸고 짜릿하게 역전하세요.',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '1P 솔로, 1P vs 컴퓨터(쉬움·보통·어려움), 2P 대결 중 선택해 90초 점수 대결을 펼칩니다.',
          '1P: WASD(솔로·AI전은 방향키 가능) 이동, Shift 가속, E 키로 「⚔ 검광」 발동 (판당 1회·3.5초).',
          '2P 대결: 방향키 이동, 스페이스바 가속, / (또는 Enter)로 검광 발동! 상대 몸통을 베어 구슬을 쓸어 담으세요.',
        ],
        tip: '어려움 AI는 고득점 구슬을 노리고 검광으로 역전을 시도합니다. 양쪽 검광 정면 충돌로 맞받아칠 수도 있어요!',
      },
    },
  },
  {
    id: 'snack-sneak',
    status: 'playable',
    size: 'half',
    route: 'games/snack-sneak/',
    coverImage: 'portal/thumb-snack.jpg', coverHasText: true,
    bestStorageKey: 'pawty_best_snack',
    scoreUnit: 'bites',
    copy: {
      'zh-TW': {
        title: '上課偷吃零食',
        description:
          '趁老師轉身寫黑板趕快偷吃軟糖、餅乾跟洋芋片。咬得太大聲會把老師提前引回頭，滿嘴鼓得像倉鼠卻被點名朗讀就完蛋了。',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '按住螢幕或空白鍵大口偷吃，越酥脆的洋芋片咀嚼噪音升得越快。',
          '在老師粉筆停下來、或噪音條爆表之前立刻放手，假裝認真抄筆記。',
          '安全撐到下課鐘響就成功收進抽屜！',
        ],
        tip: '洋芋片跟限定海苔脆片雖然很香，但記得點放偷咬才不會把噪音條拉爆！',
      },
      en: {
        title: 'Snack Sneak',
        description:
          'Sneak gummies, cookies, and extra-crunchy chips while the teacher writes on the chalkboard. Crunch too loud and they spin around early—getting called on with hamster cheeks is game over.',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Hold the screen or Spacebar to munch—crunchier snacks spike the noise bar faster.',
          'Release before the chalk stops or the noise meter maxes out to look studious.',
          'Make it to the school bell to stash the bag cleanly.',
        ],
        tip: 'Tap in short bursts on potato chips so the crunch noise cools down in time!',
      },
      ja: {
        title: '授業中こっそりおやつ',
        description:
          '先生が黒板を書いている隙にグミやポテチをこっそり完食します。パリパリ音が大きすぎると先生が急に振り返り、ほっぺパンパンのまま音読に指名されます。',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '画面長押し、またはスペースキーでこっそり食べます（咀嚼音ゲージに注意）。',
          'チョークの音が止まるか、ゲージがいっぱいになる前に離してノートをとるフリ。',
          'チャイムが鳴るまでバレなければクリアです。',
        ],
        tip: 'ポテチや限定のりチップスは音が大きいので、小刻みに食べるのがコツです。',
      },
      ko: {
        title: '수업시간 몰래 과자먹기',
        description:
          '선생님이 칠판에 글씨를 쓰는 틈을 타 젤리, 쿠키, 바삭한 감자칩을 몰래 먹으세요. 바삭거리는 소리가 너무 크면 선생님이 먼저 뒤돌아봅니다. 볼이 빵빵한 채로 발표 걸리면 끝장입니다.',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '화면이나 스페이스바를 누르면 몰래 먹습니다. 바삭한 과자일수록 소음 게이지가 빨리 오릅니다.',
          '분필 소리가 멈추거나 소음 게이지가 터지기 전에 손을 떼고 필기하는 척하세요.',
          '수업 끝나는 종이 울릴 때까지 버티면 완벽하게 성공!',
        ],
        tip: '감자칩은 소리가 크니까 짧게 끊어서 야금야금 먹는 게 핵심입니다!',
      },
    },
  },
  {
    id: 'ink-drop',
    status: 'playable',
    size: 'half',
    route: 'games/ink-drop/',
    coverImage: 'portal/ink-drop.jpg', coverHasText: true,
    copy: {
      'zh-TW': {title:'星際方塊 PK',description:'看兩台電腦互送障礙行，或接手一場 60 秒的方塊對決。',playLabel:'開始對戰',howToLabel:'玩法說明',howToSteps:['填滿橫行得分，連消送出障礙行。堆頂就輸，時間到比得分。'],tip:'按 H 隱藏控制列，按 P 暫停。'},
      'en': {title:'Orbit Clash',description:'Watch two bots duel or jump into a 60-second match.',playLabel:'Play',howToLabel:'How to play',howToSteps:['Fill rows to score. Chain clears to attack. Avoid the ceiling and lead at the buzzer.'],tip:'H hides controls. P pauses.'},
      ja: {title:'星間ブロック対決',description:'自動対戦を観戦するか、60秒の勝負に挑もう。',playLabel:'遊ぶ',howToLabel:'遊び方',howToSteps:['横一列を埋めて得点。連続消しで攻撃。天井に届くと負け。'],tip:'H で操作欄を隠し、P で一時停止。'},
      ko: {title:'우주 블록 대결',description:'자동 대전을 보거나 60초 승부에 참여하세요.',playLabel:'시작',howToLabel:'게임 방법',howToSteps:['가로줄을 채워 득점하고 연속 삭제로 공격하세요. 천장에 닿으면 패배합니다.'],tip:'H로 메뉴 숨기기, P로 일시 정지.'},
    },
  },
  {
    id: 'cat-bank',
    status: 'playable',
    size: 'half',
    route: 'games/cat-bank/',
    coverImage: 'portal/thumb-catbank.jpg',
    bestStorageKey: 'catbank_best',
    scoreUnit: 'points',
    copy: {
      'zh-TW': {
        title: '貓貓存錢屋',
        description:
          '餵一枚硬幣，貓掌就伸出來拖進屋。貪心餵兩枚分數加倍，但一定卡在門口，要抓準門打開的瞬間戳進去，慢了就夾到手！也可以放著讓貓自己一直吃。',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '按「60 秒貪心挑戰」開始，直接點桌上的硬幣餵貓；粉紅幸運幣值 20 分。',
          '選「貪心 2 枚」分數加倍但會卡住，等門打開、按鈕變綠再戳。',
          '連續餵不被夾到，倍率最高 ×5；夾到手會斷連擊、扣 2 秒。',
        ],
        tip: '直播當背景時，網址後面加上 ?clean=1 就會隱藏所有按鈕。',
      },
      en: {
        title: 'Kitty Coin Bank',
        description:
          'Feed a coin and a paw drags it inside. Get greedy with two and the score doubles, but they always jam: poke them through while the doors are open or get your finger pinched. Or just let the cat eat all day.',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Hit the 60-second challenge, then tap coins on the table to feed the cat. The pink lucky coin is worth 20.',
          'Going greedy with two coins doubles the points but jams the door. Poke when the button turns green.',
          'Keep feeding without a pinch to reach ×5. A pinch breaks your streak and costs 2 seconds.',
        ],
        tip: 'Streaming it as a background? Add ?clean=1 to the URL to hide every button.',
      },
      ja: {
        title: 'にゃんこ貯金ハウス',
        description:
          'コインをあげると猫の手が引きずり込みます。欲張って2枚あげると得点は2倍、でも必ず詰まります。扉が開いた瞬間に押し込まないと指を挟まれます！放置して眺めるだけでもOK。',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '「60秒欲ばりチャレンジ」で開始。机のコインを直接タップして猫にあげます。ピンクのラッキーコインは20点。',
          '「欲ばって2枚」は得点2倍ですが必ず詰まります。ボタンが緑になったら押し込みましょう。',
          '挟まれずに続けると倍率は最大×5。挟まれると連続が途切れ、2秒減ります。',
        ],
        tip: '配信の背景に使うときは、URLの末尾に ?clean=1 を付けるとボタンが全部消えます。',
      },
      ko: {
        title: '냥이 저금통 하우스',
        description:
          '동전을 주면 고양이 발이 끌고 들어갑니다. 욕심내서 두 개를 주면 점수는 두 배지만 반드시 걸려요. 문이 열린 순간 밀어 넣지 않으면 손가락이 끼입니다! 그냥 켜 두고 구경해도 좋아요.',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '「60초 욕심 챌린지」를 눌러 시작하고 책상 위 동전을 직접 눌러 먹이세요. 분홍 행운 동전은 20점입니다.',
          '「욕심내서 2개」는 점수가 두 배지만 문에 걸립니다. 버튼이 초록색이 되면 찌르세요.',
          '끼이지 않고 계속 먹이면 최대 ×5배. 끼이면 연속이 끊기고 2초가 줄어듭니다.',
        ],
        tip: '방송 배경으로 쓸 때는 주소 끝에 ?clean=1 을 붙이면 버튼이 모두 사라집니다.',
      },
    },
  },
  {
    id: 'ring-sort',
    status: 'playable',
    size: 'half',
    route: 'games/ring-sort/',
    coverImage: 'portal/thumb-ring.jpg',
    bestStorageKey: 'pawty_best_ring',
    scoreUnit: 'levels',
    copy: {
      'zh-TW': {
        title: '疊環大師',
        description:
          '把混在一起的彩色木環一顆顆分色疊好，叩、叩、叩超紓壓！每關配色、環形、燈光都隨機洗牌而且保證有解，還能讓 AI 自動播放，當直播待機畫面掛整晚。',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '點一根桿拿起最上面的同色木環，再點另一根桿放下；鍵盤也能直接按桿子號碼。',
          '只能放到空桿，或最上面是同色、而且還有空位的桿。',
          '每種顏色各疊滿一整根就過關，卡住時可以復原、看提示，或加一根桿。',
        ],
        tip: '選「聊天室一起玩」並輸入 Twitch 頻道，觀眾打「2到5」就能投票決定下一步；網址加上 ?auto=1&ui=0 就是純淨的自動播放背景。',
      },
      en: {
        title: 'Ring Stack Master',
        description:
          'Sort glossy wooden rings onto pegs, one satisfying clack at a time. Every level reshuffles colours, ring shapes, and lighting, and is always solvable. Or let the AI play all night as your stream’s idle screen.',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Tap a peg to lift its top matching rings, then tap another peg to drop them. Number keys work too.',
          'Rings only go on an empty peg, or on the same colour with room to spare.',
          'Fill one whole peg per colour to clear the level. Stuck? Undo, take a hint, or add a peg.',
        ],
        tip: 'Pick chat mode and enter your Twitch channel: viewers type “2 5” to vote on the next move. Add ?auto=1&ui=0 to the URL for a clean auto-play background.',
      },
      ja: {
        title: 'リング積みマスター',
        description:
          'ツヤツヤの木のリングを色ごとに積み分ける、コツコツ音が気持ちいいパズル。色・形・照明は毎回ランダムで、必ず解けます。AIの自動プレイを配信の待機画面にするのもおすすめ。',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '棒をタップして一番上の同色リングを持ち上げ、別の棒をタップして置きます。数字キーでも操作できます。',
          '置けるのは空の棒か、一番上が同じ色で空きのある棒だけです。',
          '各色を1本ずつ満杯にすればクリア。詰まったら「元に戻す」「ヒント」「棒を追加」を使いましょう。',
        ],
        tip: 'チャットモードでTwitchチャンネルを入力すると、視聴者が「2 5」と打って次の一手に投票できます。URLに ?auto=1&ui=0 を付けると自動プレイ背景になります。',
      },
      ko: {
        title: '링 쌓기 마스터',
        description:
          '반짝이는 나무 링을 색깔별로 나눠 쌓는, 딸깍 소리가 기분 좋은 퍼즐! 색상·모양·조명이 매번 무작위로 바뀌고 반드시 풀 수 있어요. AI 자동 플레이를 방송 대기 화면으로 틀어 둘 수도 있습니다.',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '기둥을 눌러 맨 위의 같은 색 링을 들고, 다른 기둥을 눌러 내려놓으세요. 숫자 키로도 됩니다.',
          '빈 기둥이나, 맨 위가 같은 색이고 자리가 남은 기둥에만 놓을 수 있어요.',
          '색마다 기둥 하나를 가득 채우면 클리어. 막히면 되돌리기, 힌트, 기둥 추가를 쓰세요.',
        ],
        tip: '채팅 모드에서 Twitch 채널을 입력하면 시청자가 “2 5”라고 쳐서 다음 수를 투표할 수 있어요. 주소에 ?auto=1&ui=0을 붙이면 깔끔한 자동 플레이 배경이 됩니다.',
      },
    },
  },
  {
    id: 'stair-loop',
    status: 'playable',
    size: 'half',
    route: 'games/stair-loop/',
    coverImage: 'portal/thumb-stair.jpg',
    copy: {
      'zh-TW': {
        title: '企鵝登登隊',
        description: '企鵝登頂時敲響鈴鐺，挑戰十連擊！也能跟拍喜歡的企鵝，看牠一路滑回起點。',
        playLabel: '開始遊玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '選「敲鈴挑戰」，光圈變金色時點山頂的鈴或按空白鍵。連中 3、6、10 次，企鵝會舉翅歡呼。',
          '結算後可選「換人對戰」，或把九位數挑戰碼給朋友，請對方從「約戰」輸入。',
          '點星星收集企鵝，從圖鑑跟拍。點滑道名稱換路線，拖曳旋轉視角，用加減鍵和滑桿調整隊伍與節奏。',
        ],
        tip: '音符或 M 開啟電台，K 靜音，C 自動運鏡，H 或雙擊切換介面。',
      },
      'en': {
        title: 'Stair Loop',
        description: 'Ring the summit bell ten times in a row or follow your favorite penguin down the slide.',
        playLabel: 'Play',
        howToLabel: 'Controls',
        howToSteps: [
          'Choose Bell run. Tap the bell or press Space when the ring turns gold. The flock cheers at streaks of 3, 6 and 10.',
          'Choose 2P to pass the device, or share the nine-digit code. Friends enter it under Join.',
          'Tap stars to collect penguins and follow them from the album. Tap the track name to switch slides. Drag to orbit. Use +, − and the sliders to tune the flock.',
        ],
        tip: 'Use M for music, K to mute and C for automatic camera moves. Press H or double-tap to hide controls.',
      },
      'ja': {
        title: 'ペンギン階段',
        description: '頂上のベルを鳴らして10連続成功を狙おう！好きなペンギンを追いかけて滑り台を楽しむこともできます。',
        playLabel: '遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '「ベル挑戦」を選び、輪が金色になったらベルをタップするかスペースキーを押そう。3、6、10連続成功で仲間が応援します。',
          '「交代」で交代するか、9桁のコードを友達に教えよう。友達は「対戦」から入力できます。',
          '星をタップして集めたペンギンは図鑑から追えます。コース名で滑り台を変更。ドラッグで回転し、＋と－やスライダーで数や速さを調整できます。',
        ],
        tip: 'Mで音楽、Kで消音、Cで自動カメラ。Hかダブルタップで操作パネルを切り替えます。',
      },
      'ko': {
        title: '펭귄 계단',
        description: '정상의 종을 10번 연속으로 울려 보세요! 좋아하는 펭귄을 따라 미끄럼틀을 내려가도 좋아요.',
        playLabel: '플레이',
        howToLabel: '조작법',
        howToSteps: [
          '「종 치기」를 선택하세요. 고리가 금색으로 변하면 종을 누르거나 스페이스바를 누르세요. 3, 6, 10회 연속 성공하면 펭귄들이 응원해요.',
          '「교대」로 기기를 넘기거나 친구에게 아홉 자리 코드를 알려 주세요. 친구는 「대결」에서 코드를 입력하면 돼요.',
          '별을 눌러 모은 펭귄을 도감에서 따라가세요. 코스 이름을 눌러 미끄럼틀을 바꾸고 드래그로 회전하세요. +, − 버튼과 슬라이더로 수와 속도를 조절하세요.',
        ],
        tip: 'M은 음악, K는 음소거, C는 자동 카메라예요. H 또는 두 번 탭으로 조작판을 숨기거나 표시하세요.',
      },
    },
  },
  {
    id: 'peach-studio',
    status: 'playable',
    size: 'half',
    route: 'games/peach-studio/',
    coverImage: 'portal/thumb-peach.jpg',
    copy: {
      'zh-TW': { title: '蜜桃手作室', description: '拼貼手機殼、推走膜下氣泡，或刷上一層亮晶晶的指彩。', playLabel: '開始手作', howToLabel: '玩法說明', howToSteps: ['點手機殼貼貼紙，往下滑貼膜，拖曳幫甲片上色。'], tip: '選輪播可自動換場，按 H 隱藏按鈕。' },
      'en': { title: 'Peach Studio', description: 'Decorate cases, smooth out bubbles and paint glossy nails.', playLabel: 'Play', howToLabel: 'How to play', howToSteps: ['Tap to place stickers, swipe down to smooth film or drag to paint.'], tip: 'Press H to hide controls.' },
      'ja': { title: 'ピーチ工房', description: 'スマホケースのデコ、フィルム貼り、ネイルを楽しもう。', playLabel: '遊ぶ', howToLabel: '遊び方', howToSteps: ['タップでシールを貼り、下にスワイプして気泡を取り、ドラッグで爪を塗ります。'], tip: 'Hで操作パネルを隠します。' },
      'ko': { title: '복숭아 공방', description: '폰 케이스 꾸미기, 필름 붙이기, 네일 아트를 즐겨요.', playLabel: '시작', howToLabel: '게임 방법', howToSteps: ['탭해서 스티커를 붙이고 아래로 밀어 기포를 빼거나 드래그해서 칠하세요.'], tip: 'H로 메뉴를 숨겨요.' },
    },
  },
  {
    id: 'luge',
    status: 'playable',
    size: 'half',
    route: 'games/luge/',
    coverImage: 'portal/luge.jpg',
    copy: {
      'zh-TW': {
        "title": "潮風滑車",
        "description": "三台滑車衝下海岸山道，最後抵達的人中籤。",
        "playLabel": "出發",
        "howToLabel": "玩法",
        "howToSteps": [
          "開局前 8 秒點選一隊預測冠軍。星號標出你支持的車手，猜中可以累積連勝。",
          "點車手切換跟拍，按接手駕駛，用方向鍵左右轉向、下鍵煞車。"
        ],
        "tip": "岔路選綠線穩定加速，或挑戰橘線精準加速。開音效聽對手從哪側超車，按 H 隱藏介面。"
      },
      'en': {
        "title": "Coast Rush",
        "description": "Three carts race downhill. Last across the line gets picked.",
        "playLabel": "Race",
        "howToLabel": "Controls",
        "howToSteps": [
          "Pick a winner in the first eight race seconds. Look for the star and try to build a streak.",
          "Select a rider and take over with the left and right arrows. Down brakes."
        ],
        "tip": "Take green for a steady boost or aim for the narrow orange stripes. Turn on sound to hear rivals passing. H hides the HUD."
      },
      'ja': {
        "title": "潮風カート",
        "description": "海沿いを走る３台。最後にゴールした人が当選。",
        "playLabel": "遊ぶ",
        "howToLabel": "遊び方",
        "howToSteps": [
          "スタートから8秒以内に優勝を予想。応援する選手に星が付き、連続正解を目指せます。",
          "選手を選び、手動運転で左右キーで移動、下キーで減速。"
        ],
        "tip": "分岐では緑の安定ルートか、オレンジの加速帯を狙おう。音をオンにすると追い越す方向がわかります。Hで表示切替。"
      },
      'ko': {
        "title": "해안 루지",
        "description": "세 대가 해안 내리막을 달려요. 꼴찌가 당첨됩니다.",
        "playLabel": "출발",
        "howToLabel": "조작법",
        "howToSteps": [
          "출발 후 8초 안에 우승자를 예측하세요. 응원하는 선수에게 별이 표시됩니다. 연속 적중에 도전해 보세요.",
          "선수를 선택하고 직접 운전할 때 좌우 키로 이동하고 아래 키로 감속하세요."
        ],
        "tip": "갈림길에서 안정적인 초록색 길을 고르거나 주황색 가속 구간을 노려 보세요. 소리를 켜면 추월 방향을 알 수 있어요. H로 화면 정보를 숨겨요."
      },
    },
  },
  {
    id: 'living-pixels', status: 'playable', size: 'half',
    route: 'games/living-pixels/', coverImage: 'portal/glyph.jpg',
    scenes: [
      {
        image: new URL('../../docs/glyph-finale-0.png', import.meta.url).href,
        query: '?seed=16&grove=-400.-400.0',
        label: { 'zh-TW': '流螢之舞', en: 'Fireflies', ja: '蛍の舞', ko: '반딧불 춤' },
      },
      {
        image: new URL('../../docs/glyph-finale-1.png', import.meta.url).href,
        query: '?seed=16&grove=-400.-400.1',
        label: { 'zh-TW': '白鷺歸巢', en: 'Egrets', ja: '白鷺の帰巣', ko: '백로의 귀환' },
      },
      {
        image: new URL('../../docs/glyph-finale-2.png', import.meta.url).href,
        query: '?seed=16&grove=-400.-400.2',
        label: { 'zh-TW': '天燈祭', en: 'Lanterns', ja: '天灯祭', ko: '풍등 축제' },
      },
    ],
    copy: {
      'zh-TW': {
        title: '字海夜航', description: '在字元河港接流星，種一棵樹決定今夜的演出。',
        playLabel: '隨機出發', howToLabel: '玩法',
        howToSteps: ['點圖選夜景，巡遊點亮六盞燈後就會上演。', '點地面接手探索。流星劃過時，點它或按 F 接住。'],
        tip: '六燈全亮前親手種樹就能收藏夜景。最後一棵樹決定結局。',
      },
      en: {
        title: 'Glyph Harbor', description: 'Catch a star and plant a tree to shape the night in an ASCII port.',
        playLabel: 'Random tour', howToLabel: 'Guide',
        howToSteps: ['Pick a scene to start a tour. The show begins when all six lanterns glow.', 'Tap the ground to explore. Tap a shooting star or press F to catch it.'],
        tip: 'Plant a tree before the sixth light to collect a show. Your last tree decides the finale.',
      },
      ja: {
        title: '文字の港', description: '文字でできた港で流れ星をつかまえ、木を植えて夜景を変えよう。',
        playLabel: 'おまかせ', howToLabel: '遊び方',
        howToSteps: ['夜景を選んで自動散策。六つの灯りがともると、選んだ光景が広がります。', '地面をタップして自由に散策。流れ星はタップか F キーでつかまえよう。'],
        tip: '夜景を集めるには、六つ目がともる前に自分で木を植えよう。最後の木で結末が決まります。',
      },
      ko: {
        title: '글자 항구', description: '글자로 만든 항구에서 별똥별을 잡고 나무를 심어 밤 풍경을 바꿔 보세요.',
        playLabel: '무작위 산책', howToLabel: '게임 방법',
        howToSteps: ['야경을 선택하면 자동 산책이 시작돼요. 등불 여섯 개가 켜지면 선택한 장면이 펼쳐져요.', '바닥을 눌러 직접 걸어 보세요. 별똥별을 누르거나 F 키로 잡을 수 있어요.'],
        tip: '여섯 번째 등불이 켜지기 전에 직접 나무를 심어 야경을 수집하세요. 마지막 나무가 결말을 정해요.',
      },
    },
  },
  {
    id: 'bead-pen', status: 'playable', size: 'half', route: 'games/bead-pen/', coverImage: 'portal/thumb-bead.jpg',
    bestStorageKey: 'bead-pen:best', scoreUnit: 'points',
    copy: {
      'zh-TW': {
        title: '磁力排珠筆', description: '鋼珠一顆顆跳起來。跟著磁筆猜圖，或畫一幅自己的作品讓它循環重播。',
        playLabel: '開始玩', howToLabel: '玩法說明',
        howToSteps: ['點珠板開啟選單，按「猜圖挑戰」挑戰五題，越早猜中分數越高。結算後可複製同題連結。','輸入文字按「寫字」，或手繪後按「重播」讓磁筆反覆描畫。'],
        tip: '手繪時選「擦除」再拖曳就能抹掉。按 H 可隱藏控制列。',
      },
      en: {
        title: 'Magnetic Pen', description: 'Guess the picture as the steel beads pop up or loop your own drawing.',
        playLabel: 'Play', howToLabel: 'How to play',
        howToSteps: ['Tap the board and choose Guess the picture for five rounds. Guess early for more points.', 'Use Write for text, or Draw and then Replay to loop your artwork.'],
        tip: 'While drawing, select Erase and drag to rub out beads. H hides the controls.',
      },
      ja: {
        title: 'マグネットペン', description: '飛び出す鉄球で絵当てに挑戦。自分の絵も繰り返し再生できます。',
        playLabel: '遊ぶ', howToLabel: '遊び方',
        howToSteps: ['ボードをタップし「絵当て」で全5問の絵当てに挑戦。早く当てるほど高得点。','「描く」で絵を描き、「再生」で繰り返します。'],
        tip: '「消す」を選んでなぞると消せます。Hで操作パネルを隠せます。',
      },
      ko: {
        title: '자석 펜', description: '쇠구슬로 그리는 그림을 맞히거나 직접 그려서 반복 재생하세요.',
        playLabel: '시작', howToLabel: '게임 방법',
        howToSteps: ['보드를 누르고 그림 맞히기를 선택하면 다섯 문제가 나옵니다. 빨리 맞힐수록 점수가 높아요.', '그리기를 누르고 그림을 그린 후 재생을 누르세요.'],
        tip: '그리기에서 지우기를 선택하고 문지르면 지워집니다. H로 메뉴를 숨기세요.',
      },
    },
  },
  {
    id: 'stair-drop',
    status: 'playable',
    size: 'half',
    route: 'games/stair-drop/',
    coverImage: 'portal/thumb-stair-drop.jpg', coverHasText: true,
    copy: {
      'zh-TW': {
        title: '垃圾車等等我',
        description:
          '垃圾車的音樂響了！提著一大包垃圾，從老公寓一路往下跳，穿過夜市、百貨公司和停車場。太慢會被鐵捲門夾到，太快會掉進垃圾車。',
        playLabel: '用瀏覽器玩',
        howToLabel: '玩法說明',
        howToSteps: [
          '用 ← → 或 A D 左右移動；手機按住畫面左邊或右邊。走出平台邊緣就會往下掉。',
          '別被上方鐵捲門追上，也別掉出畫面底部。尖刺和鐵捲門各扣一格體力，珍奶可以補一格。',
          '連續快速下樓、貼著尖刺落下、一口氣跳好幾層都有加分。',
          '想兩個人一起玩就選「雙人對戰」：1P 用 A D，2P 用 ← →；手機左半邊歸 1P、右半邊歸 2P。先出局的人輸，可以推人和踩頭。',
        ],
        tip: '落下時看腳下的影子，就知道會踩到哪裡。',
      },
      en: {
        title: 'Wait Up, Trash Truck!',
        description:
          'The trash truck is playing its song! Grab your bag and drop floor by floor through an old apartment, a night market, a department store, and a garage. Too slow and the shutter bites. Too fast and you land in the truck.',
        playLabel: 'Play Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'Move with ← → or A D. On a phone, hold the left or right side. Walk off an edge to drop.',
          'Stay below the shutter and above the truck. Spikes and the shutter cost one heart each. Bubble tea gives one back.',
          'Quick streaks, near misses with spikes, and long drops earn bonus points.',
          'For two players, choose 2 players. 1P uses A D and 2P uses ← →. On a phone, 1P takes the left half and 2P the right. First one out loses, and you can shove or stomp each other.',
        ],
        tip: 'Watch your shadow while falling. It shows where you will land.',
      },
      ja: {
        title: '待って！ゴミ収集車',
        description:
          '収集車のあの曲が聞こえた！ゴミ袋を持って、古いアパートから夜市、デパート、駐車場へと飛び降りよう。遅いとシャッターに挟まれ、速すぎると収集車に落ちてしまう。',
        playLabel: 'ブラウザで遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '← → または A D で移動。スマホは画面の左右を押します。足場の端から出ると下へ落ちます。',
          '上のシャッターに追いつかれず、下にも落ちないように。トゲとシャッターで体力が1減り、タピオカで1回復します。',
          '素早い連続降り、トゲのギリギリ通過、一気に何階も降りるとボーナス。',
          '2人で遊ぶなら「2人対戦」。1Pは A D、2Pは ← →。スマホは左半分が1P、右半分が2Pです。先に脱落したら負けで、押したり踏んだりできます。',
        ],
        tip: '落ちるときは足元の影を見よう。着地する場所がわかります。',
      },
      ko: {
        title: '쓰레기차야 기다려!',
        description:
          '쓰레기차 노래가 들려요! 쓰레기봉투를 들고 오래된 아파트에서 야시장, 백화점, 주차장까지 뛰어내리세요. 느리면 셔터에 끼이고, 너무 빠르면 쓰레기차에 빠져요.',
        playLabel: '브라우저로 플레이',
        howToLabel: '플레이 방법',
        howToSteps: [
          '← → 또는 A D로 이동해요. 휴대폰은 화면 왼쪽이나 오른쪽을 누르세요. 발판 끝을 벗어나면 떨어져요.',
          '위쪽 셔터에 따라잡히거나 화면 아래로 빠지면 안 돼요. 가시와 셔터는 체력을 1칸 깎고, 버블티는 1칸 채워 줘요.',
          '빠른 연속 하강, 가시 스치기, 한 번에 여러 층 내려가기는 보너스 점수예요.',
          '둘이서 하려면 ‘2인 대전’을 고르세요. 1P는 A D, 2P는 ← →예요. 휴대폰은 왼쪽 절반이 1P, 오른쪽 절반이 2P예요. 먼저 탈락하면 지고, 서로 밀거나 밟을 수 있어요.',
        ],
        tip: '떨어질 때 발밑 그림자를 보면 어디에 착지할지 알 수 있어요.',
      },
    },
  },
  {
    id: 'asmr',
    status: 'playable',
    size: 'half',
    route: 'games/asmr/',
    coverImage: 'portal/thumb-asmr.jpg',
    copy: {
      'zh-TW': {
        title: '眠星島',
        description: '混搭 141 種 ASMR 聲音，和觀眾一起猜聲音。',
        playLabel: '開始探索',
        howToLabel: '玩法說明',
        howToSteps: [
          '輕點星球開始，左右拖曳改變聲音方向，上下拖曳調速。按「疊音」再選另一種聲音，最多可混合三層。',
          '打開聲音庫，選「互動」試試捏肉球、挖星星或一筆壓完泡泡。',
          '搜尋「跟敲」，選一種材質。記住亮起的順序，按 1–5 重現，也可複製同題連結邀觀眾一起玩。',
        ],
        tip: '按 H 隱藏介面。猜聲音時按 1、2、3 作答。',
      },
      'en': {
        title: 'Slumber Isles',
        description: 'Mix 141 ASMR sounds or challenge your audience to guess them.',
        playLabel: 'Play',
        howToLabel: 'How to play',
        howToSteps: [
          'Tap the orb to play. Drag sideways to pan or vertically to adjust speed. Pin sounds to mix up to three layers.',
          'Choose ✦ Toys in the library to squeeze a paw, uncover stars or pop every bubble in one stroke.',
          'Search for "Echo challenge" and choose a material. Repeat the flashes with keys 1–5. Share the same pattern with your audience.',
        ],
        tip: 'H hides the controls. Use 1, 2 or 3 for the sound quiz.',
      },
      'ja': {
        title: '星眠りの島',
        description: '141種類のASMRを混ぜたり、音当てに挑戦しよう。',
        playLabel: '遊ぶ',
        howToLabel: '遊び方',
        howToSteps: [
          '星をタップして再生。左右で音の位置、上下で速さを調整。音を固定して最大3層まで重ねられます。',
          '音の一覧で「✦ 遊べる」を選び、肉球を押したり、星を掘り出したり、泡を一筆でつぶしたりしてみましょう。',
          '「まねっこ演奏」で検索して素材を選び、光った順に1～5を押しましょう。同じ問題を視聴者と共有できます。',
        ],
        tip: 'Hで操作パネルを隠し、音当ては1～3で回答します。',
      },
      'ko': {
        title: '별잠 섬',
        description: '141가지 ASMR 소리를 섞고 소리 퀴즈에 도전하세요.',
        playLabel: '시작',
        howToLabel: '게임 방법',
        howToSteps: [
          '구슬을 눌러 재생하세요. 좌우로 움직여 소리 방향을, 위아래로 움직여 속도를 조절하세요. 소리는 세 개까지 섞을 수 있어요.',
          '소리 목록에서 ✦ 놀이를 선택해 고양이 발바닥을 누르거나 별을 찾고 한 번에 거품을 터뜨려 보세요.',
          '「따라 치기」를 검색하고 재질을 고르세요. 빛나는 순서대로 1~5를 누르세요. 시청자에게 같은 문제를 공유할 수 있어요.',
        ],
        tip: 'H로 메뉴를 숨기고 소리 퀴즈에서는 1~3으로 답하세요.',
      },
    },
  },
  {
    id:'sugar-sand',status:'playable',size:'half',route:'games/sugar-sand/?mode=guess',coverImage:'portal/thumb-sugar.jpg',
    copy:{
      'zh-TW':{title:'糖砂書房',description:'用直尺推著焦糖細砂，慢慢寫出一個福。六種口味、三十三個字，每一筆都稍微不同。',playLabel:'開始猜字',howToLabel:'玩法說明',howToSteps:['自動展演可選字、換口味、拖曳撥砂。自由創作可以畫自己的多色作品或選甜點範本，再循環展演。','跟寫挑戰從紅點沿虛線推砂，完成後可重練單筆、收藏印譜。猜字搶答要在收筆前選出答案，越早猜中分數越高。'],tip:'按 H 切換直播全景。'},
      en:{title:'Sugar Sand',description:'A steel ruler shapes tiny sugar crystals into flowing Chinese calligraphy.',playLabel:'Play',howToLabel:'How to play',howToSteps:['Pick a character and flavor.','Trace from the red dot or guess the character before the final stroke.'],tip:'Press H to hide controls.'},
      ja:{title:'砂糖の書道',description:'定規で砂糖を押しながら、三十三の漢字を一画ずつ書きます。',playLabel:'遊ぶ',howToLabel:'遊び方',howToSteps:['文字と味を選びます。','赤い点からなぞるか、書き終わる前に漢字を当てましょう。'],tip:'Hキーで操作パネルを隠せます。'},
      ko:{title:'설탕 서예',description:'자로 설탕을 밀어 한 획씩 한자를 써 보세요.',playLabel:'시작',howToLabel:'게임 방법',howToSteps:['글자와 맛을 고르세요.','빨간 점부터 따라 쓰거나 마지막 획 전에 글자를 맞혀 보세요.'],tip:'H 키로 메뉴를 숨겨요.'}
    }
  },
  {
    id: 'dumpling',
    status: 'playable',
    size: 'half',
    route: 'games/dumpling/',
    bestStorageKey: 'dumpling.best.v2',
    scoreUnit: 'points',
    demo: {
      video: new URL('../../docs/dumpling-preview.mp4', import.meta.url).href,
      query: '?order=R100761',
      join: {
        query: '?join=1',
        label: {
          'zh-TW': '輸入直播題號',
          en: 'Enter stream code',
          ja: '配信のコードを入力',
          ko: '방송 코드 입력',
        },
      },
      challenge: {
        'zh-TW': '挑戰包四顆',
        en: 'Play four',
        ja: '四個に挑戦',
        ko: '네 개 도전',
      },
      label: {
        'zh-TW': '挑戰影片中的四顆餃子',
        en: 'Play this order',
        ja: '動画と同じ四個に挑戦',
        ko: '영상과 같은 주문에 도전',
      },
    },
    coverImage: 'portal/dumpling.jpg',
    copy: {
      'zh-TW': {
        title: '日日餃子', description: '六色麵皮，三種包法。捏出月牙、收成福袋，或來回搓圓，收集 18 枚手作金印。',
        playLabel: '觀看自動包餃子', howToLabel: '玩法說明',
        howToSteps: ['點一下放餡、左右滑動捏褶，最後按住封口或來回滑動搓圓。直線進入凸起的方框時放開，也能全程用空白鍵。', '輸入主播右上角的題號，就能包同樣四顆餃子。用結算分享連結逐步比分，每盤滿分 1200 分。'],
        tip: '點封面看自動展演。直播時按 H 或雙擊料理台隱藏或恢復按鈕。',
      },
      en: {
        title: 'Daily Dumplings', description: 'Watch six colorful dumplings take shape, one pleat at a time.',
        playLabel: 'Watch auto mode', howToLabel: 'Controls',
        howToSteps: ['Tap or press Space when the marker enters the raised box.', 'Enter the code at the top right of the stream to play the same four dumplings. Open a shared score link to compare each step.'],
        tip: 'Tap the cover for auto mode. Use ?clean=1 for streaming.',
      },
      ja: {
        title: '毎日餃子', description: '六色の餃子を包む様子を眺めたり、四個チャレンジで腕を試したりしよう。',
        playLabel: '自動モードを見る', howToLabel: '操作方法',
        howToSteps: ['縦線が枠に入ったらタップするかスペースキーを押します。', '配信画面右上のコードで同じ四個に挑戦。結果の共有リンクを開くと、手順ごとに得点を比べられます。'],
        tip: '表紙をタップすると自動モードになります。配信には ?clean=1 が便利です。',
      },
      ko: {
        title: '오늘의 만두', description: '여섯 빛깔 만두를 감상하거나 만두 네 개 빚기에 도전하세요.',
        playLabel: '자동 모드 보기', howToLabel: '조작법',
        howToSteps: ['세로선이 테두리 안에 들어오면 탭하거나 스페이스를 누르세요.', '방송 화면 오른쪽 위의 코드를 입력해 같은 만두 네 개를 빚어 보세요. 결과 공유 링크를 열면 단계별 점수를 비교할 수 있어요.'],
        tip: '표지를 누르면 자동 모드가 시작됩니다. 방송에는 ?clean=1을 사용하세요.',
      }
    }
  },
  {
    id: 'wild-magic',
    route: 'games/wild-magic/',
    size: 'half',
    status: 'playable',
    coverImage: 'portal/thumb-wild.jpg',
    copy: {
      'zh-TW': { title: '夢幻谷地', description: '在不斷變化的魔法森林喚醒六座祭壇。', playLabel: '出發', howToLabel: '玩法', howToSteps: ['點地移動', '拖曳轉向', '原地點「森」，5 秒內再點「焰」，種出鳳凰花田。'], tip: '把順序倒過來，看看會長出什麼。' },
      'en': { title: 'Wild Magic', description: 'Awaken six shrines in a shifting enchanted forest.', playLabel: 'Play', howToLabel: 'Controls', howToSteps: ['Tap to walk', 'Drag to turn', 'Stay still. Tap 森 (Forest), then 焰 (Flame) within 5 seconds to grow a field of phoenix flowers.'], tip: 'Reverse the order to discover a different landscape.' },
      'ja': { title: '夢幻の谷', description: '変化する森で六つの祭壇を目覚めさせよう。', playLabel: '遊ぶ', howToLabel: '遊び方', howToSteps: ['タップで移動', 'ドラッグで回転', 'その場で「森」をタップし、5秒以内に「焰」をタップして鳳凰の花畑を咲かせよう。'], tip: '順番を逆にすると何が育つかな？' },
      'ko': { title: '몽환의 계곡', description: '변화하는 숲에서 여섯 제단을 깨우세요.', playLabel: '시작', howToLabel: '조작법', howToSteps: ['탭하여 이동', '드래그하여 회전', '제자리에서 森(숲)을 누르고 5초 안에 焰(불꽃)을 눌러 봉황꽃밭을 피워 보세요.'], tip: '순서를 바꾸면 어떤 풍경이 펼쳐질까요?' },
    },
  },
  {
    id: 'grain-asmr',
    status: 'playable',
    size: 'half',
    route: 'games/grain-asmr/',
    coverImage: 'portal/thumb-grain.jpg',
    copy: {
      'zh-TW': {
        title: '穀物慢時光', description: '看木筷把白米、玉米和扁豆一撮撮分好。',
        playLabel: '開始看', howToLabel: '玩法說明',
        howToSteps: ['點「換你夾一盤」挑戰 30 秒：夾起、拖到碗裡、放手。', '左碗放白米、右碗放玉米，連對第 3 粒起每粒加 1 分。', '純觀賞時，點食材名稱換組合。'],
        tip: '按 H 切換純畫面，或在網址加上 ?clean=1。',
      },
      en: {
        title: 'Grain ASMR', description: 'Follow wooden chopsticks sorting rice, corn and lentils in a gentle loop.',
        playLabel: 'Watch', howToLabel: 'Controls',
        howToSteps: ['Tap “Your turn” for a 30-second challenge: pick up grains, drag them to a bowl and let go.', 'Rice goes in the left bowl, corn in the right. From your 3rd correct grain in a row, each one earns 1 bonus point.', 'Just watching? Tap the grain names to switch mixes.'],
        tip: 'Press H to hide the controls, or add ?clean=1 to the address.',
      },
      ja: {
        title: '穀物のひととき', description: '木の箸でお米やコーン、豆を仕分けるASMR。',
        playLabel: '見る', howToLabel: '遊び方',
        howToSteps: ['「挑戦してみる」で30秒チャレンジ。つまんで、器までドラッグして、離すだけ。', '左の器にお米、右の器にコーン。3粒目の連続成功から、1粒ごとに1点プラス。', '眺めるだけのときは、食材名をタップすると組み合わせが変わります。'],
        tip: 'Hキーで操作パネルを隠せます。URLに ?clean=1 を付けても同じです。',
      },
      ko: {
        title: '곡물 ASMR', description: '나무젓가락으로 쌀과 옥수수, 콩을 조금씩 나눠요.',
        playLabel: '보기', howToLabel: '사용법',
        howToSteps: ['‘직접 해 보기’를 눌러 30초 도전! 곡물을 집어 그릇까지 끌고 가서 놓으세요.', '왼쪽 그릇엔 쌀, 오른쪽 그릇엔 옥수수. 3알째 연속 성공부터 한 알마다 1점을 더 받아요.', '감상만 할 때는 재료 이름을 누르면 조합이 바뀌어요.'],
        tip: 'H 키를 누르거나 주소에 ?clean=1을 붙이면 조작 패널이 숨겨져요.',
      },
    },
  },
  {
    id: 'marble-loop',
    status: 'playable',
    size: 'half',
    route: 'games/marble-loop/',
    coverImage: 'portal/thumb-marble.jpg',
    copy: {
      'zh-TW': {
        title: '木軌彈珠沙盒',
        description:
          '一台停不下來的胡桃木彈珠機。搖臂把鋼珠一階階舉上去，再讓它滾過漏斗碗、螺旋塔和蛇形槽，每一圈都有點不一樣。',
        playLabel: '用瀏覽器看',
        howToLabel: '玩法說明',
        howToSteps: [
          '打開就會自己一直跑，拖曳可以轉視角，滾輪或雙指可以縮放。',
          '點一下大漏斗碗（或按＋）就會從空中投入一顆鋼珠，最多 14 顆。',
          '「亂數」越高，每圈的速度、路線和碰撞差異越大；「跟拍」會追著一顆鋼珠走。',
        ],
        tip: '想比輸贏就按「彈珠大賽」：押一顆珠子，比賽中推它一把。直播可讓 Twitch 觀眾打 !join 參賽；只當背景就在網址後面加 ?clean=1。',
      },
      en: {
        title: 'Marble Loop',
        description:
          'A walnut marble machine that never stops. Rocker arms lift steel balls step by step, then they roll through a funnel, spiral towers, and a winding groove. No two laps match.',
        playLabel: 'Watch Now',
        howToLabel: 'How to Play',
        howToSteps: [
          'It runs by itself. Drag to look around; scroll or pinch to zoom.',
          'Tap the big funnel (or press +) to drop in another marble, up to 14.',
          'Raise the randomness slider for more varied speeds, routes, and collisions, or use the follow camera to chase one marble.',
        ],
        tip: 'Open Marble race to back a marble and give it one push. Twitch viewers can enter with !join. For a plain stream background, add ?clean=1 to the URL.',
      },
      ja: {
        title: '木のビー玉マシン',
        description:
          '止まらないウォールナットのビー玉マシン。アームが鉄球を一段ずつ持ち上げ、じょうご皿、らせん塔、くねくね溝を転がり落ちます。毎周ちょっとずつ違います。',
        playLabel: 'ブラウザで見る',
        howToLabel: '遊び方',
        howToSteps: [
          '開くだけでずっと動きます。ドラッグで視点を回転、ホイールやピンチで拡大縮小。',
          '大きなじょうご皿をタップ（または＋）すると、鉄球を最大14個まで追加できます。',
          '「ランダム」を上げると速さ・ルート・衝突の差が大きくなり、「追跡」で1個を追いかけます。',
        ],
        tip: '「ビー玉レース」でレースが始まります。Twitchの視聴者は !join で参加できます。配信の背景だけにするなら、URLの末尾に ?clean=1 を付けてください。',
      },
      ko: {
        title: '나무 구슬 머신',
        description:
          '멈추지 않는 호두나무 구슬 머신. 팔이 쇠구슬을 한 단씩 들어 올리면 깔때기, 나선 탑, 구불구불한 홈을 따라 굴러 내려옵니다. 매 바퀴가 조금씩 달라요.',
        playLabel: '브라우저로 보기',
        howToLabel: '플레이 방법',
        howToSteps: [
          '열어 두면 계속 움직입니다. 드래그로 시점을 돌리고 휠이나 두 손가락으로 확대하세요.',
          '큰 깔때기를 누르거나 + 버튼을 누르면 구슬을 최대 14개까지 넣을 수 있습니다.',
          '「무작위」 값을 올리면 속도, 경로, 충돌이 더 다양해지고, 「추적」은 구슬 하나를 따라갑니다.',
        ],
        tip: '방송 배경으로 쓸 때는 주소 끝에 ?clean=1 을 붙이면 버튼이 사라집니다. H 키로도 전환됩니다.',
      },
    },
  },
  {
    "id": "duskwood",
    "status": "playable",
    "size": "half",
    "route": "games/duskwood/",
    "coverImage": "portal/thumb-duskwood.jpg",
    "copy": {
      "zh-TW": {
        "title": "暮森棋譚",
        "description": "在燭光和彩窗下看兩隊棋子交鋒。種樹、砌牆、降下雷擊，或親自帶隊尋找金晶。",
        "playLabel": "進入棋局",
        "howToLabel": "玩法說明",
        "howToSteps": [
          "無限森林每回合擲骰。向上進入前三排，地板就會滑動。森林對戰可開房邀請朋友，地形突變預設開啟。",
          "按「線上開房」後複製邀請連結給一位朋友，輪流擲骰對戰。預設人機對戰，可選四種難度。切換無盡沙盒後，選工具後點棋格，按繼續觀戰。也能切換單人探索或同機雙人。"
        ],
        "tip": "按 H 隱藏介面，適合直播。"
      },
      "en": {
        "title": "Duskwood",
        "description": "Watch a candlelit duel, reshape the forest or hunt for golden shards.",
        "playLabel": "Play",
        "howToLabel": "How to play",
        "howToSteps": [
          "Roll in Endless Forest and move up into the top three rows to scroll the board. Host a forest duel with terrain shifts on by default.",
          "Play the computer at four difficulty levels, or host an online duel and share the invite with one friend. In sandbox mode, pick a tool, tap tiles and resume the loop. Switch to solo exploration or local duels in the top menu."
        ],
        "tip": "Press H to hide controls."
      },
      "ja": {
        "title": "暮れの森の棋譚",
        "description": "ろうそくの光で戦う駒たち。森を作り変えたり、金の結晶を探したりしよう。",
        "playLabel": "遊ぶ",
        "howToLabel": "遊び方",
        "howToSteps": [
          "無限の森では毎ターン出目で行動。上3列へ進むと森が動きます。森林対戦は地形変動が初期設定でオンです。",
          "4段階の難易度でコンピューターと対戦。オンライン対戦の部屋を作り、招待リンクを友達に送れます。道具でマスを編集し、再開して観戦。上のメニューで探索や対人戦にも切り替えられます。"
        ],
        "tip": "H キーで画面の表示を切り替えます。"
      },
      "ko": {
        "title": "황혼의 숲",
        "description": "촛불 아래의 결투를 지켜보거나 숲을 바꾸고 황금 수정을 찾으세요.",
        "playLabel": "플레이",
        "howToLabel": "게임 방법",
        "howToSteps": [
          "끝없는 숲에서 주사위를 굴려 위쪽 세 줄로 전진하면 숲이 움직입니다. 숲 대전은 지형 변동이 기본으로 켜져 있습니다.",
          "네 가지 난이도로 컴퓨터와 대전하거나 방을 만들고 친구에게 초대 링크를 보내세요. 도구로 칸을 편집하고 재개하세요. 상단 메뉴에서 탐험이나 2인 대전도 선택할 수 있습니다."
        ],
        "tip": "H 키로 조작 화면을 숨깁니다."
      }
    }
  },
  {
    id: '1a2b',
    status: 'playable',
    size: 'half',
    route: 'games/1a2b/',
    coverImage: 'portal/thumb-1a2b.jpg', coverHasText: true,
    copy: {
      'zh-TW': {
        title: '1A2B 喵探解碼室',
        description: '看貓咪偵探猜數字、手滑改口，或親自挑戰四位數謎題。',
        playLabel: '開始遊戲',
        howToLabel: '玩法說明',
        howToSteps: ['預設自動連播。按「自己玩」輸入四個不重複的數字。', 'A 表示位置正確，B 表示數字對但位置錯。猜到 4A 即可破案。'],
        tip: '按 H 隱藏控制列，適合直播。',
      },
      'en': {
        title: '1A2B Cat Detective',
        description: 'Watch a 3D cat solve Bulls and Cows or try it yourself.',
        playLabel: 'Play',
        howToLabel: 'How to play',
        howToSteps: ['Select "I\'ll play" and enter four different digits.', 'A means exact, B means misplaced. Get 4A to win.'],
        tip: 'Press H to hide controls.',
      },
      'ja': {
        title: '1A2B 猫探偵',
        description: '猫の推理を見守るか、自分で数字を当てよう。',
        playLabel: '遊ぶ',
        howToLabel: '遊び方',
        howToSteps: ['「自分で解く」を押し、異なる数字を4つ入力。', 'Aは位置も正解、Bは数字のみ正解。4Aでクリア。'],
        tip: 'Hで操作欄を隠せます。',
      },
      'ko': {
        title: '1A2B 고양이 탐정',
        description: '고양이의 추리를 보거나 직접 숫자를 맞혀 보세요.',
        playLabel: '시작',
        howToLabel: '게임 방법',
        howToSteps: ['「직접 풀기」를 누르고 서로 다른 숫자 4개를 입력하세요.', 'A는 위치까지 일치하고 B는 숫자만 일치합니다. 4A면 성공!'],
        tip: 'H로 조작 버튼을 숨겨요.',
      },
    },
  },
  {
    id: 'slice-parade',
    status: 'playable',
    size: 'half',
    route: 'games/slice-parade/',
    coverImage: 'portal/thumb-slice.jpg',
    bestStorageKey: 'slice_parade_best',
    scoreUnit: 'points',
    copy: {
      'zh-TW': {
        title: '切片日和',
        description: '線對準刀口就下刀！食材越來越快，還有貓掌來搗蛋。',
        playLabel: '開始切',
        howToLabel: '玩法說明',
        howToSteps: [
          '點畫面或按空白鍵，切在食材的白線上，越準分數越高。',
          '紅線上有貓掌，忍住別切。',
          '切歪、漏切或切到貓掌扣一顆心，三顆用完就收工。整條全完美可以補心。',
        ],
        tip: '選「只看播放」可以當直播背景，網址加 ?clean=1 會直接播放並隱藏介面。',
      },
      en: {
        title: 'Slice Parade',
        description: 'Chop when the line meets the blade. It keeps getting faster, and a cat keeps getting in the way.',
        playLabel: 'Start slicing',
        howToLabel: 'How to play',
        howToSteps: [
          'Tap or press Space to cut along each white line. Closer cuts score more.',
          'A red line means a cat paw. Hold still.',
          'A bad cut, a missed line or a hit paw costs one of three hearts. A flawless loaf wins one back.',
        ],
        tip: 'Choose Just watch for a stream background, or add ?clean=1 to start playback with the UI hidden.',
      },
      ja: {
        title: 'スライス日和',
        description: '線が包丁に重なったら切ろう。どんどん速くなり、猫の手もジャマしてくる。',
        playLabel: '切り始める',
        howToLabel: '遊び方',
        howToSteps: [
          '画面タップかスペースキーで白い線を切ろう。正確なほど高得点。',
          '赤い線には猫の手が。切らずにガマン。',
          '切り損ね、見逃し、猫の手に当たるとハートが1つ減り、3つなくなると終了。1本すべてパーフェクトで1つ回復。',
        ],
        tip: '「見るだけ」は配信の背景に。URLに ?clean=1 を付けると、UIなしで再生が始まります。',
      },
      ko: {
        title: '슬라이스 키친',
        description: '선이 칼날에 닿는 순간 썰어요. 점점 빨라지고 고양이 발도 방해해요.',
        playLabel: '썰기 시작',
        howToLabel: '게임 방법',
        howToSteps: [
          '화면을 누르거나 스페이스 키로 흰 선을 자르세요. 정확할수록 점수가 높아요.',
          '빨간 선에는 고양이 발이 있어요. 꾹 참으세요.',
          '잘못 썰거나 놓치거나 고양이 발을 치면 하트 3개 중 1개를 잃어요. 한 줄을 모두 완벽하게 썰면 회복해요.',
        ],
        tip: '「보기만 하기」는 방송 배경용이에요. 주소에 ?clean=1 을 붙이면 UI 없이 바로 재생돼요.',
      },
    },
  },
  {
    id: 'tsmc-live',
    status: 'playable',
    size: 'half',
    route: 'games/tsmc-live/',
    coverImage: 'portal/tsmc.svg',
    copy: {
  "zh-TW": {
    "title": "台積電貓咪看盤室",
    "description": "跟著貓主播畫線，猜下一根日 K。",
    "playLabel": "開始看盤",
    "howToLabel": "玩法",
    "howToSteps": [
      "拖曳畫線",
      "跟著貓主播畫線，猜下一根日 K。"
    ],
    "tip": "拖曳畫線"
  },
  "en": {
    "title": "TSMC Cat Cast",
    "description": "Predict the next close with a feline host.",
    "playLabel": "Play",
    "howToLabel": "How to play",
    "howToSteps": [
      "Drag to draw",
      "Predict the next close with a feline host."
    ],
    "tip": "Drag to draw"
  },
  "ja": {
    "title": "猫の株式教室",
    "description": "次の終値を予想しよう。",
    "playLabel": "遊ぶ",
    "howToLabel": "遊び方",
    "howToSteps": [
      "ドラッグで線を引く",
      "次の終値を予想しよう。"
    ],
    "tip": "ドラッグで線を引く"
  },
  "ko": {
    "title": "고양이 주식 교실",
    "description": "다음 종가를 예측하세요.",
    "playLabel": "시작",
    "howToLabel": "게임 방법",
    "howToSteps": [
      "드래그로 선 그리기",
      "다음 종가를 예측하세요."
    ],
    "tip": "드래그로 선 그리기"
  }
},
  },
  ...paperGames,
  {
    id: 'off-time',
    status: 'coming-soon',
    size: 'third',
    coverImage: 'portal/coming/offwork.svg',
    copy: {
      'zh-TW': {
        title: '準時下班',
        description: '17:59 前躲開老闆的視線，偷偷溜出辦公室。',
      },
      en: {
        title: 'On Time Out',
        description: 'Dodge the boss’s glare and sneak out before the clock hits six.',
      },
      ja: {
        title: '定時退社',
        description: '上司の視線をかわして、18時前にこっそり退社しよう。',
      },
      ko: {
        title: '칼퇴 대작전',
        description: '17:59 전에 팀장님 시선을 피해 몰래 사무실을 탈출하세요.',
      },
    },
  },
  {
    id: 'battery-one',
    status: 'coming-soon',
    size: 'third',
    coverImage: 'portal/coming/battery.svg',
    copy: {
      'zh-TW': {
        title: '電量 1%',
        description: '只剩 1% 電，要在城市裡找到充電座，每個動作都會扣電。',
      },
      en: {
        title: 'Battery at 1%',
        description: 'One percent left. Find a charger across the city before your phone goes dark.',
      },
      ja: {
        title: 'バッテリー残り1%',
        description: '残りわずか1%。街中の充電スポットを探し出せ。',
      },
      ko: {
        title: '배터리 1%',
        description: '남은 배터리는 단 1%. 움직일 때마다 닳기 전에 콘센트를 찾으세요.',
      },
    },
  },
  {
    id: 'melt-run',
    status: 'coming-soon',
    size: 'third',
    coverImage: 'portal/coming/icecream.svg',
    copy: {
      'zh-TW': {
        title: '融化冰淇淋',
        description: '走回家的路上，不讓甜筒滴到地上。',
      },
      en: {
        title: 'Melt Run',
        description: 'Walk home without letting your cone drip a single drop.',
      },
      ja: {
        title: '溶けちゃう前に',
        description: '帰り道、ソフトクリームを一滴も垂らさずに帰ろう。',
      },
      ko: {
        title: '녹기 전에 집으로',
        description: '집에 가는 길, 아이스크림이 한 방울도 떨어지지 않게 지켜내세요.',
      },
    },
  },
  {
    id: 'three-minute-noodles',
    status: 'coming-soon',
    size: 'quarter',
    coverImage: 'portal/coming/noodle.svg',
    copy: {
      'zh-TW': {
        title: '泡麵三分鐘',
        description: '不准看時鐘，憑感覺在剛好三分鐘時掀蓋。',
      },
      en: {
        title: 'Three-Minute Noodles',
        description: 'No clock allowed. Lift the lid at exactly three minutes.',
      },
      ja: {
        title: '3分ラーメン',
        description: '時計なしで、ちょうど3分でフタを開けよう。',
      },
      ko: {
        title: '컵라면 3분 감각',
        description: '시계 금지! 오직 감으로 정확히 3분이 되었을 때 뚜껑을 여세요.',
      },
    },
  },
  {
    id: 'five-more-minutes',
    status: 'coming-soon',
    size: 'quarter',
    coverImage: 'portal/coming/snooze.svg',
    copy: {
      'zh-TW': {
        title: '再睡五分鐘',
        description: '一直按貪睡鍵，賭自己不會遲到。',
      },
      en: {
        title: 'Five More Minutes',
        description: 'Keep smacking snooze and bet you won’t be late.',
      },
      ja: {
        title: 'あと5分だけ',
        description: 'スヌーズを押し続けて、遅刻しないか賭けよう。',
      },
      ko: {
        title: '5분만 더',
        description: '알람 다시 울림을 계속 누르며 지각하지 않길 도박하세요.',
      },
    },
  },
  {
    id: 'left-on-read',
    status: 'coming-soon',
    size: 'quarter',
    coverImage: 'portal/coming/readnoreply.svg',
    copy: {
      'zh-TW': {
        title: '已讀不回',
        description: '在對方的「輸入中…」消失之前，選對那一句回覆。',
      },
      en: {
        title: 'Left on Read',
        description: 'Pick the perfect reply before the typing dots vanish.',
      },
      ja: {
        title: '既読スルー',
        description: '「入力中…」が消える前に、ベストな返信を選ぼう。',
      },
      ko: {
        title: '읽씹 위기',
        description: '상대의 “입력 중…”이 사라지기 전에 완벽한 답장을 고르세요.',
      },
    },
  },
  {
    id: 'one-bar-left',
    status: 'coming-soon',
    size: 'quarter',
    coverImage: 'portal/coming/signal.svg',
    copy: {
      'zh-TW': {
        title: '訊號剩一格',
        description: '把手機舉在唯一有訊號的角落，等影片上傳到 100%。',
      },
      en: {
        title: 'One Bar Left',
        description: 'Hold your phone at the only spot with signal until the upload hits 100%.',
      },
      ja: {
        title: '電波1本',
        description: '電波の入る場所で、動画のアップロードが100%になるまで耐えよう。',
      },
      ko: {
        title: '안테나 한 칸',
        description: '신호가 잡히는 유일한 구석에 폰을 들고 업로드 100%까지 버티세요.',
      },
    },
  },
  {
    id: 'door-dash',
    status: 'coming-soon',
    size: 'wide',
    coverImage: 'portal/coming/elevator.svg',
    copy: {
      'zh-TW': {
        title: '電梯關門衝刺',
        description: '衝向正在關門的電梯，趕在門縫合上前擠進去。',
      },
      en: {
        title: 'Door Dash',
        description: 'Sprint at the closing elevator and squeeze in before the doors meet.',
      },
      ja: {
        title: 'ドア閉まる前に',
        description: '閉まりかけのエレベーターへダッシュ！ドアが閉まる前に滑り込め。',
      },
      ko: {
        title: '엘리베이터 문틈 질주',
        description: '닫히는 엘리베이터를 향해 전력 질주해 문이 닫히기 전에 쏙 들어가세요.',
      },
    },
  },
  {
    id: 'price-tag-peel',
    status: 'coming-soon',
    size: 'wide',
    coverImage: 'portal/coming/pricetag.svg',
    copy: {
      'zh-TW': {
        title: '撕價格標籤',
        description: '一次撕乾淨，不留一點殘膠。',
      },
      en: {
        title: 'Price Tag Peel',
        description: 'Peel the price tag in one clean tear, leaving zero residue.',
      },
      ja: {
        title: '値札はがし',
        description: '一気に剥がして、のりを残さず完璧に。',
      },
      ko: {
        title: '가격표 한 방에 떼기',
        description: '끈끈이 한 점 남기지 않고 한 번에 깔끔하게 떼어내세요.',
      },
    },
  },
];
