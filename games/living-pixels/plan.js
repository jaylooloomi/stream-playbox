import { t as translate } from "./locale.js";
export const districts = [-21, -7, 7, 21];
export const names = [
  translate("空地", "Empty", "空き地", "빈자리"),
  translate("燈籠架", "Lantern", "灯籠", "등불"),
  translate("花車", "Flowers", "花車", "꽃수레"),
  translate("茶攤", "Tea stall", "茶屋", "찻집"),
  translate("長椅", "Bench", "ベンチ", "벤치"),
  translate("風鈴門", "Chimes", "風鈴", "풍경"),
  translate("盆松", "Bonsai", "盆栽", "분재"),
];
export const slots = districts.flatMap((center, district) =>
  [-1, 1].flatMap((side) =>
    [-2.45, 0, 2.45].map((offset) => ({
      district,
      x: center + offset,
      z: side * 6.45,
      side,
    })),
  ),
);
export const blank = "0".repeat(slots.length);
// Horizontal moves follow one bank through all four districts.
export function adjacentSlot(index, key) {
  const { district, side } = slots[index];
  const column = index % 3;
  if (key === "ArrowUp") return district * 6 + column;
  if (key === "ArrowDown") return district * 6 + column + 3;
  const step = key === "ArrowLeft" ? -1 : 1;
  const width = districts.length * 3;
  const next = (district * 3 + column + step + width) % width;
  return Math.floor(next / 3) * 6 + (side > 0 ? 3 : 0) + next % 3;
}
export function validPlan(plan) {
  return (
    typeof plan === "string" &&
    plan.length === slots.length &&
    /^[0-6]+$/.test(plan)
  );
}
export function change(plan, index, kind) {
  if (
    !validPlan(plan) ||
    !Number.isInteger(index) ||
    !slots[index] ||
    !Number.isInteger(kind) ||
    !names[kind]
  )
    return plan;
  return plan.slice(0, index) + kind + plan.slice(index + 1);
}
export const quayKey = "glyph-harbor.quay.v1";
export function workshopState(storage, shared) {
  let home = blank;
  let persisted = true;
  try {
    const raw = storage.getItem(quayKey);
    if (validPlan(raw)) home = raw;
  } catch {
    persisted = false;
  }
  let visiting = validPlan(shared);
  let plan = visiting ? shared : home;
  const history = [];

  function refresh() {
    // Preserve guest edits and unsaved changes if browser storage failed.
    if (visiting || !persisted) return false;
    try {
      const raw = storage.getItem(quayKey);
      const latest = raw === null ? blank : raw;
      if (!validPlan(latest) || latest === plan) return false;
      plan = latest;
      history.length = 0;
      return true;
    } catch {
      return false;
    }
  }

  function save(next) {
    plan = next;
    if (visiting) return;
    try {
      storage.setItem(quayKey, plan);
      persisted = true;
    } catch {
      persisted = false;
    }
  }
  return {
    refresh,
    get plan() {
      return plan;
    },
    get visiting() {
      return visiting;
    },
    get persisted() {
      return persisted;
    },
    get canUndo() {
      return history.length > 0;
    },
    place(index, kind) {
      refresh();
      const next = change(plan, index, kind);
      if (next === plan) return false;
      history.push(plan);
      if (history.length > 64) history.shift();
      save(next);
      return true;
    },
    undo() {
      refresh();
      if (history.length) save(history.pop());
    },
    leave() {
      if (visiting) {
        history.length = 0;
        plan = home;
        visiting = false;
        refresh();
      }
    },
  };
}
