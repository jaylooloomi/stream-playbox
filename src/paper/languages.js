import prompts from './prompts.txt?raw';
import raw from './tales.txt?raw';
import { paperCopy } from '../portal/paperCopy';

export const languages = {
  'zh-TW': '繁中',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
};
export const localeKey = 'pawty_portal_locale';
export function currentLanguage() {
  try {
    const code = localStorage.getItem(localeKey);
    if (Object.hasOwn(languages, code)) return code;
  } catch {}
  return 'zh-TW';
}

const strings = {
  language: ['語言', 'Language', '言語', '언어'],
  shelf: ['童話館', 'Library', '本棚', '서재'],
  popUp: ['立體版', 'Pop-up', 'しかけ版', '입체판'],
  halt: ['停止', 'Stop', '停止', '정지'],
  play: ['播放', 'Play', '再生', '재생'],
  pause: ['暫停', 'Pause', '一時停止', '일시 정지'],
  resume: ['繼續', 'Resume', '再開', '계속'],
  replay: ['重播', 'Replay', 'もう一度', '다시 재생'],
  prev: ['上一頁', 'Back', '前のページ', '이전'],
  next: ['下一頁', 'Next', '次のページ', '다음'],
  again: ['再讀一次', 'Restart', '最初へ', '처음으로'],
  tailor: ['訂做我的童話', 'Make it mine', '私だけのお話', '나만의 동화'],
  who: [
    '今晚，誰是小主角？',
    'Who’s the star?',
    '今日の主人公は？',
    '오늘의 주인공은?',
  ],
  name: ['我的名字', 'My name', '名前', '이름'],
  age: ['幾歲了？', 'Age', '年齢', '나이'],
  years: [' 歲', '', '歳', '살'],
  feeling: ['今天的心情', 'How I feel', '今の気持ち', '오늘의 기분'],
  friend: [
    '選一位夢境夥伴',
    'Choose a friend',
    '夢の友達を選ぼう',
    '꿈속 친구 고르기',
  ],
  child: ['小米', 'Mimi', 'ミミ', '미미'],
  mood: [
    '有一點怕黑',
    'a little afraid of the dark',
    '暗いのが少し怖い',
    '어둠이 조금 무서워',
  ],
  create: ['製作我的故事', 'Make my story', 'お話を作る', '내 이야기 만들기'],
  original: [
    '讀原來的故事',
    'Read the original',
    '元のお話に戻る',
    '원래 이야기 읽기',
  ],
  forget: ['清除本書紀錄', 'Clear progress', '記録を消す', '기록 지우기'],
  legacy: ['原版互動體驗', 'Play (Chinese)', '遊ぶ（中国語）', '놀이 (중국어)'],
  loading: [
    '正在準備全書語音…',
    'Loading Jenny’s narration…',
    '七海の朗読を準備中…',
    '선희의 낭독을 준비하고 있어요.',
  ],
  recorded: [
    '曉伊朗讀原作，專屬導讀可一起念。',
    'Jenny reads the original. Read your own prompts together.',
    '七海が原作を読みます。自分だけのガイドは一緒に読んでね。',
    '선희가 원작을 읽어요. 나만의 안내 글은 함께 읽어 주세요.',
  ],
  trip: [
    '專屬童話 · 睡前長篇',
    'Your bedtime story',
    'ふたりのおやすみ物語',
    '둘만의 잠자리 동화',
  ],
  explain: [
    '約 4 分鐘。和夥伴一起當主角，看看今天的心情會變成什麼。暱稱與心情只在本機朗讀，缺少語音時以字幕呈現。',
    'Star together in a four-minute tale. Your name and feelings stay on this device, with captions if a local voice is unavailable.',
    'ふたりが主役の約4分の物語。名前と気持ちは端末内だけで読み上げます。音声がない時は字幕で表示します。',
    '약 4분 동안 둘이 주인공이 돼요. 이름과 마음은 기기 안에서만 읽어요. 기기 음성이 없으면 자막으로 보여 줘요.',
  ],
  device: [
    '使用本機中文語音朗讀專屬故事',
    'Using your device’s English voice.',
    '端末の日本語音声で朗読中です。',
    '기기의 한국어 음성으로 읽고 있어요.',
  ],
  silent: [
    '旁白暫時無法播放，將按文字長度自動翻頁。',
    'English voice unavailable. Captions will continue.',
    '日本語音声が使えないため字幕で続けます。',
    '한국어 음성이 없어 자막으로 계속해요.',
  ],
  end: [
    '故事說完了，晚安。',
    'The end. Good night!',
    'おしまい。おやすみなさい。',
    '이야기 끝. 잘 자요!',
  ],
  invalid: [
    '請填寫內容，不能只有空白',
    'Please enter some text.',
    '空白以外の文字を入力してください。',
    '공백이 아닌 글자를 입력해 주세요.',
  ],
  save: [
    '瀏覽器無法保存進度',
    'Could not save your place.',
    '読書記録を保存できません。',
    '진도를 저장할 수 없어요.',
  ],
  pals: [
    ['月兔', '小熊', '小狐狸'],
    ['Moon Rabbit', 'Bear', 'Fox'],
    ['月うさぎ', 'こぐま', '子ギツネ'],
    ['달토끼', '아기 곰', '아기 여우'],
  ],
  ears: [
    [],
    ['long', 'round', 'pointed'],
    ['長い', '丸い', 'とがった'],
    ['긴', '둥근', '뾰족한'],
  ],
};
export function labels(locale) {
  const i = Object.keys(languages).indexOf(locale);
  return Object.fromEntries(Object.entries(strings).map(([k, v]) => [k, v[i]]));
}
export function translateDefaults(data, t) {
  if (!data) return null;
  const copy = { ...data };
  for (const [field, key] of [
    ['child', 'child'],
    ['feeling', 'mood'],
  ]) {
    if (copy.defaults?.includes(field)) copy[field] = t[key];
  }
  return copy;
}

