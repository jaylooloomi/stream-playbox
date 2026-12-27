import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

// Called from the existing course harness. Capture only timings on this
// temporary browser, with no Chromium trace payloads or browsing data saved.
export async function profilePipeline(page, dir) {
  const cdp = await page.context().newCDPSession(page);
  const pixels = await page.evaluate(() => {
    const { renderer: r, camera, scene } = lab,
      gl = r.getContext();
    const { coast } = world,
      order = coast.renderOrder;
    const stats = [];
    const frame = (priority) => {
      coast.renderOrder = priority;
      r.render(scene, camera);
      const data = new Uint8Array(
        gl.drawingBufferWidth * gl.drawingBufferHeight * 4,
      );
      gl.readPixels(
        0,
        0,
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        data,
      );
      return data;
    };
    for (const seed of [13042, 13043, 13044]) {
      lab.start(seed);
      for (const [view, time] of [
        [0, 5],
        [1, 10],
        [2, 15],
        [0, 23],
        [1, 35],
      ]) {
        lab.view(view);
        while (lab.time < time - 0.05) lab.run();
        const a = frame(0),
          b = frame(order);
        let changed = 0,
          max = 0;
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.max(
            Math.abs(a[i] - b[i]),
            Math.abs(a[i + 1] - b[i + 1]),
            Math.abs(a[i + 2] - b[i + 2]),
          );
          if (d) changed++;
          max = Math.max(d, max);
        }
        stats.push({ seed, time, view, changed, max });
      }
    }
    return {
      order,
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      stats,
    };
  });
  assert.equal(pixels.order, 1);
  console.log(
    "Changed pixels",
    pixels.stats.map((r) => r.changed),
  );
  const report = { pixels, runs: [] };
  const events = [
    "DXGISwapChainImageBacking::Present",
    "SkiaOutputSurfaceImplOnGpu::SwapBuffers",
    "FireAnimationFrame",
  ];
  const trace = {};
  cdp.on("Tracing.dataCollected", ({ value }) => {
    for (const { name, dur, ph } of value)
      if (ph === "X" && events.includes(name) && Number.isFinite(dur))
        (trace[name] ??= []).push(dur / 1000);
  });
  function summary(a) {
    a.sort((x, y) => x - y);
    return a.length
      ? {
          count: a.length,
          mean: a.reduce((x, y) => x + y) / a.length,
          p50: a[Math.floor(a.length * 0.5)],
          p95: a[Math.ceil(a.length * 0.95) - 1],
        }
      : null;
  }
  for (const priority of [0, 1, 1, 0]) {
    await page.evaluate(async (priority) => {
      lab.start(13042);
      lab.view(0);
      world.coast.renderOrder = priority;
      window.paint = false;
      for (let i = 0; i < 130; i++) lab.run(100);
      window.paint = true;
      for (let i = 0; i < 12; i++) {
        lab.run(25);
        await new Promise(nativeRAF);
      }
    }, priority);
    for (const key of events) trace[key] = [];
    await cdp.send("Tracing.start", {
      categories: "viz,gpu,devtools.timeline",
      options: "record-until-full",
    });
    const samples = await page.evaluate(async () => {
      const gl = lab.renderer.getContext(),
        ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      const queue = [],
        gpu = [],
        submit = [],
        interval = [];
      function collect() {
        if (!ext) return;
        const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
        while (
          queue.length &&
          (disjoint ||
            gl.getQueryParameter(queue[0], gl.QUERY_RESULT_AVAILABLE))
        ) {
          const q = queue.shift();
          if (!disjoint)
            gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
          gl.deleteQuery(q);
        }
      }
      let last = await new Promise(nativeRAF);
      for (let i = 0; i < 180; i++) {
        const q = ext && gl.createQuery();
        if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        const t = performance.now();
        lab.run(25);
        submit.push(performance.now() - t);
        if (q) {
          gl.endQuery(ext.TIME_ELAPSED_EXT);
          queue.push(q);
        }
        const now = await new Promise(nativeRAF);
        interval.push(now - last);
        last = now;
        collect();
      }
      for (let i = 0; i < 10 && queue.length; i++) {
        await new Promise(nativeRAF);
        collect();
      }
      queue.forEach((q) => gl.deleteQuery(q));
      return { gpu, submit, interval };
    });
    const done = new Promise((resolve) =>
      cdp.once("Tracing.tracingComplete", resolve),
    );
    await cdp.send("Tracing.end");
    await done;
    const row = { priority };
    for (const [k, a] of Object.entries({ ...samples, ...trace }))
      row[k] = summary(a);
    console.log(
      priority,
      row.interval.mean,
      row.gpu?.p50,
      row[events[0]]?.mean,
    );
    report.runs.push(row);
  }
  writeFileSync(dir + "pipeline.json", JSON.stringify(report, null, 2) + "\n");
  await cdp.detach();
}
