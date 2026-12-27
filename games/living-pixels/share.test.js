import { expect, it } from "vitest";
import { mapLink, readGrove } from "./share.js";
import { blank } from "./plan.js";

it("preserves planting order and shares only the current map", () => {
  const href = "https://example.test/game/?mode=lite&extra=private#old";
  const trees = Array.from({ length: 25 }, (_, i) => ({
    position: { x: -34 + i * 2, z: i % 2 ? 2.5 : -7 },
    userData: { kind: i % 3 },
  }));
  const url = new URL(mapLink(href, 0, blank, trees));
  expect([...url.searchParams.keys()]).toEqual(["seed", "grove"]);
  expect(readGrove(url.searchParams.get("grove"))).toEqual(
    trees.map(({ position, userData }) => ({ ...position, ...userData })),
  );
  expect(mapLink(url.href, 16, blank, [])).toBe(
    "https://example.test/game/?seed=16#quay=" + blank,
  );
});

it("discards invalid, flooded or oversized groves as a whole", () => {
  for (const raw of [null, "0.250.0_bad", "0.250.3", "0.249.2", "-3401.700.0",
    "0.701.0", Array(26).fill("0.300.1").join("_")])
    expect(readGrove(raw)).toEqual([]);
});
