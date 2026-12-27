const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    await serve(page);
    await page.addInitScript(() => {
      const queue = [];
      window.requestAnimationFrame = cb => queue.push(cb);
      let clock = 0;
      window.tick = () => {
        for (const cb of queue.splice(0)) cb(clock);
        clock += 230;
      };
    });
    await page.goto(localURL + '#look=22310-p');
    const transitions = await page.evaluate(() => {
      const click = id => document.getElementById(id).click();
      click('make');
      const colors = document.querySelectorAll('#tray button');
      for (let i = 0; i < 8; i++) {
        colors[i % colors.length].click();
        click('coat');
      }
      click('finish');
      click('process');
      click('step-loop');
      // Pin only the replay phase to a reproducible 1.03x starting on lap two.
      Math.random = () => 0.75;
      const slider = document.querySelector('#steps input');
      const changes = [];
      for (let frame = 0; frame <= 77; frame++) {
        const before = slider.value;
        window.tick();
        if (before !== slider.value) changes.push([frame, slider.valueAsNumber]);
      }
      return changes;
    });
    // Each of the eight steps lasts 850ms at normal speed. Holds always
    // last two real seconds, even when the second lap runs faster.
    const expected = [];
    let offset = 0;
    for (const pace of [1, 1.03]) {
      for (let n = 1; n <= 8; n++)
        expected.push([Math.ceil((offset + n * 850 / pace) / 230), n]);
      offset += 6800 / pace + 2000;
      expected.push([Math.ceil(offset / 230), 0]);
    }
    assert.deepEqual(transitions, expected);
    console.log('Two timed eight-step manicures and final hold passed');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
