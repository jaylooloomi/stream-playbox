export const tracks = [
  "港燈慢行",
  "巷尾的腳印",
  "橋畔茶屋",
  "六燈夜祭",
  "初雪停舟",
  "潮汐與蟲鳴",
];
export function cue({ editing, rescue, festival, snow }) {
  if (editing) return 2;
  if (festival) return 3;
  if (rescue) return 1;
  if (snow) return 4;
  return 0;
}
