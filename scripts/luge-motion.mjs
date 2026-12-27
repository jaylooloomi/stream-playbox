import { chromium } from "playwright";
import { createServer } from "vite";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
// Load only this game's historical sources into Vite. Never switch the working tree.
const [label = "after", mode = "stats", channel = "chrome", view = "1"] =
  process.argv.slice(2);
assert(["chrome", "msedge"].includes(channel));
assert(["before", "after", "baseline", "previous"].includes(label));
assert(
  [
    "stats",
    "profile",
    "hud",
    "shots",
    "results",
    "motion",
    "water",
    "diagnose",
    "pipeline",
    "finale",
    "mix",
    "compare",
    "cost",
  ].includes(mode),
);
const dir = ".local-d1/motion-" + label + "/";
const original = (path) =>
  execFileSync(
    "git",
    [
      "show",
      ({ baseline: "c5bde0e:", previous: "22dbcb1:" }[label] ?? "bb2afc8:") +
        path,
    ],
    { encoding: "utf8" },
  );
fs.mkdirSync(dir, { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 5924 },
  plugins: [
    {
      name: "observe",
      enforce: "pre",
      transformIndexHtml: {
        order: "pre",
        handler(html, ctx) {
          if (
            label !== "after" &&
            ctx.filename.replaceAll("\\", "/").endsWith("games/luge/index.html")
          )
            return original("games/luge/index.html");
          return html;
        },
      },
      transform(code, id) {
        const game = id.match(/\/(src\/luge\/[a-zA-Z]+\.ts)$/);
        if (!game) return;
        if (label !== "after") code = original(game[1]);
        if (id.endsWith("/luge/world.ts"))
          return (
            code.replace(
              "antialias: !performanceMode",
              'antialias: !location.search.includes("noaa") && !performanceMode',
            ) + "\nwindow.world={coast,sceneryChunks,point,signs};"
          );
        if (id.endsWith("/luge/main.ts"))
          return (
            code
              .replace(
                "if (effect &&",
                "window.sample?.(cars,time);if (effect &&",
              )
              .replace(
                "target = front.s - tail + 1;",
                "target = front.s - tail + 1; window.threat = [ranked[i-1].i,ranked[i].i];",
              )
              .replace("adaptResolution((now - last) / 1000)", "void 0")
              .replace(
                "renderer.render(scene, camera);",
                "if(window.paint)renderer.render(scene, camera);",
              ) +
            "\nwindow.lab={async audio(ctx){sound=new Proxy(ctx,{get(t,k){if(k==='state')return 'running';const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v}});roadSound=new RoadSound(sound);music=new Soundtrack(sound,msg=>{throw Error(msg)});levels();await music.switchTo(0);await Promise.all([...music.cache.values()]);return {road:roadSound,music,wakes}},cars,renderer,scene,camera,start,get time(){return time},get done(){return !!wait},run(ms=50){frame(last+ms)},view(v){cam=v}};"
          );
        return code;
      },
    },
  ],
});
await server.listen();
let b;
try {
  b = await chromium.launch({
    channel,
    headless: false,
    args: [
      "--window-size=1310,820",
      "--disable-backgrounding-occluded-windows",
    ],
  });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on("pageerror", console.error);
  await p.addInitScript(() => {
    window.nativeRAF = requestAnimationFrame;
    window.requestAnimationFrame = () => 0;
  });
  async function open(noaa = false) {
    await p.goto(
      server.resolvedUrls.local[0] +
        "games/luge/?v=3&course=13042" +
        (noaa ? "&noaa" : ""),
    );
    await p.waitForFunction(() => !!window.lab, null, { polling: 100 });
  }
  await open();
  if (mode === "mix") {
    const { offlineMix } = await import("./luge-offline-mix.mjs");
    await offlineMix(p, dir);
  }
  if (mode === "compare") {
    const capture = await p.evaluate(() => {
      lab.start(13042);
      lab.view(0);
      window.paint = false;
      for (let i = 0; i < 309; i++) lab.run(50);
      window.paint = true;
      lab.run(50);
      const gl = lab.renderer.getContext();
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        time: lab.time,
        distance: lab.cars.map((c) => c.s),
        size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      };
    });
    assert(Math.abs(capture.time - 15.5) < 0.001);
    assert.deepEqual(capture.size, [1280, 720]);
    const cdp = await p.context().newCDPSession(p);
    const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(dir + channel + ".png", Buffer.from(shot.data, "base64"));
    await cdp.detach();
    const race = await p.evaluate(async () => {
      lab.start(13042);
      const dt = [];
      const next = () => new Promise(nativeRAF);
      let last = await next();
      while (!lab.done && lab.time < 60) {
        const now = await next();
        if (document.hidden) throw Error("Hidden tab");
        dt.push(now - last);
        lab.run(now - last);
        last = now;
      }
      dt.sort((a, b) => a - b);
      return {
        fps: (dt.length * 1000) / dt.reduce((s, t) => s + t, 0),
        frames: dt.length,
        p95: dt[Math.ceil(dt.length * 0.95) - 1],
        score: Array.from(
          document.querySelectorAll("article div"),
          (e) => e.textContent,
        ),
      };
    });
    assert.equal(race.score.length, 3);
    const data = { channel, version: b.version(), label, capture, race };
    fs.writeFileSync(
      dir + channel + ".json",
      JSON.stringify(data, null, 2) + "\n",
    );
    console.log(data);
  }
  if (mode === "finale") {
    const client = await p.context().newCDPSession(p);
    const all = JSON.parse(
      fs.readFileSync(".local-d1/motion-baseline/coverage.json"),
    );
    for (const seed of [13077, 13095, 13043, 13083, 13069, 13068]) {
      const end = all.find((r) => r.seed === seed).result[2][1];
      await p.evaluate((seed) => {
        lab.start(seed);
        lab.view(1);
      }, seed);
      // The last still is 1.6 s after the line, once a photo has been judged.
      for (const [i, d] of [-9, -6, -3, -2, -1, -0.2, 0.05, 1.6].entries()) {
        await p.evaluate(
          ([t, late]) => {
            window.paint = false;
            while (!lab.done && lab.time < t - 0.051) lab.run();
            for (let k = 0; late && k < 31; k++) lab.run();
            window.paint = true;
            lab.run();
          },
          [end + d, d > 1],
        );
        const shot = await client.send("Page.captureScreenshot", {
          format: "jpeg",
          quality: 90,
        });
        fs.writeFileSync(
          dir + "ending" + seed + "-" + i + ".jpg",
          Buffer.from(shot.data, "base64"),
        );
      }
    }
    await client.detach();
  }
  if (mode === "pipeline") {
    assert.equal(label, "after");
    const { profilePipeline } = await import("./luge-pipeline.mjs");
    await profilePipeline(p, dir);
  }
  if (mode === "results") {
    const scores = [];
    for (const [classic, draft, expected] of [
      [
        true,
        false,
        ["1　紅隊37.676 秒", "2　藍隊+0.519 秒", "3　黃隊+0.588 秒"],
      ],
      [
        false,
        false,
        ["1　紅隊38.728 秒", "2　黃隊+0.468 秒", "3　藍隊+0.554 秒"],
      ],
      [
        false,
        true,
        ["1　紅隊39.357 秒", "2　藍隊+0.090 秒", "3　黃隊+0.333 秒"],
      ],
    ]) {
      const score = await p.evaluate(
        ([classic, draft]) => {
          lab.start(13042, classic, false, draft);
          while (!lab.done && lab.time < 70) lab.run();
          return Array.from(
            document.querySelectorAll("article div"),
            (e) => e.textContent,
          );
        },
        [classic, draft],
      );
      console.log(score);
      assert.deepEqual(score, expected);
      scores.push(score);
    }
    fs.writeFileSync(dir + "results.json", JSON.stringify(scores));
  }
  if (mode === "stats") {
    const all = [],
      coverage = [];
    for (let seed = 13040; seed < 13100; seed++) {
      const { rows, summary } = await p.evaluate(
        ([seed, view]) => {
          lab.start(seed);
          lab.view(view);
          const events = [],
            frames = [],
            prev = {};
          // The 5 entrance bridges each carry 5 bars. The finish gantry has a checkerboard.
          // Check the line from the lens to each rider's chest against their front faces.
          const bars = [];
          for (const s of [90, 270, 450, 630, 810, 900]) {
            for (let j = 0; j < (s === 900 ? 1 : 5); j++) {
              const q = window.world.point(s + j * 4);
              bars.push({
                x: q.x,
                y: q.y + 5,
                z: q.z + 0.22,
                r: s === 900 ? 0.68 : j === 0 ? 0.7 : 0.225,
              });
            }
          }
          function blocked(v) {
            const eye = lab.camera.position;
            return bars.some((g) => {
              if (g.z <= v.z || g.z >= eye.z) return false;
              const f = (g.z - eye.z) / (v.z - eye.z);
              return (
                Math.abs(eye.y + f * (v.y + 0.85 - eye.y) - g.y) <= g.r &&
                Math.abs(eye.x + f * (v.x - eye.x) - g.x) <= 5
              );
            });
          }
          const ticks = [];
          window.sample = (cars, t) => {
            const sorted = [...cars].sort(
              (a, b) => Math.min(a.s, 900) - Math.min(b.s, 900),
            );
            ticks.push([
              t,
              sorted[0].i,
              Math.min(900, sorted[1].s) - sorted[0].s,
            ]);
            for (let i = 0; i < 2; i++)
              for (let j = i + 1; j < 3; j++) {
                const a = cars[i],
                  b = cars[j],
                  k = i * 3 + j,
                  d = Math.sign(a.s - b.s);
                if (d && prev[k] && prev[k] !== d && Math.min(a.s, b.s) < 900)
                  events.push({ seed, t, i, j });
                if (d) prev[k] = d;
              }
          };
          const summary = {
            seed,
            frames: 0,
            tailOutside: 0,
            tailUnderBeam: 0,
            anticipations: 0,
            passes: 0,
            maxAngleDeg: 0,
            cuts: 0,
            turns: [],
            lost: [],
          };
          let previous;
          while (!lab.done && lab.time < 70) {
            window.threat = null;
            lab.run();
            if (previous) {
              const turn =
                (previous.angleTo(lab.camera.quaternion) * 180) / Math.PI;
              // An edit between shots flips the view. Everything else is a pan.
              if (turn > 3)
                summary.turns.push([
                  lab.time,
                  turn,
                  Math.min(...lab.cars.map((c) => c.s)),
                ]);
              if (turn > 45) summary.cuts++;
              else summary.maxAngleDeg = Math.max(summary.maxAngleDeg, turn);
            }
            previous = lab.camera.quaternion.clone();
            const tail = lab.cars.reduce((a, b) => (a.s < b.s ? a : b));
            frames.push({
              pair: [...lab.cars]
                .sort((a, b) => (a.place || 4) - (b.place || 4) || b.s - a.s)
                .slice(1)
                .map((c) => c.i),
              threat: window.threat,
              t: lab.time,
              pts: lab.cars.map((c) => {
                const v = c.model.position.clone(),
                  proj = (y) => {
                    const q = v.clone();
                    q.y += y;
                    return q.project(lab.camera);
                  };
                const m = proj(0.85);
                return [
                  (m.x + 1) * 640,
                  (1 - m.y) * 360,
                  360 * (proj(1.7).y - proj(0).y),
                  m.z,
                  blocked(v),
                ];
              }),
            });
            const [x, y, , z, covered] = frames.at(-1).pts[tail.i];
            summary.frames++;
            if (x < 0 || x > 1280 || y < 0 || y > 720 || Math.abs(z) > 1) {
              summary.tailOutside++;
              summary.lost.push([lab.time, tail.s]);
            }
            if (covered) summary.tailUnderBeam++;
          }
          const result = lab.cars
            .map((c) => [c.i, c.finishTime])
            .sort((a, b) => a[1] - b[1]);
          const last = result[2][1],
            end = ticks.filter((t) => t[0] >= last - 10);
          const tailFrames = frames.filter(
            (f) =>
              f.t >= last - 10 &&
              f.t <= result[1][1] &&
              end.find((r) => r[0] >= f.t)?.[2] <= 5,
          );
          // The brief covers the last ten seconds. Earlier, the chase follows the pick.
          Object.assign(summary, {
            lateLost: summary.lost.filter((f) => f[0] >= last - 10).length,
            lateTurns: summary.turns.filter((f) => f[0] >= last - 10),
            result,
            gap: end[0][2],
            swaps: end.filter((r, i) => i && r[1] !== end[i - 1][1]).length,
            close: tailFrames.length,
            both: tailFrames.filter((f) =>
              f.pair.every((id) => {
                const [x, y, h, z, bar] = f.pts[id];
                return (
                  x >= 40 &&
                  x <= 1240 &&
                  y >= 90 &&
                  y <= 640 &&
                  h >= 24 &&
                  Math.abs(z) < 1 &&
                  !bar
                );
              }),
            ).length,
          });
          summary.passes = events.length;
          const rows = events.map((e) => {
            if (
              frames.some(
                (f) =>
                  f.t < e.t &&
                  f.t >= e.t - 1.65 &&
                  f.threat?.includes(e.i) &&
                  f.threat.includes(e.j),
              )
            )
              summary.anticipations++;
            const times = [-0.2, 0, 0.2].map((d) =>
              frames.reduce((a, b) =>
                Math.abs(a.t - e.t - d) < Math.abs(b.t - e.t - d) ? a : b,
              ),
            );
            const ok = times.every(({ pts }) => {
              const a = pts[e.i],
                b = pts[e.j];
              return (
                [a, b].every(
                  ([x, y, h, z]) =>
                    x >= 51 &&
                    x <= 1229 &&
                    y >= 108 &&
                    y <= 634 &&
                    h >= 24 &&
                    Math.abs(z) < 1,
                ) &&
                Math.hypot(a[0] - b[0], a[1] - b[1]) >=
                  0.55 * Math.max(a[2], b[2])
              );
            });
            const clear =
              ok &&
              times.every(({ pts }) =>
                [e.i, e.j].every((id) => {
                  const [x, y, h, z, covered] = pts[id];
                  return (
                    !covered &&
                    pts.every(
                      ([u, v, height, depth], k) =>
                        k === id ||
                        k === e.i ||
                        k === e.j ||
                        depth >= z ||
                        Math.hypot(x - u, y - v) >= height * 0.55,
                    )
                  );
                }),
              );
            return { ...e, ok, clear, times: times.map((f) => f.t) };
          });
          return { rows, summary };
        },
        [seed, +view],
      );
      coverage.push(summary);
      all.push(...rows);
      if (seed % 10 === 9)
        console.log(
          seed,
          all.length,
          all.filter((e) => e.ok).length,
          all.filter((e) => e.clear).length,
        );
    }
    fs.writeFileSync(
      dir + (view === "1" ? "" : "view" + view + "-") + "coverage.json",
      JSON.stringify(coverage, null, 2) + "\n",
    );
    fs.writeFileSync(dir + "stats.json", JSON.stringify(all));
  }
  if (mode === "diagnose") {
    const out = [];
    for (const stage of [
      "normal",
      "clear",
      "idle",
      "world",
      "normal",
      "world",
      "idle",
      "clear",
      "normal",
    ]) {
      const row = await p.evaluate(async (stage) => {
        const { scene, renderer, camera } = lab;
        lab.start(13042);
        window.paint = false;
        for (let n = 0; n < 155; n++) lab.run(100);
        const raf = () => new Promise(nativeRAF);
        const ui = document.querySelector("main");
        ui.hidden = stage !== "normal";
        const next = () => {
          if (stage !== "idle") {
            if (stage === "clear") renderer.clear();
            else {
              lab.run(25);
              renderer.render(scene, camera);
            }
          }
          return raf();
        };
        for (let i = 0; i < 12; i++) await next();
        const t = await raf();
        let cpu = 0;
        for (let i = 0; i < 90; i++) {
          const a = performance.now(),
            pending = next();
          cpu += performance.now() - a;
          await pending;
        }
        return { stage, ms: ((await raf()) - t) / 91, submitMs: cpu / 90 };
      }, stage);
      console.log(row);
      out.push(row);
    }
    fs.writeFileSync(dir + "diagnose.json", JSON.stringify(out));
  }
  if (mode === "hud") {
    for (const hide of [false, true, true, false]) {
      console.log(
        hide,
        await p.evaluate(async (hide) => {
          lab.start(13042);
          document.querySelector("main").hidden = hide;
          window.paint = true;
          const raf = () => new Promise(nativeRAF);
          for (let i = 0; i < 15; i++) {
            lab.run(50);
            await raf();
          }
          const t = await raf();
          for (let i = 0; i < 100; i++) {
            lab.run(50);
            await raf();
          }
          return ((await raf()) - t) / 101;
        }, hide),
      );
    }
  }
  if (mode === "cost") {
    // Frame cost at fixed points of one race. The fastest of many renders is
    // the least disturbed by whatever else is using the GPU.
    const cost = await p.evaluate(() => {
      lab.start(13042);
      lab.view(0);
      const r = lab.renderer,
        g = r.getContext(),
        px = new Uint8Array(4);
      return [1, 8, 15, 24, 33, 38].map((stop) => {
        while (!lab.done && lab.time < stop) lab.run();
        const ms = [];
        for (let i = 0; i < 60; i++) {
          const t = performance.now();
          r.render(lab.scene, lab.camera);
          g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
          ms.push(performance.now() - t);
        }
        ms.sort((a, b) => a - b);
        return {
          stop,
          min: +ms[0].toFixed(2),
          p25: +ms[15].toFixed(2),
          calls: r.info.render.calls,
          triangles: r.info.render.triangles,
        };
      });
    });
    console.log(JSON.stringify(cost));
  }
  if (mode === "profile" || mode === "water") {
    assert.equal(label, "before");
    const out = [];
    for (const aa of mode === "water"
      ? [true, true]
      : [true, false, false, true]) {
      await open(!aa);
      for (const feature of mode === "water"
        ? ["base", "water", "water", "base"]
        : aa
          ? ["base", "shadow", "trees", "sea", "ui", "base"]
          : ["base", "base"]) {
        const cost = await p.evaluate(async (feature) => {
          lab.start(13042);
          for (let i = 0; i < 155; i++) lab.run(100);
          const r = lab.renderer,
            g = r.getContext(),
            buf = new Uint8Array(4);
          if (feature === "water" || window.originalSky) {
            const [dome, sea] = world.coast.children;
            window.originalSky ??= dome.material.fragmentShader;
            sea.visible = feature !== "water";
            dome.material.fragmentShader =
              feature === "water"
                ? window.originalSky.replace("if(d.y<0.){", "if(false){")
                : window.originalSky;
            dome.material.needsUpdate = true;
          }
          const render = () => {
            lab.run(25);
            world.coast.visible = feature !== "sea";
            r.shadowMap.enabled = feature !== "shadow";
            if (feature === "trees")
              world.sceneryChunks.forEach((c) => {
                if (c.trees) c.mesh.visible = false;
              });
            document.querySelector("main").hidden = feature === "ui";
            document.body.offsetHeight;
            r.render(lab.scene, lab.camera);
          };
          function block(n) {
            const t = performance.now();
            for (let i = 0; i < n; i++) render();
            g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, buf);
            return (performance.now() - t) / n;
          }
          block(8);
          const samples = Array.from({ length: 5 }, () => block(8));
          return {
            samples,
            ms: [...samples].sort((a, b) => a - b)[2],
            triangles: r.info.render.triangles,
          };
        }, feature);
        console.log(aa, feature, cost.ms, cost.triangles);
        out.push({ aa, feature, ...cost });
      }
    }
    fs.writeFileSync(dir + mode + ".json", JSON.stringify(out));
  }
  if (mode === "motion") {
    const cdp = await p.context().newCDPSession(p);
    await p.evaluate(() => {
      lab.start(13042);
      lab.view(0);
      window.events = {};
      window.sample = (cars, t) => {
        const c = cars[0],
          motion = c.motion;
        if (!motion) return;
        const save = (k) =>
          (window.events[k] ??= { t, s: c.s, x: c.x, ...motion });
        if (motion.velocity < -1.4 && motion.angular > 1) save("boost");
        if (motion.angular < -2.5) save("cone");
        if (motion.velocity > 0.57 && motion.angular < -0.6) save("joint");
        if (Math.abs(motion.roll) > 0.57) save("corner");
      };
    });
    const events =
      label !== "after"
        ? JSON.parse(
            fs.readFileSync(".local-d1/motion-after/events.json", "utf8"),
          )
        : await p.evaluate(() => {
            while (!lab.done && lab.time < 70) lab.run();
            return window.events;
          });
    console.log(events);
    fs.writeFileSync(dir + "events.json", JSON.stringify(events));
    const rows = [];
    for (const [id, event] of Object.entries(events)) {
      await p.evaluate(() => {
        window.sample = null;
        window.paint = false;
        lab.start(13042);
        lab.view(0);
      });
      for (const [i, d] of [-0.1, 0.08, 0.27, 0.6].entries()) {
        const values = await p.evaluate((target) => {
          window.paint = false;
          while (lab.time < target - 0.051 && !lab.done) lab.run();
          window.paint = true;
          lab.run();
          const c = lab.cars[0];
          return { time: lab.time, s: c.s, v: c.v, ...c.motion };
        }, event.t + d);
        rows.push({ id, i, ...values });
        const { data } = await cdp.send("Page.captureScreenshot", {
          format: "jpeg",
          quality: 92,
        });
        fs.writeFileSync(dir + id + i + ".jpg", Buffer.from(data, "base64"));
      }
    }
    fs.writeFileSync(dir + "motion.json", JSON.stringify(rows));
  }
  if (mode === "shots") {
    const client = await p.context().newCDPSession(p);
    const shot = async (name) =>
      fs.writeFileSync(
        dir + name + ".jpg",
        Buffer.from(
          (
            await client.send("Page.captureScreenshot", {
              format: "jpeg",
              quality: 94,
            })
          ).data,
          "base64",
        ),
      );
    const cases = [
      {
        seed: 13042,
        view: 0,
        targets: [
          0.1, 1, 2, 3, 4, 5, 15.5, 34.7, 35.7, 36.7, 37.7, 38.7, 39.65,
        ],
        id: "hud",
      },
      {
        seed: 13042,
        view: 2,
        targets: [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35, 38],
        id: "pov",
      },
    ];
    if (label === "after") {
      const data = JSON.parse(fs.readFileSync(dir + "stats.json"));
      for (const e of Array.from(
        { length: 20 },
        (_, i) =>
          data
            .filter((e) => e.ok && e.seed === 13040 + i)
            .sort(
              (a, b) =>
                Math.abs(a.t - (2 + 1.9 * i)) - Math.abs(b.t - (2 + 1.9 * i)),
            )[0],
      )) {
        cases.push({
          seed: e.seed,
          view: 1,
          targets: e.times,
          id: "pass" + e.seed,
        });
      }
    }
    for (const c of cases) {
      await p.evaluate((c) => {
        lab.start(c.seed);
        lab.view(c.view);
      }, c);
      for (const [i, t] of c.targets.entries()) {
        const result = await p.evaluate((t) => {
          window.paint = false;
          while (lab.time < t - 0.051 && !lab.done) lab.run();
          window.paint = true;
          lab.run();
          return [lab.time, ...lab.cars.map((c) => +c.s.toFixed(2))];
        }, t);
        console.log(c.id, i, result);
        await shot(c.id + i);
      }
    }
  }
} finally {
  await b?.close();
  await server.close();
}
