const modes = new Map([
  ['翻書', { step: 0.18, once: true, hint: '左右滑動翻一頁 · 抬手再翻' }],
  ['撕膠帶', { step: 0.055, hint: '左右拉開膠帶 · 停下再繼續' }],
  [
    '撕紙',
    { step: 0.09, vertical: true, hint: '上下滑動撕紙 · 拉得越長，撕得越多' },
  ],
])
export const paperMode = (sound) => modes.get(sound.name)

export function pull(mode, previous, x, y, span) {
  const position = mode.vertical ? y : x
  if (!previous) return { position, done: false, amount: 0 }
  const distance = Math.abs(position - previous.position) / span
  if (previous.done || distance < mode.step) return previous
  return {
    position,
    done: !!mode.once,
    amount: mode.once ? 5 : Math.min(8, 2 + distance / mode.step),
  }
}
