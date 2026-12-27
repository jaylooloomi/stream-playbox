// All test builds are served in-memory. No development server, real accounts
// or external assets are needed for the browser checks.
const { chromium } = require('playwright');
const { readFile } = require('node:fs/promises');

// Chrome can move a 2D canvas from GPU to CPU mid-run, changing gradient
// rounding. Pin it to CPU so byte equality only measures the game. Timing
// scripts pass an empty list to keep the normal rendering path.
function launch(args = ['--disable-accelerated-2d-canvas']) {
  return chromium.launch({
    executablePath: process.env.PEACH_CHROME || undefined,
    args: [...args, ...(process.env.PEACH_SOFTWARE ? ['--enable-unsafe-swiftshader'] : [])],
  });
}

const gamePath = '/games/peach-studio/';
const localURL = 'http://localhost' + gamePath;
async function serve(page, files, particles = false) {
  // Settled frames compare exactly without waiting for confetti to land.
  if (!particles) await page.addInitScript(() => { window.peachStill = true; });
  const index = gamePath + 'index.html';
  if (!files) {
    const html = await readFile('dist' + index);
    files = new Map([[index, html]]);
    for (const match of html
      .toString()
      .matchAll(/"(\/assets\/[\w.-]+\.(?:js|css))"/g)) {
      files.set(match[1], await readFile('dist' + match[1]));
    }
  }
  await page.route('**/*', async (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== 'http://localhost') return route.abort();
    if (/^\/peach-audio\/[1-6]\.mp3$/.test(pathname)) {
      return route.fulfill({
        body: await readFile('dist' + pathname),
        contentType: 'audio/mpeg',
      });
    }
    const body = files.get(pathname === gamePath ? index : pathname);
    if (!body) return route.abort();
    const contentType =
      pathname === gamePath
        ? 'text/html; charset=utf-8'
        : pathname.endsWith('.css')
          ? 'text/css'
          : 'text/javascript';
    return route.fulfill({ body, contentType });
  });
}
// Largest channel difference between two PNGs of the same size. Uploading the
// same artwork again can round an isolated channel by one, never more.
function photoDrift(page, ...photos) {
  return page.evaluate(async data => {
    const [a, b] = await Promise.all(data.map(async png => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + png;
      await img.decode();
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.canvas.width = img.width;
      ctx.canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, img.width, img.height).data;
    }));
    if (a.length !== b.length) return Infinity;
    let most = 0;
    for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i] - b[i]));
    return most;
  }, photos.map(photo => Buffer.isBuffer(photo) ? photo.toString('base64') : photo.replace(/^data:.*?,/, '')));
}
module.exports = { launch, serve, localURL, photoDrift };
