// Run against an isolated copy of the production build, with Playwright available to Node.
const { launch, serve, localURL } = require('./peach-browser.cjs');
const { performance } = require('node:perf_hooks');
const { setTimeout: wait } = require('node:timers/promises');

async function run() {
  const local = process.argv[2] === 'dist';
  const url = local ? localURL + '?clean=1' : process.argv[2];
  const minutes = Number(process.argv[3] ?? 30);
  const mixed = process.argv.includes('--mix');
  if (!url || !(minutes > 0))
    throw new Error('Usage: node scripts/peach-soak.cjs URL [minutes]');
  const browser = await launch();
  const errors = [];
  try {
    const page = await browser.newPage({
      viewport: { width: 360, height: 640 },
    });
    if (local) await serve(page);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('crash', () => errors.push('Page crashed'));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    if (mixed)
      await page.addInitScript(() => {
        const start = AudioBufferSourceNode.prototype.start;
        window.channels = [];
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (this.loop) {
            const meter = this.context.createAnalyser();
            meter.fftSize = 2048;
            this.connect(meter);
            const channel = {
              meter,
              source: this,
              start: this.context.currentTime,
              ended: false,
            };
            window.channels.push(channel);
            this.addEventListener('ended', () => (channel.ended = true));
          }
          return start.apply(this, args);
        };
      });
    await page.goto(url);
    await page.waitForSelector('body > canvas');
    if (mixed) {
      await page.keyboard.press('h');
      await page.click('#sound');
      for (const id of ['music', 'rain', 'effects']) await page.click('#' + id);
      await page.waitForFunction(() => window.channels.length === 2);
      await page.waitForSelector('#effects[aria-pressed=true]');
      await page.click('#done');
      await page.keyboard.press('h');
    }
    const client = await page.context().newCDPSession(page);
    const renderer = await page.evaluate(() => {
      const canvas = document.querySelector('body > canvas');
      const gl = canvas.getContext('webgl2');
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const state = (window.peachSample = { frames: [], modes: [], lost: 0 });
      canvas.addEventListener('webglcontextlost', () => state.lost++);
      let last = performance.now();
      let mode;
      function frame(now) {
        const hint = document.querySelector('#hint').textContent;
        if (hint !== mode) {
          mode = hint;
          state.modes.push(mode);
        }
        if (now > last) state.frames.push(now - last);
        last = now;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
      return info
        ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER);
    });
    console.log(
      JSON.stringify({ started: new Date().toISOString(), renderer, minutes }),
    );
    const start = performance.now();
    const stop = start + minutes * 60000;
    let lastChange = start;
    let transitions = 0;
    let previousMode;
    const sequence = [
      '點一下貼上貼紙',
      '向下拖曳刮板，推走氣泡',
      '拖曳筆刷，自由上色',
    ];
    do {
      await wait(Math.min(30000, stop - performance.now()));
      const sample = await page.evaluate(() => {
        const state = window.peachSample;
        const frames = state.frames.splice(0).sort((a, b) => a - b);
        return {
          modes: state.modes.splice(0),
          lost: state.lost,
          audio: window.channels?.map(({ source, start, ended, meter }) => {
            const data = new Float32Array(meter.fftSize);
            meter.getFloatTimeDomainData(data);
            const power = data.reduce((sum, x) => sum + x * x, 0) / data.length;
            return {
              sourceDb: Math.round(10 * Math.log10(Math.max(1e-12, power))),
              duration: Math.round(source.buffer.duration),
              running: !ended && source.context.state === 'running',
              seconds: Math.round(source.context.currentTime - start),
            };
          }),
          frames: frames.length,
          fps:
            Math.round(
              (10000 * frames.length) / frames.reduce((a, b) => a + b, 0),
            ) / 10,
          p95ms: Math.round(frames[Math.floor(frames.length * 0.95)]),
        };
      });
      if (sample.modes.length) lastChange = performance.now();
      if (
        mixed &&
        (sample.audio.length !== 2 ||
          sample.audio.some(
            (c) =>
              !c.running || c.seconds < (performance.now() - start) / 1000 - 4,
          ))
      )
        errors.push('Audio stopped or fell behind');
      for (const mode of sample.modes) {
        const index = sequence.indexOf(mode);
        if (
          index < 0 ||
          (previousMode !== undefined && index !== (previousMode + 1) % 3)
        )
          errors.push('Unexpected scene order: ' + mode);
        if (previousMode !== undefined) transitions++;
        previousMode = index;
      }
      const heap = await client.send('Runtime.getHeapUsage');
      const nodes = await client.send('Memory.getDOMCounters');
      console.log(
        JSON.stringify({
          seconds: Math.round((performance.now() - start) / 1000),
          ...sample,
          heapMB: Math.round(heap.usedSize / 1048576),
          backingMB: Math.round(heap.backingStorageSize / 1048576),
          nodes: nodes.nodes,
          errors,
        }),
      );
      if (
        errors.length ||
        sample.lost ||
        performance.now() - lastChange > 120000
      )
        throw new Error('Playback failure or no scene change in two minutes');
    } while (performance.now() < stop);
    if (minutes >= 2 && transitions < 4) throw new Error('Incomplete cycle');
    console.log(
      JSON.stringify({ finished: new Date().toISOString(), transitions }),
    );
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
