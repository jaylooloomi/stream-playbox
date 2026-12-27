const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const p = await browser.newPage({ viewport: { width: 320, height: 568 } });
    await serve(p);
    p.setDefaultTimeout(10000);
    await p.addInitScript(() => {
      let seed = 913;
      Math.random = () => ((seed = Math.imul(seed, 16807) >>> 0) / 4294967296);
    });
    const render = async (code) => {
      await p.goto('about:blank');
      await p.goto(localURL + '#look=' + code);
      await p.click('#keep');
      await p.waitForSelector('#result:not([hidden])');
      const download = p.waitForEvent('download');
      await p.click('#save');
      const image = await fs.readFile(await (await download).path());
      return image;
    };
    for (const version of [1, 2, 3]) {
      const code = version + '232' + (version - 1) + '-p';
      const image = await render(code);
      const file = path.join(process.env.TEMP, 'peach-legacy-' + version + '.png');
      if (process.argv.includes('--baseline')) await fs.writeFile(file, image);
      else if (process.argv.includes('--compare'))
        assert(image.equals(await fs.readFile(file)), 'Changed ' + code);
    }
    console.log('Three legacy designs rendered');
    const gallery = await browser.newPage({ viewport: { width: 750, height: 720 } });
    await gallery.setContent('<body style="margin:0"><canvas width="750" height="720"></canvas></body>');
    const samples = new Set();
    for (let i = 0; i < 15; i++) {
      const code = '42' + (i % 5) + Math.floor(i / 5) + (i % 3) + '-p';
      const png = await render(code);
      const sample = await gallery.evaluate(async ({ i, data }) => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + data;
        await image.decode();
        const ctx = document.querySelector('canvas').getContext('2d');
        const x = (i % 5) * 150, y = Math.floor(i / 5) * 240;
        ctx.drawImage(image, 90, 240, 900, 1440, x, y, 150, 240);
        return ctx.getImageData(x + 73, y + 55, 5, 125).data.join(',');
      }, { i, data: png.toString('base64') });
      samples.add(sample);
    }
    if (process.argv.includes('--photos'))
      await gallery.screenshot({path: 'docs/peach-studio/gradients.png'});
    assert.equal(samples.size, 15);
    console.log('15 distinct exported nail samples passed');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
