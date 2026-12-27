// Drawn tip midpoint in world units. Capture immediately after draw submission.
let request,
  timed = false,
  framesLog = [],
  stageLog = [],
  slowTasks = [];
const actualTip = () =>
  ['x', 'y'].map((k) => (sticks[0].position[k] + sticks[1].position[k]) / 2);
function responded() {
  if (!request) return;
  const [x, y] = actualTip(),
    [a, b] = request.from;
  if ((x - a) * (request.to[0] - a) + (y - b) * (request.to[1] - b) > 0.0001) {
    request.ms = +(performance.now() - request.start).toFixed(2);
    request = null;
  }
}
window.moves200 = async () => {
  const next = () => new Promise(requestAnimationFrame);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rows = [];
  const send = (op, x, y) => {
    const [clientX, clientY] = coords(x, y);
    canvas.dispatchEvent(
      new PointerEvent('pointer' + op, {
        pointerId: 90,
        pointerType: 'mouse',
        clientX,
        clientY,
        buttons: op === 'up' ? 0 : 1,
      }),
    );
  };
  canvas.setPointerCapture = () => {};
  beginRun(719);
  el('play').click();
  await wait(1000);
  for (let j = 0; j < 10; j++) {
    const p = particles
      .filter(
        (p) => p.k === j % 2 && !p.credited && p.body.translation().y > 0.55,
      )
      .sort(
        (a, b) =>
          Math.hypot(a.center.x, a.center.y - 2) -
          Math.hypot(b.center.x, b.center.y - 2),
      )[0];
    const v = p.body.translation(),
      side = j % 2 ? 1 : -1;
    send('down', v.x, v.y);
    let t = performance.now();
    while (!grip && performance.now() - t < 1000) await next();
    if (!grip) throw Error('miss ' + j);
    for (let i = 0; i < 20; i++) {
      const x = side * (i % 2 ? 1.7 : 1.25),
        y = 0.8 - i * 0.15;
      if (request) request.timeout = true;
      request = {
        j,
        i,
        from: actualTip(),
        to: [x, y],
        start: performance.now(),
        age: grip?.age,
      };
      rows.push(request);
      send('move', x, y);
      const due = performance.now() + 58;
      while (
        (request || performance.now() < due) &&
        performance.now() - rows.at(-1).start < 600
      )
        await next();
    }
    send('up', side * 1.7, -2.05);
    while (drag || releaseSteps) await next();
    await wait(120);
  }
  return rows;
};
window.swaps = async () => {
  const origin = performance.now();
  const obs = new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      slowTasks.push([e.startTime, e.duration]);
  });
  obs.observe({ type: 'longtask', buffered: true });
  timed = true;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 100; i++) {
    await wait(2100);
    await new Promise((resolve) =>
      requestAnimationFrame(() => {
        const t = performance.now();
        el('next').click();
        stageLog.push(['change', t, performance.now() - t]);
        resolve();
      }),
    );
  }
  await wait(2100);
  obs.disconnect();
  timed = false;
  return {
    origin: performance.timeOrigin,
    start: origin,
    framesLog,
    stageLog,
    slowTasks,
    round,
    visible: !document.hidden,
    sound: audio.state === 'running',
  };
};
