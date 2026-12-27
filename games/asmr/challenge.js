import { library } from './library'
import { sampleKey } from './audio'

export function dayKey(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(
    now,
  )
}

export function sharedDeck(hash) {
  const match = /^#five=(0|[1-9][0-9]{0,9})$/.exec(hash)
  if (!match || Number(match[1]) > 0xffffffff) return null
  return Number(match[1])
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
    const advanced = i >= 2
    // In later rounds all three choices must be credible within the same topic.
    const available = new Map()
    if (advanced) {
      for (const s of pool) {
        const key = sampleKey(s)
        if (used.has(key)) continue
        if (!available.has(s.category)) available.set(s.category, new Set())
        available.get(s.category).add(key)
      }
    }
    const answer = draw(
      (s) =>
        !topics.has(s.category) &&
        (!advanced || available.get(s.category)?.size >= 3),
    )
    topics.add(answer.category)
    const choices = [answer]
    while (choices.length < 3)
      choices.push(
        draw((s) =>
          advanced
            ? s.category === answer.category
            : choices.every((c) => c.category !== s.category),
        ),
      )
    return { answer, options: shuffle(choices) }
  })
}
