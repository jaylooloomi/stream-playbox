// Step the animation clock into the completed film's glint sequence.
const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
async function run() {
  const browser = await launch();
  try {
    const p = await browser.newPage({ viewport: { width: 360, height: 640 } });
    await serve(p);
    await p.addInitScript(() => {
      window.draws = 0;
      const gl = WebGL2RenderingContext.prototype;
      const draw = gl.drawElements;
      gl.drawElements = function (...args) {
        window.draws++;
        return draw.apply(this, args);
      };
      let queue = [],
        now = 0;
      window.requestAnimationFrame = (cb) => queue.push(cb);
      window.step = (count, interval = 200) => {
        for (let i = 0; i < count; i++) {
          const batch = queue;
          queue = [];
          for (const callback of batch) callback(now);
          now += interval;
        }
      };
    });
    await p.goto(localURL + '#look=11000-123');
    const step = (n) => p.evaluate((n) => window.step(n), n);
    const toggle = () =>
      p.evaluate(() => document.getElementById('play').click());
    const shot = () =>
      p.screenshot({ clip: { x: 15, y: 65, width: 330, height: 460 },
        // The request card changes with the game state, not with motion.
        style: '#guest { visibility: hidden }' });
    // The first 10.36s include 7s work, 2.8s display/departure and
    // 0.56s arrival. A slow frame crossing arrival must keep the remainder.
    await step(58); // 11.4s at 5 fps
    // Exclude randomized desk props outside the phone.
    const blade = () => p.screenshot({clip:{x:90, y:109, width:170, height:103}});
    const repeated = await blade();
    await p.goto(localURL + '?restart=1#look=11000-123');
    await p.evaluate(() => window.step(26, 40)); // 1.00s at 25 fps
    assert(!repeated.equals(await blade()), "Missing the final 40ms");
    await step(1); // 1.04s
    assert(repeated.equals(await blade()), 'Arrival discarded part of the next stroke');
    await p.goto(localURL + '#look=11000-123');
    await step(38);
    await toggle();
    const frozen = await shot();
    await step(8);
    assert(frozen.equals(await shot()), 'Paused glints kept moving');
    await toggle();
    await step(4);
    assert(!frozen.equals(await shot()), 'Glints did not resume');
    console.log('Completion glints held during pause and continued on resume');
    // The first callback sets the clock. The film takes seven seconds and
    // starts leaving after 2.24 seconds of display time.
    await step(5);
    const center = await shot();
    await step(1);
    const outgoing = await shot();
    assert(!center.equals(outgoing), 'Finished phone did not move');
    await toggle();
    await step(6);
    assert(outgoing.equals(await shot()), 'Paused transition moved');
    await toggle();
    await step(4);
    const incoming = await shot();
    assert(!outgoing.equals(incoming), 'Next phone never arrived');
    await step(3);
    assert(!incoming.equals(await shot()), 'Arrival stalled');
    const click = (id) =>
      p.evaluate((id) => document.getElementById(id).click(), id);
    await click('next');
    await step(46);
    const finished = await shot();
    await step(2);
    await click('keep');
    await step(16);
    assert(await p.isVisible('#result'));
    assert(await p.isHidden('#auto'));
    assert(finished.equals(await shot()), 'Saved work was left off center');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await click('resume');
    await p.evaluate(() =>
      document.querySelectorAll('header button')[1].click(),
    );
    await step(37);
    const completed = await shot();
    const draws = await p.evaluate(() => window.draws);
    assert(draws > 0);
    await step(9);
    const still = await shot();
    assert(completed.equals(still), 'Reduced motion animated completion');
    assert.equal(await p.evaluate(() => window.draws), draws, 'Redrew a static result');
    await step(2);
    assert(still.equals(await shot()), 'Reduced motion still moved the phone');
    console.log('Departure, pause, arrival, keep and reduced motion passed');
    const recipe = () => p.evaluate(() => {
      document.getElementById('share').click();
      const value = document.getElementById('link').value;
      document.getElementById('invite').close();
      return value;
    });
    const original = await recipe();
    await step(3);
    const following = await recipe();
    assert.notEqual(original, following);
    await click('previous');
    assert.equal(await recipe(), original);
    await step(46);
    assert(still.equals(await shot()), 'Replay changed the film design');
    await step(5);
    assert.equal(await recipe(), following, 'Autoplay skipped forward history');
    await p.evaluate(() => document.querySelectorAll('header button')[3].click());
    assert(await p.isDisabled('#previous'));
    const history = [await recipe()];
    for (let i = 0; i < 14; i++) {
      await click('next');
      history.push(await recipe());
    }
    for (let i = 13; i >= 2; i--) {
      await click('previous');
      assert.equal(await recipe(), history[i]);
    }
    assert(await p.isDisabled('#previous'));
    await click('next');
    assert.equal(await recipe(), history[3]);
    for (const [width, height] of [[320, 568], [568, 320], [844, 390], [441, 820], [640, 800]]) {
      await p.setViewportSize({ width, height });
      if (width > height) {
        const hint = await p.locator('#hint').boundingBox();
        const tabs = await p.locator('header nav').boundingBox();
        assert(hint && hint.y >= tabs.y + tabs.height && hint.y + hint.height <= height);
        assert(hint.x >= 0 && hint.x + hint.width < width / 4);
      }
      const bar = await p.locator('#auto').boundingBox();
      assert(bar.x >= 0 && bar.y >= 0 && bar.x + bar.width <= width &&
        bar.y + bar.height <= height, JSON.stringify({ width, height, bar }));
    }
    console.log('Previous 12 looks, replay, forward navigation and controls passed');
    await p.setViewportSize({ width: 360, height: 640 });
    await p.keyboard.press('h');
    assert(await p.isHidden('footer'));
    await step(7);
    const replayFrame = await shot();
    await p.keyboard.press('Space');
    await step(10);
    assert(replayFrame.equals(await shot()), 'Space did not hold clean playback');
    await p.keyboard.press('ArrowLeft');
    assert.equal(await recipe(), history[2]);
    await p.keyboard.press('ArrowRight');
    assert.equal(await recipe(), history[3]);
    await p.keyboard.press('r');
    await step(7);
    assert(replayFrame.equals(await shot()), 'Replay did not repeat the same frame');
    await step(6);
    assert(!replayFrame.equals(await shot()), 'Replay stayed paused');
    assert(await p.isHidden('footer'));
    await p.keyboard.press('ArrowRight');
    assert.equal(await recipe(), history[4], 'Replay erased forward history');
    await click('share');
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('r');
    assert(await p.isVisible('#invite'));
    await p.keyboard.press('Escape');
    assert.equal(await recipe(), history[4], 'Dialog allowed navigation');
    await p.keyboard.press('h');
    assert(await p.isVisible('footer'));
    await p.keyboard.press('ArrowLeft');
    assert.equal(await recipe(), history[4], 'Shortcut escaped clean playback');
    console.log('Clean pause, previous, replay and next passed');
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.goto(localURL + '?motion=1#look=42321-p');
    await step(56);
    await toggle();
    const glint = await shot();
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.waitForTimeout(100);
    await step(1);
    const settled = await shot();
    assert(!glint.equals(settled), 'Paused nail kept its shine after motion changed');
    await toggle();
    await step(5);
    assert(settled.equals(await shot()), 'Nail restarted its shine on resume');
    console.log('Live reduced motion settled paused manicure');
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.goto(localURL + '?clean=1&hold=5#look=11000-123');
    const speed = () => p.evaluate(() => document.getElementById('speed').click());
    await speed();
    await step(31); // 6 seconds, including 3.5 seconds of work at 2x.
    const held = await shot();
    await toggle();
    await step(30);
    await toggle();
    await speed(); // 0.5x during the hold
    await step(12);
    assert(held.equals(await shot()), 'Custom hold ended early');
    await step(2);
    assert(!held.equals(await shot()), 'Custom hold did not release');
    console.log('Five-second hold survived pause and speed change');
    await p.goto(localURL + '?clean=1&hold=7#look=11000-123');
    await p.keyboard.press('h');
    const share = () => p.evaluate(() => document.getElementById('share').click());
    await share();
    const url = () => p.inputValue('#link');
    const choose = value => p.locator('#link-mode').selectOption(value);
    const interactive = await url();
    assert.equal(new URL(interactive).search, '');
    await choose('loop');
    const loop = await url();
    assert.equal(loop, localURL + '?clean=1&hold=7' + new URL(interactive).hash);
    await choose('mix');
    const mix = await url();
    assert.equal(mix, localURL + '?clean=1&hold=7');
    // Simulate a permission prompt without touching the system clipboard.
    await p.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: text => new Promise((resolve, reject) => {
          window.pendingCopy = { text, resolve, reject };
        }),
      }});
    });
    const copy = () => p.evaluate(() => document.querySelector('#copy').click());
    const label = () => p.textContent('#copy');
    const ready = await label();
    await copy();
    assert.equal(await p.evaluate(() => pendingCopy.text), mix);
    await choose('space');
    await p.evaluate(() => pendingCopy.resolve());
    assert.equal(await label(), ready, 'Old copy marked a different theme as copied');
    await copy();
    await p.evaluate(() => pendingCopy.resolve());
    assert.notEqual(await label(), ready);
    await copy();
    await p.keyboard.press('Escape');
    await share();
    await choose('space');
    await p.evaluate(() => pendingCopy.reject());
    assert.equal(await label(), ready, 'Earlier dialog changed the new copy prompt');
    await copy();
    await p.evaluate(() => pendingCopy.reject());
    assert(await p.evaluate(() => {
      const link = document.querySelector('#link');
      return document.activeElement === link && link.selectionStart === 0 &&
        link.selectionEnd === link.value.length;
    }));
    const space = await url();
    assert.equal(space, mix + '&theme=space');
    await p.evaluate(() => document.getElementById('lean').click());
    assert.equal(await url(), space + '&aa=0');
    await choose('play');
    assert.equal(await url(), interactive);
    assert(await p.locator('#lean-option').isHidden());
    await p.keyboard.press('Escape');
    await share();
    assert.equal(await url(), interactive);
    for (const target of [loop, mix]) {
      await p.goto('about:blank');
      await p.goto(target);
      await step(1);
      assert(await p.locator('body.clean').count());
      assert.equal(await p.locator('header button.active').evaluate(b =>
        Array.from(b.parentElement.children).indexOf(b)), target === loop ? 1 : 3);
    }
    console.log('Interactive, single replay and mixed stream links passed');
    await p.goto(space);
    await step(1);
    for (let i = 0; i < 6; i++) {
      await share();
      const look = new URL(await url());
      assert.equal(look.hash[7], String(i % 3));
      assert.equal(look.hash[9], '3');
      assert.equal(look.search, '');
      await p.keyboard.press('Escape');
      await p.keyboard.press('ArrowRight');
      await step(1);
    }
    console.log('Space theme held for two rounds of all three activities');
    // Let the clock advance without next/previous input.
    await speed();
    for (const mode of ['1', '2', '0']) {
      const recipe = await p.evaluate(expected => {
        for (let i = 0; i < 12; i++) {
          window.step(10);
          document.getElementById('share').click();
          const hash = new URL(document.getElementById('link').value).hash;
          document.getElementById('invite').close();
          if (hash[7] === expected) return hash;
        }
      }, mode);
      assert.equal(recipe?.[9], '3', 'Timed theme transition to mode ' + mode);
    }
    console.log('Timed theme rotation returned to phone cases');
    const current = async () => {
      await share();
      const hash = new URL(await url()).hash;
      await p.keyboard.press('Escape');
      return hash;
    };
    await p.keyboard.press('Space');
    await p.keyboard.press('ArrowLeft');
    await step(1);
    const prior = await current();
    const pausedTheme = await shot();
    await p.keyboard.press('2');
    await step(10);
    assert.equal(await current(), prior);
    assert(pausedTheme.equals(await shot()), 'Theme key disturbed paused work');
    assert.equal(new URL(p.url()).search, '?clean=1&hold=7&theme=ocean');
    await p.keyboard.press('ArrowRight');
    assert.equal((await current())[9], '1');
    await p.keyboard.press('ArrowLeft');
    assert.equal(await current(), prior);
    await p.keyboard.press('0');
    assert.equal(p.url(), mix);
    console.log('Live theme change, hold, history and reset passed');
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
