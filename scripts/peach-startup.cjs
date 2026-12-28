const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const p = await browser.newPage({ viewport: { width: 320, height: 568 } });
    p.setDefaultTimeout(12000);
    await serve(p);
    let release;
    const blocked = new Promise((resolve) => {
      release = resolve;
    });
    await p.route(
      '**/assets/*.js',
      async (route) => {
        await blocked;
        await route.abort();
      },
      { times: 1 },
    );
    await p.goto(localURL + '#look=20310-p', { waitUntil: 'commit' });
    await p.waitForSelector('#arrival');
    assert(await p.isHidden('#make'));
    if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
    await p.waitForSelector('#retry', { timeout: 21000 });
    assert.match(await p.textContent('#arrival-status'), /繼續等待/);
    release();
    await p.waitForFunction(() =>
      document.getElementById('arrival-status').textContent.includes('網路'),
    );
    await p.click('#retry');
    await p.waitForSelector('#make');
    assert(p.url().endsWith('#look=20310-p'));
    await p.click('#make');
    await p.mouse.click(160, 225);
    await p.waitForSelector('#undo:enabled');
    await p.evaluate(() => {
      window.ext = document
        .querySelector('body > canvas')
        .getContext('webgl2')
        .getExtension('WEBGL_lose_context');
      window.ext.loseContext();
    });
    await p.waitForSelector('#arrival');
    assert(await p.isHidden('#undo'));
    await p.waitForSelector('#retry', { timeout: 18000 });
    assert.match(await p.textContent('#arrival-status'), /草稿/);
    await p.evaluate(() => window.ext.restoreContext());
    await p.waitForSelector('#undo:enabled');
    assert(await p.isHidden('#arrival'));
    await p.click('#undo');
    assert(await p.isDisabled('#finish'));
    await p.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : original.call(this, type, ...args);
      };
    });
    await p.reload();
    await p.waitForSelector('#retry');
    assert.match(await p.textContent('#arrival-status'), /WebGL 2/);
    assert(await p.isHidden('#make'));
    console.log(
      'Slow and failed startup, retry, delayed recovery, undo and unavailable WebGL passed',
    );
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
