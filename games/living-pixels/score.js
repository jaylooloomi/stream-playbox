import { t as translate } from "./locale.js";
export const tracks = [
  translate("港燈慢行", "Harbor Stroll", "港の散歩", "항구 산책"),
  translate("巷尾的腳印", "Alley Footprints", "路地の足跡", "골목의 발자국"),
  translate("橋畔茶屋", "Bridge Teahouse", "橋の茶屋", "다리 옆 찻집"),
  translate("六燈夜祭", "Six Lights", "六灯夜祭", "등불 여섯 개"),
  translate("初雪停舟", "First Snow", "初雪の舟", "첫눈과 배"),
  translate("潮汐與蟲鳴", "Tides and Crickets", "潮と虫の声", "물결과 풀벌레"),
];
export function cue({ editing, rescue, festival, snow }) {
  if (editing) return 2;
  if (festival) return 3;
  if (rescue) return 1;
  if (snow) return 4;
  return 0;
}
