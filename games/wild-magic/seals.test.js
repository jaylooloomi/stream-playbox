import { it, expect } from "vitest";
import {
  seal,
  attempt,
  describe,
  phase,
  towerGuide,
  towerPreview,
  towers,
  towerPuzzles,
} from "./seals";
import { stream } from "./seasons";
const names = [..."焰泉日星森夢"];
const create = (kind) => seal(kind, () => 0);
it("keeps the first copy of each seeded puzzle and replaces only repeated solutions", () => {
  const kinds = Array.from({ length: 10 }, (_, i) => i % 5);
  for (const seed of [0, 3, 123, 84502, 999999]) {
    const old = stream(seed, 5),
      current = stream(seed, 5);
    const original = kinds.map((kind) => seal(kind, old));
    const puzzles = towerPuzzles(kinds, current);
    expect(current()).toBe(old());
    expect(puzzles).toEqual(towerPuzzles(kinds, stream(seed, 5)));
    const answers = original.map((c) => c.answers.join(""));
    expect(new Set(puzzles.map((c) => c.answers.join(""))).size).toBe(10);
    puzzles.forEach((c, i) => {
      if (answers.indexOf(answers[i]) === i) expect(c).toEqual(original[i]);
      expect(c.kind).toBe(kinds[i]);
      expect(attempt(c, c.answers[0], 2.5)).toBe("next");
      expect(attempt(c, c.answers[1], 4)).toBe("solved");
    });
  }
});
it("finds all ordered pairs even when every draw is identical", () => {
  const puzzles = towerPuzzles(Array(30).fill(2), () => 0);
  expect(new Set(puzzles.map((c) => c.answers.join(""))).size).toBe(30);
});
it("previews each tower and resumes the second step without revealing answers", () => {
  expect(towerPreview(null)).toBe("");
  towers.forEach((_, kind) => {
    const c = create(kind);
    expect(towerPreview(c)).toBeTruthy();
    expect(towerPreview(c)).toBe(towerPreview(seal(kind, () => 0.75)));
    c.step = 1;
    expect(towerPreview(c)).toMatch(/^第二道/);
    expect(towerGuide(c)).toContain(towerPreview(c).split(" · ")[1]);
    c.step = 2;
    expect(towerPreview(c)).toBe("");
  });
});
it("shows the current rule and step without revealing a generated answer", () => {
  expect(towerGuide(null)).toBe("");
  towers.forEach((title, kind) => {
    const c = create(kind);
    expect(towerGuide(c)).toContain(title + "塔 · 第 1 道");
    expect(towerGuide(c)).toBe(towerGuide(seal(kind, () => 0.75)));
    c.step = 1;
    expect(towerGuide(c)).toContain("第 2 道");
    c.step = 2;
    expect(towerGuide(c)).toBe("");
  });
});
it("separates incorrect clock spells from early taps and gives a fresh window", () => {
  const c = create(3);
  for (const t of [2.9, 5.8]) {
    expect(attempt(c, 1, t)).toBe("miss");
    expect(describe(c, t + 0.1, names)).toContain("法術不符");
    expect(phase(c, t + 0.2)).toBe(-1);
    expect(attempt(c, 0, t + 0.3)).toBe("listen");
    expect(describe(c, t + 1, names)).toContain("等待金光");
    expect(describe(c, t + 2.5, names)).toContain("現在施放");
  }
  expect(attempt(c, 0, 8.4)).toBe("next");
  expect(attempt(c, 1, 10)).toBe("solved");
});
it("keeps echo lights and audio silent until the retry message clears", () => {
  const c = create(1);
  expect(attempt(c, 1, 3)).toBe("miss");
  expect(phase(c, 3.2)).toBe(-1);
  expect(describe(c, 3.2, names)).toContain("再聽一次");
  expect(attempt(c, 0, 3.3)).toBe("listen");
  expect(phase(c, 3.9)).toBe(0);
  expect(phase(c, 5.2)).toBe(1);
});
it("requires reversed clues and recovers after two wrong guesses", () => {
  const c = create(0);
  for (let i = 0; i < 2; i++) expect(attempt(c, 0, i)).toBe("miss");
  expect(describe(c, 2, names)).toContain("泉");
  expect(attempt(c, 1, 2)).toBe("next");
  expect(attempt(c, 0, 3)).toBe("solved");
  expect(attempt(c, 0, 4)).toBe("open");
});
it("replays the echo without consuming input while showing the clues", () => {
  const c = create(1);
  expect(attempt(c, 0, 1)).toBe("listen");
  expect(phase(c, 1.3)).toBe(1);
  expect(attempt(c, 0, 3)).toBe("next");
  expect(attempt(c, 1, 7.1)).toBe("listen");
  expect(attempt(c, 1, 10)).toBe("solved");
});
it("pairs twins and resets partial progress on a mismatch", () => {
  const c = create(2);
  expect(attempt(c, 1, 0)).toBe("next");
  expect(attempt(c, 1, 1)).toBe("miss");
  expect(c.step).toBe(0);
  expect(attempt(c, 1, 2)).toBe("next");
  expect(attempt(c, 0, 3)).toBe("solved");
});
it("opens the clock window again for the second spell", () => {
  const c = create(3);
  expect(attempt(c, 0, 1.39)).toBe("early");
  expect(describe(c, 1.5, names)).toContain("現在");
  expect(attempt(c, 0, 1.5)).toBe("next");
  expect(attempt(c, 1, 1.6)).toBe("early");
  expect(attempt(c, 1, 3)).toBe("solved");
});
it("shows only the five other elements in a missing-star clue", () => {
  const c = create(4);
  for (let i = 0; i < 2; i++) {
    const clue = describe(c, i, names);
    expect(names.filter((n) => !clue.includes(n))).toEqual([names[i]]);
    attempt(c, i, i);
  }
  expect(c.step).toBe(2);
});
