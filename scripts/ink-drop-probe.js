// Appended by ink-drop-feel.mjs in a temporary QA build only.
import { shapeFor as fixtureShape, rotate as fixtureTurn } from './board.js';
{
  let inputAt = 0,
    watch = null,
    current = null,
    log = [];
  const key = (e) => {
    if (e.repeat || !watch) return;
    inputAt = e.timeStamp;
  };
  document.addEventListener('keydown', key, true);
  document.addEventListener('pointerdown', key, true);
  const submit = renderer.render.bind(renderer);
  renderer.render = (...args) => {
    submit(...args);
    if (!inputAt || !watch) return;
    const b = boards[0];
    const changed =
      watch === 'drop'
        ? b.index !== current.index ||
          (drawn[0]?.drop && b.dropY() !== current.y)
        : watch === 'down'
          ? b.y !== current.y
          : watch === 'spin'
            ? b.shape !== current.shape
            : b.x !== current.x;
    if (!changed) return;
    const stamp = inputAt;
    const record = {
      action: watch,
      start: stamp,
      draw: performance.now() - stamp,
      x: b.x,
      index: b.index,
    };
    log.push(record);
    requestAnimationFrame(() => (record.next = performance.now() - stamp));
    if (watch === 'hold') {
      current.x = b.x;
      watch = 'repeat';
    } else watch = null;
  };
  window.feel = {
    get log() {
      return log;
    },
    state() {
      const b = boards[0];
      return [b.index, b.x, b.y, b.grounded, b.score, b.dead, left];
    },
    async arm(action) {
      watch = null;
      inputAt = 0;
      log = [];
      start(37);
      const b = boards[0];
      b.shape = fixtureShape(2);
      b.pieceId = 2;
      b.x = 3;
      dirty = true;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      current = { x: b.x, y: b.y, shape: b.shape, index: b.index };
      watch = action;
    },
    edge(which, right) {
      const b = boards[0];
      if (which === 'wall') {
        b.shape = fixtureTurn(fixtureShape(6));
        b.x = right ? 8 : 0;
        b.y = 5;
      } else {
        b.y = b.dropY();
        b.grounded = 340;
      }
      dirty = true;
      current = { x: b.x, y: b.y, shape: b.shape, index: b.index };
    },
    edgeOK(which, right) {
      const b = boards[0];
      if (which === 'wall')
        return b.shape[0].length === 4 && b.x === (right ? 5 : 0);
      return b.index === 2
        ? !!b.grid[15][right ? 5 : 3]
        : b.x === (right ? 4 : 2);
    },
    rapid() {
      const b = boards[0],
        m = b.move.bind(b),
        steps = [];
      b.move = (dx, dy, s) => {
        const ok = m(dx, dy, s);
        if (dx && ok) steps.push(dx);
        return ok;
      };
      window.steps = steps;
    },
    // Freeze only the game clock between screenshots. Use the actual lock,
    // scoring, collision, display and feedback path for all six pictures.
    setupShot(kind) {
      select(1);
      start(37);
      const b = boards[0];
      b.shape = fixtureTurn(fixtureShape(6));
      b.pieceId = 6;
      b.x = 4;
      for (let row = 13; row <= 15; row++)
        for (let col = 0; col < 9; col++)
          if (col !== 4) b.grid[row][col] = ((col + row) % 7) + 1;
      const lines = {
        light: 0,
        hard: 0,
        single: 1,
        triple: 3,
        cancel: 2,
        rise: 0,
      }[kind];
      for (let i = 0; i < 3 - lines; i++) b.grid[13 + i][1] = 0;
      b.pending = kind === 'rise' ? 2 : kind === 'cancel' ? 1 : 0;
      if (kind === 'light') {
        b.y = b.dropY();
        b.grounded = 340;
      }
      solo.begin();
      waiting = false;
      accumulator = 0;
      dirty = true;
    },
    hit(kind) {
      if (kind !== 'light') act(0, 'drop');
      accumulator = 0;
    },
    get impact() {
      return impacts.at(-1)?.event;
    },
  };
}
function describePair(pair, clock) {
  return {
    boards: structuredClone(
      pair.map((b) => ({ ...b, random: b.random.fork()() })),
    ),
    left: clock,
  };
}
Object.assign(window.feel, {
  begin(seed) {
    select(1);
    start(seed);
  },
  inspect() {
    return describePair(boards, left);
  },
  point() {
    const point = review.result();
    return describePair(point.boards, point.left);
  },
});
