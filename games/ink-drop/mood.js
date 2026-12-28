// Words for the handwriting, chosen only from what the boards currently show.
const words = {
  open: ['加油', '上吧', '來吧', '快上', '再加油', '好好拚', '加油加油'],
  even: ['加油', '來一手', '全力衝', '快出手', '再加油', '全力出手'],
  lead: ['全力衝', '加分', '大力出手', '再來', '來一手', '上吧'],
  danger: ['小心', '拚到底', '我能行', '快出手'],
  final: ['衝', '全力拚', '拚到底', '全力衝', '全力出手'],
};
const after = {
  win: ['太漂亮', '好漂亮', '漂亮'],
  loss: ['再來', '再一次', '好好拚'],
  draw: ['再來', '再一次'],
};
// Once the round is over the brush only comments on the result.
export function moodAfter(boards, mode) {
  const [a, b] = boards;
  const side =
    a.dead !== b.dead
      ? Number(a.dead)
      : a.dead || a.score === b.score
        ? -1
        : Number(a.score < b.score);
  if (side < 0) return { words: after.draw, side };
  return mode === 1 && side
    ? { words: after.loss, side: 0 }
    : { words: after.win, side };
}
const high = (b) => b.grid.slice(0, 5).some((row) => row.some(Boolean));
export function moodOf(boards, left) {
  const diff = boards[0].score - boards[1].score;
  const ahead = Math.abs(diff) < 100 ? -1 : diff > 0 ? 0 : 1;
  const risk = boards.map(high);
  if (risk[0] !== risk[1])
    return { words: words.danger, side: risk[0] ? 0 : 1 };
  if (left <= 10000) return { words: words.final, side: -1 };
  if (left > 52000) return { words: words.open, side: -1 };
  return ahead < 0
    ? { words: words.even, side: -1 }
    : { words: words.lead, side: ahead };
}
