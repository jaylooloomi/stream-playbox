// Run after npm run build. Observe real decoded buffers and audio output in Chromium.
const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
async function run() {
  const browser = await launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await serve(p);
    await p.addInitScript(() => {
      window.loops = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop) {
          const meter = this.context.createAnalyser();
          this.connect(meter);
          window.loops.push({ meter, source: this, ended: false });
          const item = window.loops.at(-1);
          this.onended = () => (item.ended = true);
        }
        return start.apply(this, args);
      };
    });
    await p.goto(localURL);
    await p.tap('#sound');
    assert.equal(await p.inputValue('#track'), '3');
    assert.equal(await p.evaluate(() => loops.length), 0);
    let count = 0;
    async function audible(seconds) {
      await p.waitForFunction(
        ({ count, seconds }) => {
          if (loops.length !== count) return false;
          const { source, meter } = loops.at(-1);
          const data = new Float32Array(2048);
          meter.getFloatTimeDomainData(data);
          return (
            Math.abs(source.buffer.duration - seconds) < 0.1 &&
            data.some((v) => Math.abs(v) > 0.001)
          );
        },
        { count: ++count, seconds },
        { timeout: 9000 },
      );
    }
    await p.tap('#music');
    await audible(46);
    await p.tap('#rain');
    await audible(36);
    await p.tap('#effects');
    await p.waitForSelector('#effects[aria-pressed=true]');
    // Headless Chromium keeps all tabs visible. Drive the visibility event
    // explicitly and inspect the real audio clock and sources.
    const visible = async (show) => {
      await p.evaluate((show) => {
        Object.defineProperty(document, 'hidden', {
          configurable: true,
          value: !show,
        });
        document.dispatchEvent(new Event('visibilitychange'));
      }, show);
      await p.waitForFunction(
        (state) => loops.every((x) => x.source.context.state === state),
        show ? 'running' : 'suspended',
      );
    };
    await visible(false);
    const stoppedAt = await p.evaluate(
      () => loops[0].source.context.currentTime,
    );
    await p.waitForTimeout(220);
    assert.equal(
      await p.evaluate(() => loops[0].source.context.currentTime),
      stoppedAt,
    );
    await visible(true);
    await p.waitForFunction(
      (t) => loops[0].source.context.currentTime > t,
      stoppedAt,
    );
    assert(
      await p.evaluate(
        () => loops.length === 2 && loops.every((x) => !x.ended),
      ),
    );
    console.log('Music and rain suspended and resumed on the same sources');
    if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
    for (const n of [1, 2, 4, 5]) {
      await p.selectOption('#track', String(n));
      await audible(46);
    }
    await p.evaluate(() => {
      const t = document.querySelector('#track');
      for (const value of ['1', '2', '3']) {
        t.value = value;
        t.dispatchEvent(new Event('change'));
      }
    });
    await audible(46);
    await p.waitForFunction(() => loops.filter((x) => !x.ended).length === 2);
    await p.tap('#mute');
    await p.waitForFunction(() => loops.every((x) => x.ended));
    await p.waitForSelector('#sound[aria-pressed=false]');
    await p.tap('#done');
    await p.tap('#share');
    const url = await p.inputValue('#link');
    const guest = await browser.newPage();
    await serve(guest);
    await guest.goto(url);
    await guest.click('#share');
    assert.equal(await guest.inputValue('#link'), url);
    await guest.click('#invite form button:last-child');
    await guest.click('#next');
    assert.equal(guest.url(), localURL);
    assert.deepEqual(errors, []);
    console.log(
      '5 music loops, rain, effects, rapid switching, mute and shared replay passed',
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
