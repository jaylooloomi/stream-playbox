// Run from the repository root with Playwright installed and local Chrome.
// --soak accelerates the race clock, sampling rendering every 20 frames.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5912, hmr: false },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--enable-unsafe-swiftshader",
      "--js-flags=--expose-gc",
      "--enable-precise-memory-info",
    ],
  });
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && m.text().includes("THREE."))
      errors.push(m.text());
  });
  const root = server.resolvedUrls.local[0] + "games/luge/?course=13042&v=3";
  if (process.argv.includes("--fps")) {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(root);
    await page.waitForSelector("canvas");
    const samples = await page.evaluate(async () => {
      const entry = performance.getEntriesByType("resource")
        .find(e => e.name.includes("/src/luge/world.ts"));
      const { renderer } = await import(entry.name);
      const frame = () => new Promise(requestAnimationFrame);
      const start = await frame();
      let previous = start, from = start, times = [];
      const rows = [];
      while (document.querySelector("article").hidden) {
        const now = await frame();
        if (now - start > 90000) throw Error("Race timed out");
        times.push(now - previous);
        previous = now;
        if (now - from < 5000 && document.querySelector("article").hidden) continue;
        times.sort((a,b) => a-b);
        rows.push({
          seconds: Math.round((now - start) / 1000),
          fps: +(1000 * times.length / (now - from)).toFixed(1),
          p95ms: +times[Math.ceil(times.length * .95) - 1].toFixed(1),
          ratio: renderer.getPixelRatio(),
          triangles: renderer.info.render.triangles,
        });
        times = [];
        from = now;
      }
      return rows;
    });
    console.table(samples);
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await page.addInitScript(() => {
    let now,
      queue = [];
    window.requestAnimationFrame = (fn) => queue.push(fn);
    window.step = (n = 1) => {
      now ??= performance.now();
      for (let i = 0; i < n; i++) {
        now += 150;
        const callbacks = queue;
        queue = [];
        callbacks.forEach((f) => f(now));
      }
    };
  });
  const open = async () => {
    await page.goto(root);
    await page.waitForSelector("canvas");
    await page.evaluate(() => step(2));
  };
  await open();
  const naming = await page.evaluate(() => {
    const panel = document.querySelector("details");
    const progress = document.querySelector("progress");
    const summary = panel.querySelector("summary");
    const before = progress.value;
    summary.click();
    for (const [i, input] of [...panel.querySelectorAll("input")].entries()) {
      input.focus();
      input.value = "選手" + (i + 1);
      step(30);
    }
    const editing = progress.value;
    summary.click();
    step(2);
    const resumed = progress.value;
    document.querySelector("#pause").click();
    summary.click();
    step(4);
    summary.click();
    step(4);
    return { before, editing, resumed, paused: progress.value,
      pick: document.querySelector("#pick").innerText };
  });
  console.log("Naming before predictions", naming);
  assert.equal(naming.before, naming.editing);
  assert(naming.resumed > naming.editing);
  assert.equal(naming.resumed, naming.paused);
  assert.match(naming.pick, /選手3/);
  assert.match(naming.pick, /8 秒/);
  await open();
  const sizes = [
    [320, 568],
    [568, 320],
    [390, 844],
    [667, 375],
    [844, 390],
    [768, 1024],
    [1024, 576],
  ];
  await page.evaluate(() => {
    document.querySelector("#manual").click();
    step();
  });
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      () => document.querySelector("canvas").clientWidth === innerWidth,undefined,{polling:25,timeout:3500},
    );
    const covered = await page.evaluate(() => {
      step();
      return [...document.querySelectorAll("button,summary")]
        .filter((n) => {
          if (
            !n.checkVisibility() ||
            (n.closest("details:not([open])") && n.tagName !== "SUMMARY")
          )
            return false;
          const r = n.getBoundingClientRect();
          return (
            r.left < 0 ||
            r.top < 0 ||
            r.right > innerWidth ||
            r.bottom > innerHeight ||
            !n.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            )
          );
        })
        .map((n) => n.textContent);
    });
    assert.deepEqual(covered, [], width + "px covered buttons: " + covered);
  }
  await page.evaluate(() => step(60));
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const rule = page.locator("#drawRule");
    assert.match(await rule.innerText(), /末位中籤\s*尾車剩 \d+ m/);
    const overlaps = await rule.evaluate(el => {
      const a = el.getBoundingClientRect();
      return [...document.querySelectorAll("button, #event")]
        .filter(node => {
          const b = node.getBoundingClientRect();
          return b.width && a.left < b.right && a.right > b.left &&
            a.top < b.bottom && a.bottom > b.top;
        }).map(node => node.textContent);
    });
    assert.deepEqual(overlaps, [], width + "px rule overlap: " + overlaps);
  }
  const client = await page.context().newCDPSession(page);
  for (const [width, height] of sizes.slice(0, 3)) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      () => document.querySelector("canvas").clientWidth === innerWidth,undefined,{polling:25,timeout:3500},
    );
    const points = await page.evaluate(() =>
      [...document.querySelectorAll("#drive button")]
        .slice(0, 2)
        .map((b, id) => {
          const rect = b.getBoundingClientRect();
          return {
            id,
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          };
        }),
    );
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: points,
    });
    await page.evaluate(() => step(2));
    assert.equal(await page.locator("#drive .pressed").count(), 2);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    await page.evaluate(() => step());
    assert.equal(await page.locator("#drive .pressed").count(), 0);
  }
  console.log("Layout and multi-touch OK");
  await page.setViewportSize({ width: 320, height: 568 });
  await open();
  await page.evaluate(() => {
    for (const input of document.querySelectorAll("details input"))
      input.value = "海岸賽車俱樂部甲";
    step();
  });
  assert.deepEqual(await page.locator("#pick button").allTextContents(),
    ["紅", "藍", "黃"].map(team => team + "·海岸賽車俱樂部甲"));
  const visible = await page.evaluate(() => {
    document.querySelector("#cam").click();
    document.querySelector("#pick button:nth-child(2)").click();
    let crowded = 0;
    for (let i = 0; i < 350 && document.querySelector("article").hidden; i++) {
      step();
      const boxes = [...document.querySelectorAll(".tag:not([hidden])")]
        .map(tag => tag.getBoundingClientRect());
      if (boxes.length === 3) crowded++;
      for (const [index, a] of boxes.entries()) {
        if (a.left < -1 || a.right > innerWidth + 1) throw Error("Clipped tag");
        for (const b of boxes.slice(index + 1))
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
            throw Error("Overlapping tags");
      }
    }
    return crowded;
  });
  assert(visible >= 250, "Broadcast lost a rider label for too long");
  assert.equal(await page.locator("article strong").innerText(), "抽中 黃·海岸賽車俱樂部甲");
  assert.match(await page.locator("article p").innerText(), /獲第 2 名/);
  await page.evaluate(() => {
    document.querySelector("#pause").click();
    step(60);
  });
  assert.equal(await page.locator("article small").innerText(), "自動出發已暫停");
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    const issues = await page.evaluate(() => {
      const result = document.querySelector("article");
      const rect = result.getBoundingClientRect();
      const issues = [];
      if (result.scrollHeight > result.clientHeight || result.scrollWidth > result.clientWidth)
        issues.push("scrolling required");
      for (const el of document.querySelectorAll("summary,button")) {
        if (!el.checkVisibility({visibilityProperty:true}) || !el.getClientRects().length) continue;
        const b = el.getBoundingClientRect();
        if (result.contains(el)) {
          if (!el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)))
            issues.push(el.textContent);
        } else if (b.left < rect.right && b.right > rect.left &&
            b.top < rect.bottom && b.bottom > rect.top) issues.push(el.textContent);
      }
      return issues;
    });
    assert.deepEqual(issues, [], width + "px result overlap: " + issues);
  }
  console.log("Distinct names and separated labels OK", visible);
  await open();
  const progress = await page.evaluate(async () => {
    const entry = performance.getEntriesByType("resource")
      .find(e => e.name.includes("/src/luge/world.ts"));
    const { renderer } = await import(entry.name);
    const count = () => renderer.info.render.frame;
    const el = document.querySelector("progress");
    document.querySelector("#pause").click();
    const start = el.value;
    step();
    const still = count();
    step(5);
    if (count() !== still) throw Error("Redundant rendering while paused");
    document.querySelector("#cam").click();
    step(3);
    if (count() !== still + 1) throw Error("Paused camera did not refresh once");
    window.dispatchEvent(new Event("resize"));
    step(3);
    if (count() !== still + 2) throw Error("Paused resize did not refresh once");
    const stop = el.value;
    document.querySelector("#pause").click();
    step(1);
    return [start, stop, el.value];
  });
  assert.equal(progress[0], progress[1]);
  assert(progress[2] > progress[1]);
  for (const paused of [false, true]) {
    const recovery = await page.evaluate(async paused => {
      const canvas = document.querySelector("canvas");
      const gl = canvas.getContext("webgl2");
      const ext = gl.getExtension("WEBGL_lose_context");
      if (!ext) throw Error("Missing WebGL context loss simulation");
      const bar = document.querySelector("progress");
      const pause = document.querySelector("#pause");
      if (paused) pause.click();
      step();
      const before = bar.value;
      const wait = name => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error(name + " timeout")), 6000);
        canvas.addEventListener(name, () => {
          clearTimeout(timer);
          resolve();
        }, { once: true });
      });
      const lost = wait("webglcontextlost");
      ext.loseContext();
      await lost;
      step(15);
      if (document.querySelector("#graphics").hidden) throw Error("No graphics warning");
      const during = bar.value;
      const locked = document.querySelector("main").inert;
      const restored = wait("webglcontextrestored");
      setTimeout(() => ext.restoreContext(), 150);
      await restored;
      step();
      // Read the first restored draw before the browser clears the backbuffer.
      const pixel = new Uint8Array(4);
      const colors = new Set();
      for (let y = 1; y < 8; y++) {
        gl.readPixels(gl.drawingBufferWidth >> 1, Math.floor(gl.drawingBufferHeight * y / 8),
          1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        colors.add(pixel.join(","));
      }
      if (colors.size < 2 || !document.querySelector("#graphics").hidden)
        throw Error("Restored scene not visible");
      step(2);
      const after = bar.value;
      const unlocked = !document.querySelector("main").inert;
      if (paused) pause.click();
      return { before, during, after, locked, unlocked };
    }, paused);
    console.log("WebGL recovery", { paused, ...recovery });
    assert.equal(recovery.before, recovery.during);
    assert(recovery.locked && recovery.unlocked);
    assert(paused ? recovery.after === recovery.before : recovery.after > recovery.before);
  }
  await page.evaluate(() => {
    const bar = document.querySelector("progress");
    const before = bar.value;
    Object.defineProperty(document, "hidden", {value: true, configurable: true});
    document.dispatchEvent(new Event("visibilitychange"));
    step(10);
    if (bar.value !== before) throw Error("Race advanced while hidden");
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
    step(3);
    if (bar.value <= before) throw Error("Race failed to resume");
  });
  await page.evaluate(() => {
    document.querySelector("#rate").click();
    document.querySelector("#rate").click();
    for (let n = 0; n < 500 && document.querySelector("article").hidden; n++)
      step();
  });
  const finish = await page.locator("article div").allTextContents();
  assert.deepEqual(finish, [
    "1　紅隊39.357 秒",
    "2　藍隊+0.090 秒",
    "3　黃隊+0.333 秒",
  ]);
  await page.evaluate(() => {
    document.querySelector("article button").click();
    step(35);
  });
  assert(await page.locator("article").isHidden());
  assert.match(await page.locator("#event").innerText(), /定格/);
  assert.equal(await page.locator("#remaining").innerText(), "全員完賽");
  assert.deepEqual(await page.locator("#rank small").allTextContents(), [
    "冠軍", "+0.090 秒", "+0.333 秒",
  ]);
  await page.evaluate(() => step(10));
  assert.deepEqual(await page.locator("article div").allTextContents(), finish);
  assert(await page.locator("article").isVisible());
  // Record writes locally so the playtest never changes the user's clipboard.
  await page.evaluate(() => {
    window.links = [];
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async link => window.links.push(link) },
    });
    document.querySelector("article nav button").click();
  });
  await page.evaluate(() => step(50));
  assert.match(await page.locator("#round").innerText(), /^R2 /);
  const links = await page.evaluate(() => {
    document.querySelector("details").open = true;
    document.querySelector("#previous").click();
    document.querySelector("#share").click();
    document.querySelector("details").open = false;
    return window.links;
  });
  assert.equal(links[0], links[1]);
  assert.equal(new URL(links[0]).search, "?v=3&course=13042");
  assert.notEqual(links[1], links[2]);
  console.log("Pause, finish, replay and next race OK");
  if (process.argv.includes("--soak")) {
    await page.evaluate(async () => {
      const entry = performance
        .getEntriesByType("resource")
        .find((e) => e.name.includes("/src/luge/world.ts"));
      const { renderer } = await import(entry.name);
      assertCanvas();
      function assertCanvas() {
        if (renderer.domElement !== document.querySelector("canvas"))
          throw Error("wrong renderer");
      }
      const render = renderer.render.bind(renderer);
      let tick = 0;
      renderer.render = (...args) => {
        if (++tick % 20 === 0) render(...args);
      };
      window.sample = () => {
        window.gc();
        const { geometries, textures } = renderer.info.memory;
        return {
          geometries,
          textures,
          programs: renderer.info.programs.length,
          heapMB: Math.round(performance.memory.usedJSHeapSize / 1e5) / 10,
          round: document.querySelector("#round").textContent,
        };
      };
    });
    const samples = [];
    for (let i = 0; i < 12; i++) {
      const snapshot = await page.evaluate(() => {
        step(1000);
        return sample();
      });
      console.log((i + 1) * 150, snapshot);
      samples.push(snapshot);
    }
    const last = samples.at(-1);
    assert(parseInt(last.round.slice(1)) > 50);
    assert(last.heapMB < samples[1].heapMB + 8);
    assert.equal(last.geometries, samples[1].geometries);
    assert.equal(last.textures, samples[1].textures);
  }
  await page.goto(links[1]);
  await page.waitForSelector("canvas");
  await page.evaluate(() => step(300));
  assert.deepEqual(await page.locator("article div").allTextContents(), finish);
  await page.evaluate(() => {
    document.querySelectorAll("article button")[1].click();
    document.querySelector("#manual").click();
    window.dispatchEvent(new KeyboardEvent("keydown", {key: "ArrowDown"}));
    step(60);
    window.dispatchEvent(new KeyboardEvent("keyup", {key: "ArrowDown"}));
    for (let n = 0; n < 500 && document.querySelector("article").hidden; n++)
      step();
  });
  const driven = await page.locator("article div").allTextContents();
  assert.equal(driven.length, 3);
  assert.notDeepEqual(driven, finish);
  await page.evaluate(() => {
    document.querySelector("article button").click();
    step();
  });
  assert(!(await page.locator("#rank").innerText()).includes("冠軍"));
  await page.evaluate(() => step(15));
  assert.match(await page.locator("#rank").innerText(), /冠軍/);
  assert(await page.locator(".tag").filter({hasText:"藍隊"}).isVisible());
  await page.evaluate(() => step(60));
  assert(await page.locator("article").isVisible());
  assert.deepEqual(await page.locator("article div").allTextContents(), driven);
  console.log("Shared course reproduced. Manual rematch:", driven);
  await open();
  const coverage = await page.evaluate(() => {
    const click = selector => document.querySelector(selector).click();
    click("#pick button:nth-child(2)");
    click("#rank button:first-child");
    click("#manual");
    window.dispatchEvent(new KeyboardEvent("keydown", {key: "ArrowDown"}));
    step(80);
    window.dispatchEvent(new KeyboardEvent("keyup", {key: "ArrowDown"}));
    click("#rank button:nth-child(2)");
    let shots = 0;
    for (let n = 0; n < 400 && document.querySelector("article").hidden; n++) {
      step();
      if (document.querySelector("#event").textContent === "末位追蹤 · 紅隊") {
        if (document.querySelector("#cam").textContent !== "轉播視角" ||
            !document.querySelector("#rank .active").textContent.includes("紅隊") ||
            !document.querySelector("#rank").textContent.includes("★ 藍隊"))
          throw Error("Finish camera changed the prediction or lost the last car");
        shots++;
      }
    }
    click("article button.active");
    step();
    return [shots, document.querySelector("#cam").textContent,
      document.querySelector("#rank .active").textContent];
  });
  assert(coverage[0] > 0);
  assert.equal(coverage[1], "追車視角");
  assert.match(coverage[2], /藍隊/);
  console.log("Finish camera and selection restored", coverage);
  const mix = await page.evaluate(async () => {
    const entry = performance.getEntriesByType("resource")
      .find(e => e.name.includes("/src/luge/music.ts"));
    const { Soundtrack } = await import(entry.name);
    const ctx = new OfflineAudioContext(1, 48000 * 5, 48000);
    // Identical DC inputs isolate automation discontinuities from the music.
    const signal = ctx.createBuffer(1, 48000, 48000);
    signal.getChannelData(0).fill(0.5);
    ctx.decodeAudioData = async () => signal;
    const fetch = window.fetch;
    window.fetch = async () => new Response(new Uint8Array(1));
    try {
      const warnings = [];
      const player = new Soundtrack(ctx, message => warnings.push(message));
      player.level(1, 0);
      await player.switchTo(0);
      const events = [0.96, 1.25, 1.41, 1.57, 1.72, 3, 4];
      const transitions = events.map((at, i) => ctx.suspend(at).then(async () => {
        if (at < 3) await player.switchTo((i + 1) % 5);
        else player.state(at === 4, false);
        await ctx.resume();
      }));
      const data = (await ctx.startRendering()).getChannelData(0);
      await Promise.all(transitions);
      let jump = 0;
      for (let i = 48000; i < data.length; i++)
        jump = Math.max(jump, Math.abs(data[i] - data[i - 1]));
      return { jump, muted: data[48000 * 4 - 1], resumed: data.at(-1), warnings };
    } finally {
      window.fetch = fetch;
    }
  });
  assert.deepEqual(mix.warnings, []);
  assert(mix.jump < 0.001 && Math.abs(mix.muted) < 0.001);
  assert(Math.abs(mix.resumed - 0.5) < 0.001);
  console.log("Rapid crossfades, mute and resume OK", mix);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
