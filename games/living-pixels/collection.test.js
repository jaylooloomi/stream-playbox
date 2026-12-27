import { afterEach, expect, it, vi } from "vitest";
import { unlock } from "./collection.js";

afterEach(() => vi.unstubAllGlobals());

it.each([7, 15, 255])("keeps earlier unlocks under mask %i", (mask) => {
  let saved = "256";
  vi.stubGlobal("localStorage", {
    getItem: () => saved,
    setItem: (_, value) => (saved = value),
  });
  const tab = unlock("items", 0, 0, mask);
  expect(unlock("items", 0, 1, mask)).toBe(3);
  expect(unlock("items", tab, 2, mask)).toBe(7);
  expect(saved).toBe("7");
});

it("keeps session progress if writes fail", () => {
  vi.stubGlobal("localStorage", {
    getItem: () => "2",
    setItem: () => { throw new Error("quota"); },
  });
  expect(unlock("items", 1, 2, 7)).toBe(7);
});
