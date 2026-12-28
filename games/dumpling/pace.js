import { tr } from "./lang.js";

const grades = [20, 70, 100];

// Save only completed local plates, never the score from an invitation.
export function replayHistory(storage = () => window.sessionStorage) {
  const key = "dumpling.replays.v1";
  const plates = new Map();
  function remember(code, points) {
    if (typeof code !== "string" || !/^R?[0-9]{6}$/.test(code) ||
        !Array.isArray(points) || points.length !== 12 ||
        !points.every(p => grades.includes(p))) return;
    plates.delete(code);
    plates.set(code, points);
    if (plates.size > 12) plates.delete(plates.keys().next().value);
  }
  try {
    const saved = JSON.parse(storage().getItem(key));
    if (Array.isArray(saved)) {
      for (const row of saved.slice(-12))
        if (Array.isArray(row)) remember(row[0], row[1]);
    }
  } catch {
    // Storage may be unavailable or malformed.
  }
  return {
    recentCodes() {
      return [...plates.keys()].reverse();
    },
    last(code) {
      const points = plates.get(code);
      return points ? { points, score: points.reduce((a, b) => a + b, 0) } : null;
    },
    finish(code, points) {
      remember(code, points);
      try {
        storage().setItem(key, JSON.stringify([...plates]));
      } catch {
        // Continue comparing in memory until navigation.
      }
    },
  };
}

export function finalStep(total, score) {
  const need = total - score;
  const win = grades.find(points => points > need);
  if (win === 20) return tr("任一檔都勝");
  if (need === 100) return tr("100 分追平");
  if (!win) return tr`最高 ${score + 100} 分`;
  if (grades.includes(need)) return tr`${need} 平・${win} 勝`;
  return tr`${win} 分勝出`;
}

export function readPace(hash) {
  const digits = new URLSearchParams(hash.replace(/^#/, "")).get("pace");
  if (!/^[012]{12}$/.test(digits ?? "")) return null;
  return Array.from(digits, (d) => grades[Number(d)]);
}

export function challengeLink(href, code, points) {
  const link = new URL(href);
  link.search = "";
  link.hash = "";
  link.searchParams.set("order", code);
  if (points?.length === 12 && points.every((p) => grades.includes(p)))
    link.hash = "pace=" + points.map((p) => grades.indexOf(p)).join("");
  return link.href;
}

export function comparePace(points, count, score) {
  const total = points.reduce((a, b) => a + b, 0);
  const delta = score - points.slice(0, count).reduce((a, b) => a + b, 0);
  return { total, delta, next: points[count] };
}
