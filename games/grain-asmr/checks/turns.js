window.turns = async () => {
  seed = 719;
  changeMode('play');
  const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const next = () => new Promise(requestAnimationFrame);
  const send = (name, x, y) =>
    canvas.dispatchEvent(
      new PointerEvent('pointer' + name, {
        pointerId: 73,
        buttons: name === 'up' ? 0 : 1,
        clientX: (0.5 + x / (2 * camera.right)) * innerWidth,
        clientY: (0.5 - y / (2 * camera.top)) * innerHeight,
      }),
    );
  canvas.setPointerCapture = () => {};
  await later(800);
  const rows = [];
  const started = performance.now();
  const frames = [];
  function countFrame() {
    frames.push(performance.now());
    if (mode === 'play') requestAnimationFrame(countFrame);
  }
  requestAnimationFrame(countFrame);
  for (let i = 0; i < 10; i++) {
    const p = particles.find(
      (p) =>
        p.k === i % 2 &&
        !p.credited &&
        p.body.translation().y > 0.6 &&
        p.body.translation().y < 2.8 &&
        Math.abs(p.body.translation().x) < 1.4,
    );
    const start = p.body.translation();
    send('down', start.x, start.y);
    const before = performance.now();
    while ((!grip || grip.age < 0.2) && performance.now() - before < 1600)
      await next();
    if (grip?.items[0] !== p) throw Error('Missed start');
    // A quick correction after moving toward the wrong bowl. Sample a
    // single browser task (e.g. coalesced events following a busy frame).
    const side = p.k === 1 ? 1 : -1;
    const distance = 1 + (i % 5);
    const count = i < 5 ? 2 : 5;
    for (let j = 0; j < count; j++)
      send(
        'move',
        (j % 2 ? -0.6 : -1) * side * distance * 0.62,
        j % 2 ? 0.25 : -1.3,
      );
    const time = performance.now(),
      x = cursor.x;
    send('move', side * 2, -2);
    send('up', side * 2, -2);
    const queued = drag.path.length;
    let first, correct;
    while (drag && performance.now() - time < 3000) {
      await next();
      const elapsedMs = performance.now() - time;
      if (first == null && Math.abs(cursor.x - x) > 0.005)
        first = elapsedMs;
      if (correct == null && (cursor.x - x) * side > 0.005)
        correct = elapsedMs;
    }
    if (drag) throw Error('Gesture not drained');
    rows.push({
      queued,
      firstMs: Math.round(first),
      correctSideMs: Math.round(correct),
      releaseMs: Math.round(performance.now() - time),
      endError: +Math.hypot(cursor.x - side * 2, cursor.y + 2).toFixed(4),
    });
    await later(270);
  }
  const elapsed = performance.now() - started;
  if (!scoreboard.textContent) throw Error('Missing score');
  return {
    summary: {
      elapsed,
      frames: frames.length,
      fps: (frames.length * 1000) / elapsed,
      remaining,
    },
    rows,
  };
};
