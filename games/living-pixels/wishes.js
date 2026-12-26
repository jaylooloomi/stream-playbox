import { makeRandom } from "./night.js";
import { names, slots } from "./plan.js";

const neighbors = [
  ["阿泉", 0x63c6ea, "剛收網，想歇一會兒。"],
  ["小滿", 0xff729a, "想找一處畫夜景的角落。"],
  ["白叔", 0xffb749, "送完最後一封信，想在河邊坐坐。"],
  ["桃子", 0xa792ff, "今晚想約朋友來看星星。"],
  ["阿澄", 0x47d9bf, "下了船，想在岸上走走。"],
  ["千夏", 0xf78658, "想找個地方等晚歸的家人。"],
  ["阿墨", 0x9381ee, "今晚要寫一首河港的詩。"],
  ["小雨", 0x9edd67, "想在橋邊聽水聲。"],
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
