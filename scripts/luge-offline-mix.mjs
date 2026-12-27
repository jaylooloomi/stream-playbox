import { writeFileSync, appendFileSync } from "node:fs";
// Drive the same fixed-step race and Web Audio nodes at audio-clock boundaries.
// Only this harness treats scheduled OfflineAudioContext suspensions as audible.
export async function offlineMix(page, dir) {
  const file = dir + "13042.f32";
  writeFileSync(file, "");
  await page.exposeFunction("writePCM", (b) =>
    appendFileSync(file, Buffer.from(b, "base64")),
  );
  const data = await page.evaluate(async () => {
    lab.start(13042);
    lab.view(0);
    const hz = 48000,
      ctx = new OfflineAudioContext(2, 43 * hz, hz);
    const { road, music, wakes } = await lab.audio(ctx);
    const rows = [],
      events = [];
    for (const [key, describe] of [
      [
        "effect",
        (v) => (v === -5 ? "cone" : v === 5 ? "draft-release" : "gate" + v),
      ],
      ["seam", () => "joint"],
    ]) {
      if (!road[key]) continue;
      const orig = road[key].bind(road);
      road[key] = (v) => {
        events.push(describe(v));
        orig(v);
      };
    }
    let listener = 0,
      curve = 0;
    const update = road.update.bind(road);
    road.update = (...a) => {
      listener = a[1];
      curve = a[3];
      update(...a);
    };
    let last = 0;
    const jobs = [];
    for (let step = 1; step <= 2050; step++) {
      jobs.push(
        ctx.suspend(step / 50).then(() => {
          const now = ctx.currentTime;
          if (!lab.done) {
            if (step % 250 === 0) lab.view((step / 250) % 3);
            lab.run((now - last) * 1000);
            const c = lab.cars[listener];
            if (events.length || step % 25 === 0 || lab.done)
              rows.push([
                now.toFixed(3),
                lab.time.toFixed(3),
                listener,
                c.s.toFixed(2),
                (c.v * 3.6).toFixed(1),
                Math.abs(curve * c.v * c.v).toFixed(2),
                wakes[listener].charge.toFixed(2),
                music.active.source.playbackRate.value.toFixed(4),
                events.splice(0).join("+"),
              ]);
          }
          last = now;
          return ctx.resume();
        }),
      );
    }
    const buffer = await ctx.startRendering();
    await Promise.all(jobs);
    if (!lab.done) throw Error("race incomplete");
    const left = buffer.getChannelData(0),
      right = buffer.getChannelData(1);
    for (let start = 0; start < buffer.length; start += 48000) {
      const out = new Float32Array(96000);
      for (let i = 0; i < 48000; i++) {
        out[2 * i] = left[start + i];
        out[2 * i + 1] = right[start + i];
      }
      const bytes = new Uint8Array(out.buffer);
      let raw = "";
      for (let i = 0; i < bytes.length; i += 16384)
        raw += String.fromCharCode(...bytes.subarray(i, i + 16384));
      await window.writePCM(btoa(raw));
    }
    return rows;
  });
  writeFileSync(
    dir + "13042.csv",
    [
      "audio_s,race_s,rider,metres,kmh,bend_load,draft,rate,event",
      ...data.map((r) => r.join(",")),
    ].join("\n") + "\n",
  );
}
