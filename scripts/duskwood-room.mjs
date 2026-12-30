// Run from repository root against Vite. Only the transport is simulated.
// Skip WebGL draws and let the local AI choose legal moves in each browser.
import { chromium } from 'playwright';
import mqtt from 'mqtt-packet';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const peers = [],
  sockets = [];
async function launch() {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });
  const p = await b.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => {
    throw e;
  });
  await p.route('**/games/duskwood/game.js*', async (route) => {
    const r = await route.fetch();
    const source = (await r.text())
      .replace('function frame(now) {', 'function frame(now) { speed=50;')
      .replace(/render\(\s*s,\s*clock,.*?;/s, ';');
    await route.fulfill({
      response: r,
      body:
        source +
        `
 window.playOne=()=>{
 if(s.win)return [s.win,seq];
 if(!mine()||s.rolling||slide||action||queue.length)return;
 if(!s.roll){$('step').click();return;}
 const view=s.side?s:{...s,side:1,units:s.units.map(u=>({...u,team:1-u.team}))};
 const move=cpuAction(view,2);
 if(!move){$('step').click();return;}
 const orig=u=>s.units[view.units.indexOf(u)];
 queue=[{u:orig(move.u),v:orig(move.v),p:move.p}];wait=0;
 };
 `,
    });
  });
  await p.routeWebSocket(/broker.emqx.io/, (ws) => {
    const parser = mqtt.parser(),
      send = (o) => ws.send(mqtt.generate(o));
    sockets.push(ws);
    peers.push(send);
    ws.onClose(() => {
      if (peers.includes(send)) peers.splice(peers.indexOf(send), 1);
    });
    parser.on('packet', (m) => {
      if (m.cmd === 'connect') send({ cmd: 'connack', returnCode: 0 });
      if (m.cmd === 'subscribe')
        send({ cmd: 'suback', messageId: m.messageId, granted: [1] });
      if (m.cmd === 'pingreq') send({ cmd: 'pingresp' });
      if (m.cmd === 'publish') {
        send({ cmd: 'puback', messageId: m.messageId });
        for (const relay of peers)
          relay({ cmd: 'publish', topic: m.topic, payload: m.payload, qos: 0 });
      }
    });
    ws.onMessage((bytes) => parser.parse(Buffer.from(bytes)));
  });
  return [b, p];
}
(async () => {
  const [[a, p], [b, q]] = await Promise.all([launch(), launch()]);
  try {
    await p.goto(
      new URL('games/duskwood/?mode=arena&host=1&lang=en', process.argv[2])
        .href,
    );
    await p.click('#qr');
    await p.waitForFunction(
      () => document.querySelector('#scan').naturalWidth > 0,
    );
    await q.goto(await p.inputValue('#invite'));
    await q.click('#ready');
    await p.click('#ready');
    for (const x of [p, q]) {
      await x.waitForSelector('#ready', { state: 'hidden' });
      console.log(await x.innerText('#roomStatus'));
    }
    await p.waitForTimeout(200);
    peers.shift();
    await sockets[0].close({ code: 1011, reason: 'test' });
    await p.waitForTimeout(3500);
    assert.equal(sockets.length, 3);
    assert.equal(peers.length, 2);
    for (let i = 0; i < 1100; i++) {
      const results = await Promise.all(
        [p, q].map((x) => x.evaluate(() => window.playOne())),
      );
      if (results.every(Boolean)) {
        console.log('complete', results);
        if (JSON.stringify(results[0]) !== JSON.stringify(results[1]))
          throw Error('diverged');
        break;
      }
      if (i % 50 === 0)
        console.log(
          i,
          await p.innerText('#roomStatus'),
          await q.innerText('#roomStatus'),
        );
      if (i === 1099) throw Error('timeout');
      await p.waitForTimeout(35);
    }
    await q.click('#settings');
    await q.locator('#reactions button').first().click();
    await p.waitForSelector('#mood:not(:empty)');
    console.log(await p.innerText('#mood'));
    const down = q.waitForEvent('download');
    await q.click('#export');
    const f = await down;
    const replay = JSON.parse(readFileSync(await f.path(), 'utf8'));
    assert.equal(replay.history[0].type, 'start');
    assert(replay.history.length > 2);
    replay.history.slice(1).forEach((m, i) => assert.equal(m.seq, i));
  } finally {
    await a.close();
    await b.close();
  }
})();
