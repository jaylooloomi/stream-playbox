import { t as translate } from "./locale.js";
import { makeRandom } from "./night.js";
import { names, slots } from "./plan.js";

const neighbors = [
  [translate("阿泉", "Quan", "泉", "취안"), 0x63c6ea, translate("剛收網，想歇一會兒。", "Nets are in. Time for a break.", "網を引いたし、ひと休みしよう。", "그물을 걷었으니 좀 쉴까.")],
  [translate("小滿", "Man", "満", "만"), 0xff729a, translate("想找一處畫夜景的角落。", "I need a quiet spot to paint the night.", "夜景を描ける場所を探してるの。", "야경을 그릴 곳을 찾고 있어.")],
  [translate("白叔", "Bai", "白さん", "바이"), 0xffb749, translate("送完最後一封信，想在河邊坐坐。", "Mail delivered! I could sit by the river.", "配達が終わった。川辺で座りたいな。", "배달 끝! 강가에 앉고 싶어.")],
  [translate("桃子", "Momo", "桃子", "모모"), 0xa792ff, translate("今晚想約朋友來看星星。", "Let’s invite friends to see the stars.", "今夜は友達と星を見たいな。", "친구랑 별을 보고 싶어.")],
  [translate("阿澄", "Cheng", "澄", "청"), 0x47d9bf, translate("下了船，想在岸上走走。", "Back on shore. How about a stroll?", "船を降りたし、岸を歩こうかな。", "배에서 내렸으니 강가를 걷자.")],
  [translate("千夏", "Chinatsu", "千夏", "치나쓰"), 0xf78658, translate("想找個地方等晚歸的家人。", "I’m waiting for my family to come home.", "家族の帰りを待てる場所がほしい。", "가족을 기다릴 곳이 필요해.")],
  [translate("阿墨", "Mo", "墨", "모"), 0x9381ee, translate("今晚要寫一首河港的詩。", "Tonight I’ll write a poem about the harbor.", "今夜は港の詩を書こう。", "오늘은 항구에 대한 시를 쓸 거야.")],
  [translate("小雨", "Yu", "小雨", "위"), 0x9edd67, translate("想在橋邊聽水聲。", "I’d love to hear the river by the bridge.", "橋のそばで水の音を聞きたい。", "다리 옆에서 물소리를 듣고 싶어.")],
];
const pairs = [
  [3, 4],
  [1, 2],
  [4, 6],
  [2, 5],
  [3, 1],
  [4, 5],
  [2, 6],
  [1, 5],
];
export function requests(seed) {
  const random = makeRandom(seed ^ 0x51ac187);
  const order = pairs.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return neighbors.map(([name, color, greeting], row) => ({
    row,
    name,
    color,
    greeting,
    pair: order[row],
    phase: random() * 6.28,
    speed: 1.1 + random() * 0.54,
    center: slots[row * 3 + 1].x,
    side: slots[row * 3].side,
    get wish() {
      return this.pair.map((k) => names[k]).join(" ＋ ");
    },
  }));
}
export function match(plan, request) {
  const start = request.row * 3;
  const [a, b] = request.pair;
  for (let i = start; i < start + 2; i++) {
    const left = Number(plan[i]),
      right = Number(plan[i + 1]);
    if (left === a && right === b) return i;
    if (left === b && right === a) return i + 1;
  }
  return -1;
}
export function residentTarget(person, plan, time) {
  const seat = match(plan, person);
  if (seat !== -1) return { x: slots[seat].x, z: person.side * 5.27, seat };
  const path = time * person.speed + person.phase;
  const x = person.center + Math.abs((path % 16) - 8) - 4;
  return { x, z: person.side * (3.3 + 0.45 * Math.sin(path * 0.75)), seat };
}
export function visitPoint(person, plan) {
  const seat = match(plan, person);
  if (seat < 0) return null;
  return { x: slots[seat].x + 1.65, z: person.side * 4.12 };
}
export function savedCount(bits) {
  return (bits & 255).toString(2).split("1").length - 1;
}
