export const recipes = [
  [0, 1],
  [0, 2],
  [5, 7],
  [0, 3],
  [1, 4],
  [0, 4],
  [5, 6],
  [2, 3],
];
export function layout(round) {
  const style = (round - 1) % 5;
  const cells = [];
  for (let j = -7; j <= 7; j++)
    for (let i = -13; i <= 13; i++) {
      const x = i * 0.27,
        y = j * 0.27;
      const r = Math.hypot(x / 3, y / 1.48);
      if (
        [
          r <= 1,
          r < 0.96 + 0.13 * Math.cos(5 * Math.atan2(y / 1.48, x / 3)),
          Math.abs(y - 0.54 * Math.sin(1.6 * x)) < 0.87,
          Math.hypot((Math.abs(x) - 1.59) / 1.45, y / 1.4) < 1,
          Math.abs(x) / 3.6 + Math.abs(y) / 1.88 < 1,
        ][style]
      )
        cells.push([x, 2.01 + y]);
    }
  return cells;
}
export function award(run, correct) {
  const chain = correct ? run.chain + 1 : 0;
  return { chain, bonus: run.bonus + (chain >= 3 ? 1 : 0) };
}
