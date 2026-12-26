import { it, expect } from "vitest";
import { themeFor } from "./radio";
it("selects the five themes and gives challenge music priority over weather", () => {
  expect(themeFor(0, "forest", false)).toBe(0);
  expect(themeFor(0, "spiral", false)).toBe(1);
  expect(themeFor(2, "spiral", false)).toBe(2);
  expect(themeFor(1, "wave", false)).toBe(3);
  for (const sky of [0, 1, 2]) expect(themeFor(sky, "spiral", true)).toBe(4);
});
