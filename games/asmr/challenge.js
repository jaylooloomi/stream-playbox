import { library } from './library'
import { sampleKey } from './audio'

export function dayKey(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(
    now,
  )
}

// Use a calendar seed so every participant gets the same ordering without an account.
export function deal(seed) {
  let state = seed >>> 0
  function shuffle(items) {
    const result = items.slice()
    for (let i = result.length - 1; i > 0; i--) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      const j = Math.floor((state / 4294967296) * (i + 1))
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }
  const pool = library.filter((s) => s.model !== 'v' && s.category !== '視覺')
  const used = new Set(),
    topics = new Set()
  const draw = (predicate) => {
    const item = shuffle(pool).find(
      (s) => !used.has(sampleKey(s)) && predicate(s),
    )
    if (item) used.add(sampleKey(item))
    return item
  }
  return Array.from({ length: 5 }, (_, i) => {
    const answer = draw((s) => !topics.has(s.category))
    topics.add(answer.category)
    const choices = [answer]
    // Two warm-ups, then a related sound as a distractor.
    if (i >= 2) {
      const similar = draw((s) => s.category === answer.category)
      if (similar) choices.push(similar)
    }
    while (choices.length < 3)
      choices.push(draw((s) => choices.every((c) => c.category !== s.category)))
    return { answer, options: shuffle(choices) }
  })
}
