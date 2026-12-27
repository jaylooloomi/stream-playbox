import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && m.text().includes("Shader"))
      errors.push(m.text());
  });
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const { getUniformLocation, uniform4f } = gl;
    const locations = new WeakMap();
    const trees = new Map();
    window.treePasses = [];
    gl.getUniformLocation = function (program, name) {
      const loc = getUniformLocation.call(this, program, name);
      if (loc && (name === "breeze" || name === "treeWind"))
        locations.set(loc, name);
      return loc;
    };
    gl.uniform4f = function (loc, ...args) {
      if (locations.get(loc) === "breeze") window.wind = args;
      if (locations.get(loc) === "treeWind") {
        trees.set(loc, args);
        window.treePasses = [...trees.values()];
      }
      return uniform4f.call(this, loc, ...args);
    };
  });
  page.setDefaultTimeout(9000);
  await page.goto(
    process.argv[2] ?? "http://localhost:5199/games/wild-magic/?seed=084502",
  );
  await page.waitForFunction(() => window.wind?.[3] > 0.5);
  const a = await page.evaluate(() => window.wind);
  await page.waitForFunction((t) => window.wind[3] > t + 1, a[3]);
  const b = await page.evaluate(() => window.wind);
  await page.waitForFunction(() => window.treePasses.length >= 2);
  assert(
    await page.evaluate(() =>
      window.treePasses.some((values) =>
        values.every((n, i) => n === window.wind[i]),
      ),
    ),
  );
  assert(Math.abs(Math.hypot(b[0], b[1]) - 1) < 1e-5);
  assert.notEqual(a[2], b[2]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => window.wind.every((n) => n === 0));
  await page.waitForFunction(() =>
    window.treePasses.some((values) => values.every((n) => n === 0)),
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(() => window.wind[3] > 0);
  assert.deepEqual(errors, []);
  console.log({ a, b, reducedMotion: "passed" });
} finally {
  await browser.close();
}
