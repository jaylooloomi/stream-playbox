import type { Look } from './look';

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
  '莓紅', '珊瑚', '奶黃', '薄荷', '晴藍', '紫藤', '葡萄', '奶白',
  '櫻粉', '蜜桃', '香草', '青瓷', '冰藍', '丁香', '芋泥', '雪白',
  '酒紅', '磚橘', '琥珀', '松綠', '靛藍', '鳶尾', '桑葚', '墨黑',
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
  label: [tip, middle, root].map((i) => colorNames[i]).join('、'),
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
