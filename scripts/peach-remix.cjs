// Compare the center of two independently loaded works at different playback times.
const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
const { readFile } = require('node:fs/promises');
async function run() {
  const browser = await launch();
  try {
    const errors = [];
    async function open() {
      const p = await browser.newPage({
        viewport: { width: 320, height: 568 },
        hasTouch: true,
        isMobile: true,
      });
      p.on('pageerror', (err) => errors.push(err.message));
      await serve(p);
      return p;
    }
    const host = await open(),
      guest = await open();
    async function save(p) {
      await p.tap('#keep');
      const download = p.waitForEvent('download');
      await p.tap('#save');
      const buffer = await readFile(await (await download).path());
      assert.equal(buffer.readUInt32BE(16), 1080);
      assert.equal(buffer.readUInt32BE(20), 1920);
      return p.evaluate(async (bytes) => {
        const image = await createImageBitmap(
          new Blob([bytes], { type: 'image/png' }),
        );
        const ctx = new OffscreenCanvas(320, 568).getContext('2d');
        ctx.drawImage(image, 0, 0, 320, 568);
        image.close();
        return Array.from(ctx.getImageData(96, 160, 128, 248).data);
      }, new Uint8Array(buffer));
    }
    for (const mode of [0, 1, 2]) {
      await host.goto(localURL);
      await host.locator('header button').nth(mode).tap();
      await host.tap('#share');
      const url = await host.inputValue('#link');
      await host.tap('#invite form button:last-child');
      const original = await save(host);
      await guest.goto(url);
      await guest.waitForTimeout(950);
      if (process.argv[2])
        await guest.screenshot({
          path: process.argv[2] + '/remix' + mode + '.png',
        });
      const copy = await save(guest);
      const mismatch =
        original.filter((v, i) => Math.abs(v - copy[i]) > 8).length /
        original.length;
      console.log({ mode, mismatch });
      assert(mismatch < 0.002);
      await guest.tap('#compare');
      if (mode === 0) {
        assert(await guest.isEnabled('#finish'));
        await guest.tap('#theme');
      } else if (mode === 1) {
        assert((await guest.textContent('#hint')).endsWith(' 0%'));
        continue;
      } else {
        await guest.tap('[data-tool=pearl]');
        await guest.touchscreen.tap(160, 230);
      }
      await guest.tap('#finish');
      await guest.tap('#compare');
      await guest.waitForSelector('#pair[open]');
      await guest.tap('#pair [value=clear]');
    }
    await guest.locator('header button').nth(1).tap();
    await guest.waitForSelector('#edit:not([hidden])');
    assert.equal(await guest.textContent('#finish'), '完成 B');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
