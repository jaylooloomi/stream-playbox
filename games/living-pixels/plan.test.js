import { it, expect } from "vitest";
import { adjacentSlot, blank, change, slots, validPlan, workshopState } from "./plan.js";
it("traverses every plot on each bank and reverses district crossings", () => {
  slots.forEach(({ side, x }, i) => {
    const row = new Set();
    let next = i;
    for (let j = 0; j < 12; j++) {
      row.add(next);
      expect(slots[next].side).toBe(side);
      const right = adjacentSlot(next, "ArrowRight");
      expect(adjacentSlot(right, "ArrowLeft")).toBe(next);
      next = right;
    }
    expect(next).toBe(i);
    expect(row.size).toBe(12);
    expect(slots[adjacentSlot(i, "ArrowUp")]).toMatchObject({ x, side: -1 });
    expect(slots[adjacentSlot(i, "ArrowDown")]).toMatchObject({ x, side: 1 });
  });
});
import { bridge } from "./routes.js";
it("keeps plots clear of river crossings and lamp positions", () => {
  expect(slots.length).toBe(24);
  for (const { x, z } of slots) {
    expect(Math.abs(x - bridge(x))).toBeGreaterThan(3.8);
    expect(Math.abs(z)).toBeGreaterThan(2);
  }
});
it("rejects malformed saves and out-of-range edits", () => {
  for (const plan of [null, "1", blank + "1", "9".repeat(24), {}, -1]) {
    expect(validPlan(plan)).toBe(false);
    expect(workshopState({ getItem: () => plan }, plan).plan).toBe(blank);
  }
  expect(change(blank, -1, 1)).toBe(blank);
  expect(change(blank, 22, 7)).toBe(blank);
});
it("persists edits and undo while isolating guest layouts", () => {
  let saved = null;
  const storage = {
    getItem: () => saved,
    setItem: (_, value) => (saved = value),
  };
  const home = workshopState(storage);
  home.place(1, 6);
  home.place(2, 3);
  home.undo();
  const expected = change(blank, 1, 6);
  expect(saved).toBe(expected);
  const guest = workshopState(storage, "2".repeat(24));
  guest.place(1, 0);
  guest.undo();
  guest.place(1, 5);
  expect(saved).toBe(expected);
  guest.leave();
  expect(guest.plan).toBe(expected);
  expect(guest.canUndo).toBe(false);
});
it("keeps editing when browser storage is disabled", () => {
  const state = workshopState(undefined);
  state.place(2, 6);
  expect(state.persisted).toBe(false);
  expect(state.plan[2]).toBe("6");
  state.undo();
  expect(state.plan).toBe(blank);
});
it("rebases returning visitors and avoids restoring a stale undo snapshot", () => {
  let saved = null;
  const storage = {
    getItem: () => saved,
    setItem: (_, value) => (saved = value),
  };
  const a = workshopState(storage);
  const b = workshopState(storage, "3".repeat(24));
  a.place(0, 6);
  expect(b.refresh()).toBe(false);
  b.leave();
  expect(b.plan).toBe(a.plan);
  b.place(1, 2);
  a.undo();
  expect(saved.slice(0, 2)).toBe("62");
  a.place(2, 4);
  b.place(3, 1);
  expect(saved.slice(0, 4)).toBe("6241");
  b.undo();
  expect(saved.slice(0, 4)).toBe("6240");
});
