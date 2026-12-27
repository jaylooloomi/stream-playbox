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
    async function save(p, keep = true) {
      if (keep) await p.tap('#keep');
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
    await host.goto(localURL + '#look=20310-p');
    await host.tap('#make');
    await host.touchscreen.tap(160, 200);
    await host.tap('[data-edit=larger]');
    await host.tap('[data-edit=rotate]');
    await host.locator('#packs button').nth(2).tap();
    await host.locator('#tray button').nth(3).tap();
    await host.touchscreen.tap(160, 244);
    await host.tap('#theme');
    await host.tap('#finish');
    const artwork = await save(host, false);
    await host.tap('#share-case');
    const shared = await host.inputValue('#link');
    assert(shared.includes('~'));
    await host.tap('#compact');
    const short = await host.inputValue('#link');
    assert(short.length < shared.length && short.includes('#c1'));
    assert.equal(
      await host.textContent('#link-length'),
      short.length + ' 字元',
    );
    await host.tap('#compact');
    assert.equal(await host.inputValue('#link'), shared);
    const closeInvite = () => host.tap('#invite form button:last-child');
    await closeInvite();
    await host.tap('#compare');
    await host.tap('#theme');
    await host.touchscreen.tap(148, 302);
    await host.tap('#finish');
    await host.tap('#share-case');
    const alternate = await host.inputValue('#link');
    assert.notEqual(alternate.split('~')[1], shared.split('~')[1]);
    await closeInvite();
    await host.tap('#compare');
    async function checkPair() {
      for (const [side, url] of [['a', shared], ['b', alternate]]) {
        await host.tap('#share-' + side);
        assert.equal(await host.inputValue('#link'), url);
        await host.tap('#compact');
        if (side === 'a') assert.equal(await host.inputValue('#link'), short);
        await closeInvite();
      }
    }
    await checkPair();
    await host.tap('#pair [value=edit-a]');
    await host.tap('#finish');
    await host.tap('#compare');
    await checkPair();
    console.log('Both case links preserved after editing A');
    await guest.goto(localURL + '?compact=1' + new URL(short).hash);
    const reduced = await save(guest);
    const changed = artwork.filter(
      (v, i) => Math.abs(v - reduced[i]) > 8,
    ).length;
    console.log('Compact case replay', { changed, total: artwork.length });
    assert(changed / artwork.length < 0.002);
    await guest.reload();
    await guest.tap('#make');
    await guest.tap('#finish');
    await guest.tap('#share-case');
    await guest.tap('#compact');
    assert.equal(await guest.inputValue('#link'), short);
    await guest.goto(localURL + '?guest=1' + new URL(shared).hash);
    assert.equal(await guest.textContent('#make'), '接著改');
    const replay = await save(guest);
    const difference = artwork.filter(
      (v, i) => Math.abs(v - replay[i]) > 8,
    ).length;
    assert(difference / artwork.length < 0.002, 'Changed custom layout');
    await guest.reload();
    await guest.tap('#make');
    assert(await guest.isEnabled('#finish'));
    await guest.tap('#theme');
    await guest.tap('#undo');
    await guest.tap('#finish');
    await guest.tap('#share-case');
    assert.equal(await guest.inputValue('#link'), shared);
    console.log('Custom case replay and editable round trip', { difference });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