// Blank lines separate books. Each row is a page, each tilde a narration cue.
const parse = (raw) =>
  raw
    .trim()
    .split(/\r?\n\r?\n/)
    .map((book) => book.split(/\r?\n/).map((row) => row.split('|')));
const volumes = parse(raw),
  tasks = parse(prompts);
export function translatedBook(locale, n) {
  const col = ['en', 'ja', 'ko'].indexOf(locale);
  return {
    tasks: tasks[n - 1].map((row) => row[col]),
    title: paperCopy[locale][n - 1][0],
    pages: volumes[n - 1].map((row) => row[col].split('~')),
  };
}
export function translatedPage(locale, n, page, book, profile, t) {
  const join = locale === 'ja' ? '' : ' ';
  const lines = book.pages[page];
  const plain = { title: book.title, lines, line: lines.join(join), aside: '' };
  if (!profile) return plain;
  const { child, age, feeling, pal } = profile;
  const index = strings.pals[0].indexOf(pal);
  const friend = t.pals[index];
  const adapt = (s) => {
    if (n === 1)
      s = s
        .replaceAll(t.pals[0], friend)
        .replace(t.ears[0] + ' ', t.ears[index] + ' ')
        .replace('長い耳', t.ears[index] + '耳');
    return s.replaceAll(t.child, () => child);
  };
  const cues = lines.map(adapt);
  const last = page === book.pages.length - 1;
  const young = age <= 5;
  const intro = {
    en: child + ' (' + age + ') says, “I feel ' + feeling + '.” ',
    ja: age + '歳の' + child + 'の気持ちは「' + feeling + '」。',
    ko: age + '살 ' + child + '의 마음은 “' + feeling + '”. ',
  };
  const task = book.tasks[page];
  const aside =
    (page === 0 ? intro[locale] : '') +
    {
      en:
        friend +
        ' says, “' +
        child +
        ', ' +
        (young ? 'let’s ' + task + '!' : 'shall we ' + task + '?') +
        (last ? ' Sweet dreams!' : '') +
        '”',
      ja:
        friend +
        '「' +
        child +
        '、' +
        (young ? 'いっしょに' : 'さあ、') +
        task +
        '。' +
        (last ? 'おやすみ！' : '') +
        '」',
      ko:
        friend +
        '의 말 “' +
        child +
        ', ' +
        (young ? '같이 ' : '우리 함께 ') +
        task +
        '.' +
        (last ? ' 잘 자요!' : '') +
        '”',
    }[locale];
  return {
    title: adapt(book.title),
    lines: cues,
    line: cues.join(join),
    aside,
  };
}
