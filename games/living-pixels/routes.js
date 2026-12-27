import { t } from "./locale.js";
import { makeRandom } from "./night.js";
export const sites = [
  { name: t("潮音塔", "Tower", "潮音塔", "등대"), x: -30, z: -5, clue: t("西北岸，白塔下的紅光", "NW · red glow by the white tower", "北西、白い塔の赤い光", "북서쪽 흰 등대 아래 붉은빛") },
  { name: t("朱鳥居", "Gate", "鳥居", "홍문"), x: 30, z: -5, clue: t("東北岸，兩根朱紅門柱", "NE · two red gateposts", "北東、朱色の門柱が二本", "북동쪽 붉은 기둥 두 개") },
  { name: t("竹月園", "Grove", "竹林", "대숲"), x: -30, z: 5, clue: t("西南岸，竹葉沙沙響", "SW · rustling bamboo", "南西、竹の葉の音", "남서쪽 대나무 잎 소리") },
  { name: t("風車埠", "Mill", "風車", "풍차"), x: 30, z: 5, clue: t("東南岸，四片轉動的帆", "SE · four spinning sails", "南東、回る四枚の羽根", "남동쪽 돌아가는 날개 네 개") },
];
export const bridges = [-28, -14, 0, 14, 28];
export function bridge(x) {
  return Math.max(-28, Math.min(28, Math.round(x / 14) * 14));
}
export function mission(seed) {
  const from = (seed >>> 4) % 4;
  return { from, to: from ^ 2 ^ ((seed >>> 8) & 1) };
}
// Compare both banks. The closest bridge on this bank can be a long detour.
function crossingRoute(x, z, goal) {
  let via, distance = Infinity;
  for (const deck of bridges) {
    const length =
      Math.hypot(x - deck, Math.abs(z) - 2) + 4 +
      Math.hypot(goal.x - deck, Math.abs(goal.z) - 2);
    if (length < distance) {
      distance = length;
      via = deck;
    }
  }
  return { via, distance };
}
export function nearestLamp(pos, lights) {
  let closest, distance = Infinity;
  for (const lamp of lights) {
    if (lamp.on) continue;
    const length = Math.abs(pos.z) < 2
      ? Math.abs(pos.z - Math.sign(lamp.z) * 2) +
        Math.hypot(bridge(pos.x) - lamp.x, Math.abs(lamp.z) - 2)
      : pos.z * lamp.z > 0
        ? Math.hypot(pos.x - lamp.x, pos.z - lamp.z)
        : crossingRoute(pos.x, pos.z, lamp).distance;
    if (length < distance) {
      distance = length;
      closest = lamp;
    }
  }
  return closest;
}

export function waypoint(pos, goal) {
  const target = goal.clone();
  target.x = Math.min(34, Math.max(-34, target.x));
  target.z = Math.min(7, Math.max(-7, target.z));
  if (Math.abs(target.z) < 2) target.x = bridge(target.x);
  const crossing = bridge(pos.x);
  if (Math.abs(pos.z) < 2) {
    if (Math.abs(target.z) < 2 && crossing === target.x) return target;
    return target.set(crossing, 0, Math.sign(target.z || pos.z || 1) * 2.25);
  }
  if (pos.z * target.z <= 0 || Math.abs(target.z) < 2) {
    const entry = Math.abs(target.z) < 2
      ? target.x
      : crossingRoute(pos.x, pos.z, target).via;
    if (Math.abs(pos.x - entry) > 0.001)
      return target.set(entry, 0, Math.sign(pos.z) * 2);
    target.x = entry;
  }
  return target;
}

// Project ground directions using the current camera height and its
// horizontal and downward screen axes before choosing one of eight arrows.
function bearing(dx, dz, height) {
  const right = 26 * dx - 6 * dz;
  const down = (6 * dx + 26 * dz) * height / Math.hypot(6, height, 26);
  return "→↘↓↙←↖↑↗"[(8 + Math.round(Math.atan2(down, right) * 4 / Math.PI)) % 8];
}

export function navigationHint(pos, target, label = t("青燈", "Light", "青い灯り", "등불"), height = 21) {
  if (!target) return "";
  const dx = target.x - pos.x, dz = target.z - pos.z;
  if (Math.abs(pos.z) < 2) {
    return t("過橋 ", "Cross ", "渡る ", "건너기 ") + (dz > 0 ? "↓" : "↑");
  }
  if (pos.z * target.z < 0) {
    const entry = crossingRoute(pos.x, pos.z, target).via;
    if (Math.abs(pos.x - entry) <= 1.5) return t("過橋 ", "Cross ", "渡る ", "건너기 ") + (dz > 0 ? "↓" : "↑");
    return t("橋頭 ", "Bridge ", "橋へ ", "다리 ") + bearing(entry - pos.x, Math.sign(pos.z) * 2 - pos.z, height);
  }
  return label + " " + bearing(dx, dz, height);
}

// Keep map IDs stable. Pick a separate, reproducible order for the tour.
// Avoid long empty runs while still letting players see both banks early.
export function tourOrder(seed, lights) {
  const random = makeRandom(seed);
  const remaining = lights.slice(),
    order = [];
  let x = -4,
    z = -4;
  while (remaining.length) {
    const costs = remaining.map((l) => {
      const distance =
        z * l.z > 0
          ? Math.hypot(l.x - x, l.z - z)
          : crossingRoute(x, z, l).distance;
      return distance + random() * 26;
    });
    const i = costs.indexOf(Math.min(...costs));
    const [next] = remaining.splice(i, 1);
    order.push(next);
    x = next.x;
    z = next.z;
  }
  return order;
}
