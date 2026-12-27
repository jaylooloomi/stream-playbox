import { names } from './art';
function language() {
  try {
    const lang = localStorage.getItem('pawty_portal_locale');
    if (lang === 'en' || lang === 'ja' || lang === 'ko') return lang;
  } catch {
    /* use default */
  }
  return 'zh-TW';
}
export const lang = language();
export function local(zh: string, en: string, ja: string, ko: string) {
  return { 'zh-TW': zh, en, ja, ko }[lang];
}
export const labels =
  lang === 'zh-TW'
    ? names
    : local(
        '',
        'Heart Cat Star Infinity Rainbow Pulse Fish House Umbrella Peaks Crown Boat Bow Smile Book Tent Cup Apple Moon Flower Bulb Key Car Tree',
        'ハート ネコ 星 無限 虹 鼓動 魚 家 傘 山 王冠 ヨット リボン 笑顔 本 テント カップ リンゴ 月 花 電球 カギ 車 ツリー',
        '하트 고양이 별 무한대 무지개 심장박동 물고기 집 우산 산 왕관 요트 리본 미소 책 텐트 컵 사과 달 꽃 전구 열쇠 자동차 트리',
      ).split(' ');
export const numberLabel = (n: number) =>
  local('第 ' + n + ' 題', '#' + n, '第' + n + '問', n + '번');
export const chat = local(
  '留言猜 1、2、3',
  'Chat · 1, 2 or 3?',
  'コメントで 1・2・3',
  '채팅에 1, 2, 3',
);
export const points = (n: number) =>
  local(n + ' 分', n + ' pts', n + '点', n + '점');
export function countdownLabel(n: number, guessing: boolean) {
  return guessing
    ? local(
        n + ' 秒揭曉',
        'Reveal in ' + n + 's',
        'あと' + n + '秒で正解発表',
        n + '초 후 공개',
      )
    : local(
        n + ' 秒換題',
        'Next in ' + n + 's',
        '次まで' + n + '秒',
        n + '초 후 다음 문제',
      );
}
