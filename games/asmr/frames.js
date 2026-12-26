import atlas from './world.png'
const sheets = import.meta.glob('./vista*.png', {
  eager: true,
  query: '?url',
  import: 'default',
})
export function frame(id) {
  if (id >= 105 && id <= 112)
    return [
      sheets[id < 109 ? './vistaLake0.png' : './vistaLake1.png'],
      (id - 105) % 4,
      2,
    ]
  const set = [17, 42, 65, 89, 113, 138].findIndex((end) => id < end)
  const offset = id - [0, 17, 42, 65, 89, 113][set]
  const index =
    set === 1
      ? [
          5, 18, 4, 6, 15, 3, 16, 23, 7, 11, 2, 0, 1, 8, 9, 10, 12, 13, 14, 17,
          19, 20, 21, 22, 24,
        ][offset]
      : offset
  if (id === 0 || set < 0) return [atlas, id === 0 ? 2 : id - 138 + 3, 3]
  return [sheets['./vista' + set + '.png'], index, 5]
}
