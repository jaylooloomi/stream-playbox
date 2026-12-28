import { expect, it } from 'vitest';
import { chooseLocale, translator } from './tr';

const table = `
開始|Start|始める|시작
第 {0} 輪|Round {0}|第{0}ラウンド|{0}라운드
{0} 打敗 {1}|{1} lost to {0}|{0}が{1}に勝利|{0}이(가) {1}을(를) 이김
甲\\|乙|A\\|B|甲\\|乙|가\\|나`;
it('translates plain, inserted and reordered text', () => {
  const { tr } = translator(table, 'en');
  const n = 3;
  expect(tr('開始')).toBe('Start');
  expect(tr`第 ${n} 輪`).toBe('Round 3');
  expect(tr('第 {0} 輪', 0)).toBe('Round 0');
  expect(tr`${'A'} 打敗 ${'B'}`).toBe('B lost to A');
  expect(tr('甲|乙')).toBe('A|B');
  expect(tr(' 開始 ')).toBe(' Start ');
  expect(tr('沒有這句')).toBe('沒有這句');
});
it('leaves Traditional Chinese exactly as written', () => {
  const { tr } = translator(table, 'zh-TW');
  expect(tr`第 ${7} 輪`).toBe('第 7 輪');
});
it('keeps full-width spaces in Chinese and still finds the translation', () => {
  const wide = '左　右 {0}|Left / right {0}|左　右 {0}|좌우 {0}';
  expect(translator(wide, 'zh-TW').tr`左　右 ${1}`).toBe('左　右 1');
  expect(translator(wide, 'en').tr`左　右 ${1}`).toBe('Left / right 1');
});
it('skips unsupported languages', () => {
  expect(chooseLocale('fr', null, 'ko')).toBe('ko');
  expect(chooseLocale(null)).toBe('zh-TW');
});
