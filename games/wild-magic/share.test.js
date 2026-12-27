import { it, expect } from "vitest";
import { audienceLink, canScan, worldQR } from "./share";
it("invites viewers to the timing challenge without importing anyone's score", () => {
  const url = audienceLink("https://example.org/?score=3&clean=1", 0, true);
  expect(url).toBe("https://example.org/?seed=000000&challenge=stars");
  expect(audienceLink(url, 12)).toBe("https://example.org/?seed=000012");
});
it("shares a playable world without carrying over broadcast controls or unrelated parameters", async () => {
  const url = audienceLink(
    "https://example.org/vtuber-playbox/games/wild-magic/?seed=555555&clean=1&quality=native&x=123#test",
    123,
  );
  expect(url).toBe(
    "https://example.org/vtuber-playbox/games/wild-magic/?seed=000123",
  );
  expect(canScan(url)).toBe(true);
  expect(await worldQR(url)).toMatch(/^data:image\/gif;base64,/);
});
it("does not suggest scanning a loopback address", () => {
  for (const host of [
    "localhost",
    "127.0.0.1",
    "0.0.0.0",
    "[::1]",
    "demo.localhost",
  ])
    expect(canScan("http://" + host + ":5199")).toBe(false);
});
