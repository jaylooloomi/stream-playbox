import { tr } from './lang.js';
const controls = [
  { KeyA: 'left', KeyW: 'spin', KeyD: 'right', KeyS: 'down', Space: 'drop' },
  {
    ArrowLeft: 'left',
    ArrowUp: 'spin',
    ArrowRight: 'right',
    ArrowDown: 'down',
    Enter: 'drop',
  },
];
const labels = { left: '←', spin: '↻', right: '→', down: '↓', drop: '直落' };
export function movePiece(board, action, effect) {
  // A successful shift or turn on the floor restarts the lock timer, at most
  // eight times per piece so nobody can stall.
  const settled = () => {
    if (board.grounded && board.nudges++ < 8) board.grounded = 0;
  };
  if (action === 'left' || action === 'right') {
    const moved = board.move(action === 'left' ? -1 : 1, 0);
    if (moved) settled();
    return moved;
  }
  if (action === 'spin' && board.turn()) {
    settled();
    effect('spin');
  }
  if (action === 'down') return board.move(0, 1);
}

export function controlsFor(act, getMode) {
  const held = new Map();
  const pointers = new Map();
  function reset() {
    held.clear();
    pointers.clear();
  }
  function press(key, i, action) {
    act(i, action);
    if (['left', 'right', 'down'].includes(action))
      held.set(key, { i, action, wait: 145 });
  }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !getMode()) return;
    if (e.target.matches?.('input,select,textarea')) return;
    if (
      (e.code === 'Enter' || e.code === 'Space') &&
      e.target.closest?.('button')
    )
      return;
    controls.forEach((map, i) => {
      if (!map[e.code]) return;
      e.preventDefault();
      if (!e.repeat) press(e.code, getMode() === 1 ? 0 : i, map[e.code]);
    });
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', reset);
  return {
    reset,
    boards(wells) {
      wells.forEach((well, i) => {
        well.onpointerdown = (e) => {
          if (getMode() !== 2 || e.button !== 0 || pointers.has(i)) return;
          well.setPointerCapture(e.pointerId);
          pointers.set(i, {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            step: Math.max(14, well.clientWidth / 9),
            axis: null,
          });
        };
        well.onpointermove = (e) => {
          const p = pointers.get(i);
          if (p?.id !== e.pointerId || getMode() !== 2) return;
          const dx = e.clientX - p.x,
            dy = e.clientY - p.y;
          if (!p.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 9)
            p.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
          if (p.axis !== 'x') return;
          const steps = Math.trunc(dx / p.step);
          for (let k = 0; k < Math.abs(steps); k++)
            act(i, steps > 0 ? 'right' : 'left');
          p.x += steps * p.step;
        };
        well.onpointerup = (e) => {
          const p = pointers.get(i);
          if (p?.id !== e.pointerId) return;
          pointers.delete(i);
          if (getMode() !== 2) return;
          const dx = Math.abs(e.clientX - p.x),
            dy = e.clientY - p.y;
          if (!p.axis && Math.max(dx, Math.abs(dy)) < 9) act(i, 'spin');
          else if (
            p.axis !== 'x' &&
            dy > dx &&
            dy >= Math.max(36, p.step * 1.6)
          )
            act(i, 'drop');
        };
        well.onlostpointercapture = well.onpointercancel = (e) => {
          if (pointers.get(i)?.id === e.pointerId) pointers.delete(i);
        };
      });
    },
    tick(dt) {
      for (const item of held.values()) {
        item.wait -= dt;
        while (item.wait <= 0) {
          act(item.i, item.action);
          item.wait += item.action === 'down' ? 42 : 75;
        }
      }
    },
    touch(nav, { dropOnClick = false } = {}) {
      for (const [action, label] of Object.entries(labels)) {
        const button = document.createElement('button');
        button.textContent = tr(label);
        button.dataset.action = action;
        button.setAttribute(
          'aria-label',
          tr(
            {
              left: '左移',
              right: '右移',
              spin: '順時針旋轉',
              down: '下移',
              drop: '直落',
            }[action],
          ),
        );
        button.style.touchAction = 'none';
        // Puzzle results replace the pad. Wait for release so the synthetic
        // touch click cannot land on the newly revealed retry/next buttons.
        if (dropOnClick && action === 'drop') {
          button.onclick = () => act(0, action);
          nav.append(button);
          continue;
        }
        button.onpointerdown = (e) => {
          button.setPointerCapture(e.pointerId);
          press(e.pointerId, 0, action);
        };
        button.onlostpointercapture =
          button.onpointercancel =
          button.onpointerup =
            (e) => held.delete(e.pointerId);
        button.onclick = (e) => {
          if (e.detail === 0) act(0, action);
        };
        nav.append(button);
      }
    },
  };
}
