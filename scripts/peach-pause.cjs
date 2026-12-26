// Step the animation clock into the completed film's glint sequence.
const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
async function run() {
  const browser = await launch();
  try {
    const p = await browser.newPage({ viewport: { width: 360, height: 640 } });
    await serve(p);
    await p.addInitScript(() => {
      let queue = [],
        now;
      window.requestAnimationFrame = (cb) => queue.push(cb);
      window.step = (count) => {
        now ??= performance.now();
        for (let i = 0; i < count; i++) {
          const batch = queue;
          queue = [];
          for (const callback of batch) callback(now);
          now += 200;
        }
      };
    });
    await p.goto(localURL + '#look=11000-123');
    const step = (n) => p.evaluate((n) => window.step(n), n);
    const toggle = () =>
      p.evaluate(() => document.getElementById('play').click());
    const shot = () =>
      p.screenshot({ clip: { x: 15, y: 65, width: 330, height: 460 } });
    await step(38);
    await toggle();
    const frozen = await shot();
    await step(8);
    assert(frozen.equals(await shot()), 'Paused glints kept moving');
    await toggle();
    await step(4);
    assert(!frozen.equals(await shot()), 'Glints did not resume');
    console.log('Completion glints held during pause and continued on resume');
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
