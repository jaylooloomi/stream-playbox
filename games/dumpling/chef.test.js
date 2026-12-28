import { it, expect } from "vitest";
import { chefPiece, chefStatus } from "./chef.js";

it("leaves the first dumpling free and shares the same assignment for retries", () => {
  expect(["R123456", "R123457", "R123458"].map(chefPiece)).toEqual([2, 3, 4]);
  expect(chefPiece("000123")).toBe(chefPiece("R000123"));
});

it("only awards the flower plate for three successful steps on the designated piece", () => {
  const attempts = [20, 20, 20, 70, 100, 70, 20, 20, 20, 20, 20, 20].map(
    (points) => ({ points }),
  );
  for (let n = 0; n <= 12; n++) {
    const status = chefStatus("R123456", attempts.slice(0, n));
    expect(status.hits).toBe(Math.min(3, Math.max(0, n - 3)));
    expect(status.won).toBe(n >= 6);
    expect(status.miss).toBe(false);
  }
  const miss = [100, 100, 100, 100, 20, 100, 100, 100, 100, 100, 100, 100].map(
    (points) => ({ points }),
  );
  expect(chefStatus("123456", miss)).toEqual({
    piece: 2,
    hits: 2,
    won: false,
    miss: true,
  });
});
