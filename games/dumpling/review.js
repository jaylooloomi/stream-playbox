import { orderFor } from "./order.js";
import { tr } from "./lang.js";

export const recipeId = ({ flavor, round, rolled }) =>
  rolled ? 12 + flavor : flavor * 2 + Number(round);
export const stampKey = "dumpling.stamps.v1";

export function readStamps(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed))
      return new Set(
        parsed.filter((n) => Number.isInteger(n) && n >= 0 && n < 18),
      );
  } catch {}
  return new Set();
}

export function completePiece(item, steps, stamps) {
  const score = steps.reduce((sum, step) => sum + step.points, 0);
  const id = recipeId(item);
  const fresh = steps.length === 3 && score === 300 && !stamps.has(id);
  if (fresh) stamps.add(id);
  return { id, steps, score, fresh };
}

export function summarize(rows) {
  return {
    rows,
    added: rows.filter((row) => row.fresh).length,
    weakest: rows.findIndex(
      (r) => r.score === Math.min(...rows.map((row) => row.score)),
    ),
  };
}

// Keep the six-digit order sufficient to reconstruct a practice round.
export function practiceCode(id, random = Math.random) {
  return findOrder(id >= 12 ? "R" : "", order => recipeId(order[0]) === id, random);
}

export function shuffleCode(original, last, random = Math.random) {
  const pinned = original ? orderFor(original)[0].flavor : null;
  const previous = last || original;
  const served = new Set(previous ? orderFor(previous).map(item => item.flavor) : []);
  return findOrder("R", order => {
    if (!served.size) return true;
    if (order[0].flavor === pinned || served.has(order[0].flavor)) return false;
    // Each plate has four distinct flavors. Bring both missing ones into
    // the next plate so that two consecutive orders cover all six.
    return order.filter(item => !served.has(item.flavor)).length === 2;
  }, random);
}

function findOrder(prefix, matches, random) {
  const first = Math.floor(random() * 900000);
  for (let n = 0; n < 900000; n++) {
    const code = prefix + String(100000 + ((first + n * 7919) % 900000));
    if (matches(orderFor(code))) return code;
  }
  throw new Error("No matching order");
}

export function correction({ delta, gesture, rolled }, index) {
  if (gesture && index === 1)
    return delta < 0 ? tr("捏褶再滑遠一點") : tr("捏褶少滑一點");
  if (rolled && gesture && index === 2)
    return delta < 0 ? tr("搓圓再多搓一點") : tr("搓圓時早點放開");
  if (gesture && index === 2)
    return delta < 0 ? tr("封口再多按一會") : tr("封口早一點放開");
  const step = tr(["放餡", "捏褶", rolled ? "搓圓" : "封口"][index]);
  return delta < 0 ? tr`${step}再晚一點按` : tr`${step}再早一點按`;
}

export function advice(steps) {
  const lowest = Math.min(...steps.map((s) => s.points));
  if (lowest === 100) return tr("三步全中，拿到這款金印！");
  const index = steps.findIndex((s) => s.points === lowest);
  return correction(steps[index], index);
}
