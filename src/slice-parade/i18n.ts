export const LOCALES = ['zh-TW', 'en', 'ja', 'ko'] as const;
export type Locale = (typeof LOCALES)[number];
export const LABELS: Record<Locale, string> = {
  'zh-TW': '繁體中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
};
const PORTAL_KEY = 'pawty_portal_locale';
const GAME_KEY = 'pawty_locale';
const known = (x: string | null): x is Locale =>
  LOCALES.includes(x as Locale);

export function pickLocale(...candidates: (string | null)[]): Locale {
  return candidates.find(known) ?? 'zh-TW';
}
export function detectLocale(): Locale {
  const asked = new URLSearchParams(location.search).get('lang');
  try {
    return pickLocale(
      asked,
      localStorage.getItem(PORTAL_KEY),
      localStorage.getItem(GAME_KEY),
    );
  } catch {
    return pickLocale(asked);
  }
}
export function saveLocale(locale: Locale) {
  try {
    localStorage.setItem(PORTAL_KEY, locale);
    // The older games that read this key have no Korean.
    if (locale !== 'ko') localStorage.setItem(GAME_KEY, locale);
  } catch {
    /* Private mode: the choice lasts for this visit. */
  }
}

const zh = {
  title: '切片日和',
  lead: '線對準刀口，就下刀！',
  rules: [
    '點畫面或按空白鍵，切在食材的白線上。',
    '紅線上有貓掌，忍住別切！',
    '切歪、漏切或切到貓掌會扣一顆心。整條全完美可以補心。',
  ],
  start: '開始切',
  watch: '只看播放',
  lobby: '回大廳',
  language: '語言',
  pause: '暫停',
  play: '播放',
  next: '換食材',
  clean: '淨空',
  challenge: '挑戰',
  paused: '暫停中',
  resume: '繼續',
  again: '再切一次',
  quit: '結束',
  over: '收工！',
  score: '分數',
  best: '最高分',
  record: '新紀錄！',
  combo: '連擊',
  bestCombo: '最長連擊',
  rate: '完美率',
  mute: '關閉音效',
  unmute: '開啟音效',
  hearts: '剩餘愛心',
  pawHint: '貓掌來了，紅線別切！',
  flawless: '整條全完美！',
  grade: {
    perfect: '完美！',
    good: '不錯',
    early: '太早了',
    late: '太晚了',
    missed: '漏切了',
    paw: '喵！！',
    dodge: '忍住了！',
  },
  ranks: ['洗碗工讀生', '備料小幫手', '砧板熟手', '二廚', '切片職人'],
  foods: [
    '甜橙', '綠奇異果', '紅心西瓜', '瑞士巧克力捲', '黃檸檬', '櫛瓜', '義式臘腸',
    '紅寶石葡萄柚', '抹茶生乳捲', '黃金奇異果', '萊姆', '黃肉西瓜', '草莓奶油捲',
    '法國麵包', '白肉火龍果', '鮭魚腹', '可可千層', '紫洋蔥', '蜜桃果凍', '鮭魚小卷',
    '切達起司',
  ],
};
export type Copy = typeof zh;
export const COPY: Record<Locale, Copy> = {
  'zh-TW': zh,
  en: {
    title: 'Slice Parade',
    lead: 'Chop when the line meets the blade!',
    rules: [
      'Tap or press Space to cut along each white line.',
      'A red line means a cat paw. Hold still!',
      'A bad cut, a missed line or a hit paw costs a heart. A flawless loaf wins one back.',
    ],
    start: 'Start slicing',
    watch: 'Just watch',
    lobby: 'Lobby',
    language: 'Language',
    pause: 'Pause',
    play: 'Play',
    next: 'Next food',
    clean: 'Hide UI',
    challenge: 'Challenge',
    paused: 'Paused',
    resume: 'Resume',
    again: 'Slice again',
    quit: 'Quit',
    over: 'Shift over!',
    score: 'Score',
    best: 'Best',
    record: 'New record!',
    combo: 'combo',
    bestCombo: 'Longest combo',
    rate: 'Perfect cuts',
    mute: 'Mute sound',
    unmute: 'Turn sound on',
    hearts: 'Hearts left',
    pawHint: 'Cat paw! Leave the red line alone.',
    flawless: 'Flawless loaf!',
    grade: {
      perfect: 'Perfect!',
      good: 'Good',
      early: 'Too early',
      late: 'Too late',
      missed: 'Missed',
      paw: 'MEOW!!',
      dodge: 'Nice restraint!',
    },
    ranks: ['Dishwasher', 'Prep helper', 'Steady hand', 'Sous-chef', 'Slicing master'],
    foods: [
      'Orange', 'Green kiwi', 'Red watermelon', 'Chocolate roll', 'Lemon', 'Zucchini',
      'Salami', 'Ruby grapefruit', 'Matcha roll', 'Golden kiwi', 'Lime',
      'Yellow watermelon', 'Strawberry roll', 'Baguette', 'Dragon fruit', 'Salmon belly',
      'Cocoa layer cake', 'Red onion', 'Peach jelly', 'Salmon roll', 'Cheddar',
    ],
  },
  ja: {
    title: 'スライス日和',
    lead: '線が包丁に重なったら、今だ！',
    rules: [
      '画面タップかスペースキーで、白い線を切ろう。',
      '赤い線には猫の手が。切らずにガマン！',
      '切り損ね、見逃し、猫の手に当たるとハートが1つ減ります。1本すべてパーフェクトで1つ回復。',
    ],
    start: '切り始める',
    watch: '見るだけ',
    lobby: 'ロビーへ',
    language: '言語',
    pause: '一時停止',
    play: '再生',
    next: '次の食材',
    clean: 'UIを隠す',
    challenge: '挑戦',
    paused: '一時停止中',
    resume: '続ける',
    again: 'もう一度',
    quit: 'やめる',
    over: '本日終了！',
    score: 'スコア',
    best: 'ベスト',
    record: '新記録！',
    combo: 'コンボ',
    bestCombo: '最長コンボ',
    rate: 'パーフェクト率',
    mute: '音を消す',
    unmute: '音を出す',
    hearts: '残りハート',
    pawHint: '猫の手だ！赤い線は切らないで。',
    flawless: '1本まるごとパーフェクト！',
    grade: {
      perfect: 'パーフェクト！',
      good: 'いいね',
      early: '早すぎ',
      late: '遅すぎ',
      missed: '見逃し',
      paw: 'ニャッ！！',
      dodge: 'よくガマンした！',
    },
    ranks: ['皿洗い見習い', '仕込み係', 'まな板の達者', '副料理長', 'スライス職人'],
    foods: [
      'オレンジ', 'グリーンキウイ', '赤いスイカ', 'チョコロール', 'レモン', 'ズッキーニ',
      'サラミ', 'ルビーグレープフルーツ', '抹茶ロール', 'ゴールドキウイ', 'ライム',
      '黄色いスイカ', 'いちごロール', 'バゲット', 'ドラゴンフルーツ', 'サーモンハラス',
      'ココアミルクレープ', '紫玉ねぎ', '桃ゼリー', 'サーモン巻き', 'チェダーチーズ',
    ],
  },
  ko: {
    title: '슬라이스 키친',
    lead: '선이 칼날에 닿는 순간 썰어요!',
    rules: [
      '화면을 누르거나 스페이스 키로 흰 선을 자르세요.',
      '빨간 선에는 고양이 발이 있어요. 꾹 참으세요!',
      '잘못 썰거나 놓치거나 고양이 발을 치면 하트가 줄어요. 한 줄을 모두 완벽하게 썰면 하트를 회복해요.',
    ],
    start: '썰기 시작',
    watch: '보기만 하기',
    lobby: '로비로',
    language: '언어',
    pause: '일시정지',
    play: '재생',
    next: '다음 재료',
    clean: 'UI 숨기기',
    challenge: '도전',
    paused: '일시정지',
    resume: '계속하기',
    again: '다시 썰기',
    quit: '그만하기',
    over: '영업 종료!',
    score: '점수',
    best: '최고 점수',
    record: '신기록!',
    combo: '콤보',
    bestCombo: '최장 콤보',
    rate: '완벽 비율',
    mute: '소리 끄기',
    unmute: '소리 켜기',
    hearts: '남은 하트',
    pawHint: '고양이 발이다! 빨간 선은 자르지 마세요.',
    flawless: '한 줄 모두 완벽!',
    grade: {
      perfect: '완벽해요!',
      good: '좋아요',
      early: '너무 빨라요',
      late: '너무 늦어요',
      missed: '놓쳤어요',
      paw: '야옹!!',
      dodge: '잘 참았어요!',
    },
    ranks: ['설거지 알바', '재료 손질 보조', '능숙한 칼솜씨', '부주방장', '썰기 장인'],
    foods: [
      '오렌지', '그린키위', '빨간 수박', '초코 롤케이크', '레몬', '주키니', '살라미',
      '루비 자몽', '말차 롤케이크', '골드키위', '라임', '노란 수박', '딸기 롤케이크',
      '바게트', '용과', '연어 뱃살', '코코아 크레이프 케이크', '적양파', '복숭아 젤리',
      '연어 김밥', '체더 치즈',
    ],
  },
};
