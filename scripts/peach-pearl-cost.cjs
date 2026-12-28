const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
const { buildVersion } = require('./peach-stack.cjs');

// A v1 manicure with 40 individually placed pearls, no inherited decoration.
const bytes = Buffer.alloc(8 + 40 * 13);
bytes.writeDoubleBE(-1);
for (let i = 0; i < 40; i++) {
  const at = 8 + i * 13;
  bytes.writeUInt32BE(0x03ef91af, at);
  bytes.writeInt16BE(-32768, at + 4);
  bytes.writeUInt16BE(1, at + 6);
  bytes.writeUInt16BE((288 + i % 5 * 70) * 32, at + 8);
  bytes.writeUInt16BE((448 + Math.floor(i / 5) * 75) * 32, at + 10);
  bytes[at + 12] = 255;
}
async function sample(browser, files, revision) {
  const page = await browser.newPage({viewport:{width:960,height:540}});
  try {
    await serve(page, files);
    await page.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window), queue = [];
      window.requestAnimationFrame = cb => queue.push(cb);
      window.measure = async () => {
        const slider = document.querySelector('#steps input');
        if (slider.max !== '40') throw Error('Missing replay');
        const gl = document.querySelector('body > canvas').getContext('webgl2');
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
        const cpu = [], elapsed = [];
        let draws = 0, atBoundary;
        const arc = CanvasRenderingContext2D.prototype.arc;
        CanvasRenderingContext2D.prototype.arc = function (...args) {
          if (args[2] === 27 && this.canvas.width === 600) draws++;
          return arc.apply(this, args);
        };
        for (let i = 0; i <= 172; i++) {
          const before = slider.valueAsNumber;
          const start = performance.now();
          queue.splice(0).forEach(cb => cb(i * 200));
          if (i === 170) atBoundary = slider.valueAsNumber;
          const cost = performance.now() - start;
          await new Promise(resolve => raf(resolve));
          if (slider.valueAsNumber > before && before >= 5 && before < 39) {
            elapsed.push(performance.now() - start);
            cpu.push(cost);
          }
        }
        const summary = values => {
          values.sort((a,b) => a-b);
          return [.5,.95].map(p => +values[Math.ceil(p * values.length)-1].toFixed(2));
        };
        return {gpu, draws, atBoundary, count:cpu.length, cpu:summary(cpu), nextFrame:summary(elapsed)};
      };
    });
    await page.goto(localURL + '?process=1#look=42321-p!n1' + bytes.toString('base64url'));
    const stats = await page.evaluate(() => window.measure());
    console.log(revision, stats);
    assert.equal(stats.count, 34);
    if (revision === 'current') assert.equal(stats.atBoundary, 40);
    assert.equal(stats.draws, revision === 'current' ? 40 : 820);
  } finally { await page.close(); }
}
async function run() {
  const browser = await launch([]);
  try {
    const old = '2a2fa94', versions = new Map();
    for (const revision of [old,'current','current',old]) {
      if (!versions.has(revision)) versions.set(revision, await buildVersion(revision));
      await sample(browser, versions.get(revision), revision);
    }
  } finally { await browser.close(); }
}
run().catch(e => {console.error(e);process.exitCode = 1;});
