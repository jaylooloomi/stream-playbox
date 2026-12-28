import type { Look } from './look';
import { tr } from './lang';

export const colors = [
  '#cf4563',
  '#f48a79',
  '#ffd373',
  '#77b99f',
  '#629ce6',
  '#b57de3',
  '#694066',
  '#fff3e9',
  '#e9a1b4', '#ffbca5', '#f9e4af', '#b7e4cf',
  '#b2dff4', '#d8c6f6', '#bfa9b6', '#fffdfa',
  '#8e2242', '#aa5038', '#b48546', '#17635b',
  '#234779', '#57368c', '#372438', '#20212d',
];
export const colorNames = [
  tr('莓紅'), tr('珊瑚'), tr('奶黃'), tr('薄荷'), tr('晴藍'), tr('紫藤'), tr('葡萄'), tr('奶白'),
  tr('櫻粉'), tr('蜜桃'), tr('香草'), tr('青瓷'), tr('冰藍'), tr('丁香'), tr('芋泥'), tr('雪白'),
  tr('酒紅'), tr('磚橘'), tr('琥珀'), tr('松綠'), tr('靛藍'), tr('鳶尾'), tr('桑葚'), tr('墨黑'),
];

// Tip, middle, cuticle and accent indices into the same tray used by players.
const gradients = [
  [0, 1, 9, 7], [3, 11, 12, 19], [5, 8, 13, 15],
  [4, 3, 11, 15], [1, 2, 10, 16],
  [8, 9, 7, 16], [11, 12, 15, 19], [13, 14, 8, 6],
  [12, 13, 15, 20], [10, 9, 8, 17],
  [16, 0, 8, 10], [19, 3, 11, 7], [22, 21, 5, 13],
  [20, 4, 12, 15], [23, 17, 18, 2],
  [20, 21, 8, 10], [19, 4, 13, 15], [21, 5, 9, 10],
  [23, 20, 3, 12], [22, 16, 2, 7],
];

export const bases = gradients.map(([tip, middle, root]) => ({
  shades: [colors[tip], colors[middle], colors[root]],
  label: tr`${colorNames[tip]}、${colorNames[middle]}、${colorNames[root]}`,
}));

export function nailColors(look: Look, palette: string[]) {
  if (look.version === 4) {
    const index = look.pack * 5 + look.palette;
    const accent = gradients[index][3];
    return {
      shades: bases[index].shades,
      french: colors[accent],
      pearl: colors[accent],
    };
  }
  return {
    shades: [
      palette[1],
      look.style === 2 ? palette[2] : palette[1],
      look.style === 0 ? palette[4] : palette[0],
    ],
    french: palette[4],
    pearl: palette[1],
  };
}
