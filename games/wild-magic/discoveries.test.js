import { afterEach, expect, it, vi } from "vitest";
import { discoveries } from "./discoveries.js";

afterEach(() => vi.unstubAllGlobals());

it("merges old weather entries with new discoveries from separate tabs", () => {
  const key = "wild-magic.weather.v1";
  const store = new Map([[key, "[0,0,3,-1,null]"]]);
  vi.stubGlobal("localStorage", {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  });
  const a = discoveries(key, 3);
  const b = discoveries(key, 3);
  expect(a.size).toBe(1);
  expect(a.add(0)).toBe(false);
  a.add(1);
  b.add(2);
  a.refresh();
  expect(a.size).toBe(3);
  expect(discoveries(key, 3).size).toBe(3);
  store.set(key, "{");
  expect(discoveries(key, 3).size).toBe(2);
});

it("keeps session progress if the browser rejects storage", () => {
  const deny = () => {
    throw new Error("disabled");
  };
  vi.stubGlobal("localStorage", { getItem: deny, setItem: deny });
  const book = discoveries("test", 6);
  expect(book.add(5)).toBe(true);
  book.refresh();
  expect(book.has(5)).toBe(true);
  expect(book.add(5)).toBe(false);
});
