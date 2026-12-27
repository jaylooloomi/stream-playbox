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
      const connect = AudioNode.prototype.connect;
      const targets = new WeakMap();
      AudioNode.prototype.connect = function (target, ...args) {
        targets.set(this, target);
        return connect.call(this, target, ...args);
      };
      const disconnect = AudioNode.prototype.disconnect;
      AudioNode.prototype.disconnect = function (...args) {
        targets.delete(this);
        return disconnect.apply(this, args);
      };
      const tone = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.effectBus = targets.get(targets.get(this));
        return tone.apply(this, args);
      };
      const decoded = new WeakMap();
      const residual = (data) => {
        const n = data.length;
        return Math.abs(
          data[0] -
            data[n - 1] -
            (data[1] - data[0] + data[n - 1] - data[n - 2]) / 2,
        );
      };
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = async function (...args) {
        const buffer = await decode.apply(this, args);
        decoded.set(
          buffer,
          Array.from({ length: buffer.numberOfChannels }, (_, i) =>
            residual(buffer.getChannelData(i)),
          ),
        );
        return buffer;
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop && this.context instanceof AudioContext) {
          const meter = this.context.createAnalyser();
          const output = targets.get(this);
          this.connect(meter);
          window.loops.push({
            meter,
            source: this,
            connected: () => targets.has(output),
            offset: args[1] ?? 0,
            ended: false,
            before: decoded.get(this.buffer),
          });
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
    await p.tap('#done');
    await p.keyboard.press('h');
    await p.keyboard.press('4');
    assert.equal(new URL(p.url()).searchParams.get('theme'), 'space');
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('0');
    await p.keyboard.press('h');
    await p.tap('#sound');
    assert(await p.evaluate(() => loops.length === 2 &&
      loops.every(x => !x.ended && x.source.context.state === 'running')));
    // Keep the original two sources alive through both transport and decode failures.
    for (const response of [
      { status: 503, body: 'unavailable' },
      { status: 200, contentType: 'audio/mpeg', body: 'invalid MP3' },
    ]) {
      await p.route(
        '**/peach-audio/1.mp3',
        (route) => route.fulfill(response),
        { times: 1 },
      );
      await p.selectOption('#track', '1');
      await p.waitForFunction(() =>
        document.querySelector('#audio-status').textContent.includes('失敗'),
      );
      assert.equal(
        await p.inputValue('#track'),
        '3',
        'Failed switch lost original selection',
      );
      assert.equal(await p.getAttribute('#music', 'aria-pressed'), 'true');
      assert.equal(await p.getAttribute('#rain', 'aria-pressed'), 'true');
      assert.match(await p.textContent('#audio-status'), /雨後微光/);
      await p.waitForTimeout(550);
      assert(
        await p.evaluate(
          () => loops.length === 2 && loops.every((x) => !x.ended),
        ),
      );
    }
    await p.evaluate(() => {
      const t = document.querySelector('#track');
      for (const value of ['2', '3']) {
        t.value = value;
        t.dispatchEvent(new Event('change'));
      }
    });
    assert.match(await p.textContent('#audio-status'), /播放中 · 雨後微光/);
    assert.equal(await p.evaluate(() => loops.length), 2);
    await p.tap('#effects');
    await p.waitForSelector('#effects[aria-pressed=true]');
    assert(await p.evaluate(() => effectBus.context === loops[0].source.context));
    // Effects carry a fixed 2.4x lift over the slider position.
    const effectLevel = () => p.evaluate(() => Math.round(effectBus.gain.value / 2.4 * 1000) / 1000);
    assert.equal(await effectLevel(), 1);
    await p.locator('#effects-level').fill('25');
    assert.deepEqual(await p.locator('#mixer .percent').allTextContents(), [
      '35%', '12%', '25%',
    ]);
    await p.waitForFunction(() => Math.abs(effectBus.gain.value / 2.4 - 0.25) < 0.001);
    assert.equal(await p.inputValue('#music-level'), '35');
    assert.equal(await p.inputValue('#rain-level'), '12');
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
    const seams = await p.evaluate(async () => {
      const results = [];
      for (const { source, before } of loops.slice()) {
        const buffer = source.buffer;
        const ctx = new OfflineAudioContext(
          buffer.numberOfChannels,
          512,
          buffer.sampleRate,
        );
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        node.loop = true;
        node.connect(ctx.destination);
        node.start(0, (buffer.length - 256) / buffer.sampleRate);
        const rendered = await ctx.startRendering();
        for (let i = 0; i < buffer.numberOfChannels; i++) {
          const d = rendered.getChannelData(i);
          const after = Math.abs(
            d[256] - d[255] - (d[255] - d[254] + d[257] - d[256]) / 2,
          );
          results.push({
            before: before[i],
            after,
            peak: Math.max(...d.map(Math.abs)),
          });
        }
      }
      return results;
    });
    assert(seams.length >= 6);
    console.table(seams);
    for (const { before, after, peak } of seams) {
      assert(peak > 0 && peak < 1);
      assert(after < before * 0.01 + 1e-6);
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
    await p.keyboard.press('Shift+m');
    await p.waitForFunction(() => loops.every(x => x.ended));
    assert.equal(await p.textContent('#mute'), '恢復聲音');
    await p.keyboard.press('Shift+m');
    count += 2;
    await p.waitForFunction(() => loops.filter(x => !x.ended).length === 2);
    assert(await p.evaluate(() => loops.slice(-2).every(x =>
      x.offset > 0 && loops.slice(0, -2).some(y => y.source.buffer === x.source.buffer))));
    assert.equal(await p.inputValue('#track'), '3');
    await p.waitForSelector('#effects[aria-pressed=true]');
    assert.equal(await effectLevel(), 0.25);
    // Delay a successful decode until after mute. Fetch abort alone cannot
    // cancel a decode that is already in progress.
    await p.evaluate(() => {
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = async function (...args) {
        const buffer = await decode.apply(this, args);
        await new Promise((resolve) => {
          window.releaseDecode = resolve;
        });
        return buffer;
      };
    });
    await p.selectOption('#track', '2');
    await p.waitForFunction(() => !!window.releaseDecode);
    // Hide in the same task as mute, before the fade can finish.
    await p.evaluate(() => {
      document.querySelector('#mute').click();
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
      window.releaseDecode();
    });
    await p.waitForFunction(() => loops[0].source.context.state === 'suspended');
    assert(await p.evaluate(() => loops.every(x => x.ended || !x.connected())));
    await p.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await p.waitForSelector('#sound[aria-pressed=false]');
    assert.equal(await p.evaluate(() => loops.length), count);
    assert.equal(await p.textContent('#audio-status'), '已靜音');
    await p.tap('#effects');
    await p.waitForFunction(() => loops.every((x) => x.ended));
    await p.waitForSelector('#effects[aria-pressed=true]');
    assert.equal(await effectLevel(), 0.25);
    await visible(false);
    await visible(true);
    await p.focus('#effects-level');
    await p.keyboard.press('Shift+m');
    await p.waitForSelector('#sound[aria-pressed=false]');
    await p.tap('#mute');
    await p.waitForSelector('#effects[aria-pressed=true]');
    assert.equal(await p.getAttribute('#music', 'aria-pressed'), 'false');
    assert.equal(await p.getAttribute('#rain', 'aria-pressed'), 'false');
    assert.equal(await p.evaluate(() => loops.length), count);
    await p.tap('#mute');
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
