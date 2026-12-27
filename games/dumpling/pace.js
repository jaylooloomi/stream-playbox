const grades = [20, 70, 100];

export function finalStep(total, score) {
  const need = total - score;
  const win = grades.find(points => points > need);
  if (win === 20) return "任一檔都勝";
  if (need === 100) return "100 分追平";
  if (!win) return "最高 " + (score + 100) + " 分";
  if (grades.includes(need)) return need + " 平・" + win + " 勝";
  return win + " 分勝出";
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
