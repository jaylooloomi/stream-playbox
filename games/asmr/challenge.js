import { library } from './library'
import { sampleKey, secondSampleKey, originalSampleKey } from './audio'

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

// Only offer topics with enough independent recordings for five answers.
function topicPools(keyFor) {
  const clues = new Map()
  for (const sound of library) {
    if (sound.model === 'v' || sound.category === '視覺') continue
    if (!clues.has(sound.category)) clues.set(sound.category, new Map())
    const unique = clues.get(sound.category)
    if (!unique.has(keyFor(sound))) unique.set(keyFor(sound), sound)
  }
  return clues
}
// Each shared link uses the sample grouping in effect when it was made.
const versions = [originalSampleKey, secondSampleKey, sampleKey, sampleKey]
export const currentDeckVersion = versions.length
const pools = versions.map(topicPools)
const clues = pools.at(-1)
export function invitationFor(hash) {
  const [base, suffix, ...extra] = hash.split('~')
  const version = suffix === undefined ? 1 : Number(suffix)
  if (extra.length || (suffix !== undefined && !/^[234]$/.test(suffix)))
    return null
  const themed = topicInvite(base)
  const seed = themed ? themed.seed : sharedDeck(base)
  if (seed === null) return null
  return { seed, topic: themed?.topic || '', version }
}
export function invitationHash(seed, topic, version = currentDeckVersion) {
  return topicLink(seed, topic) + (version === 1 ? '' : '~' + version)
}
export const quizTopics = [...clues.keys()].filter(
  (name) => clues.get(name).size >= 5,
)

export function topicLink(seed, topic) {
  const sound = library.find((s) => s.category === topic)
  return 'five=' + seed + (sound ? '/' + (sound.group + 1) : '')
}

export function topicInvite(hash) {
  const parts = hash.split('/')
  if (parts.length !== 2 || !/^[1-9][0-9]?$/.test(parts[1])) return null
  const seed = sharedDeck(parts[0])
  const topic = library.find((s) => s.group + 1 === Number(parts[1]))?.category
  return seed !== null && quizTopics.includes(topic) ? { seed, topic } : null
}

// Prefer fresh comparisons without making a fixed answer slot predictable.
// Shuffling before the search breaks ties reproducibly for every listener.
function variedTopicDeck(pool, shuffle) {
  const seen = new Set()
  const counts = new Map()
  let previous = []
  return pool.slice(0, 5).map((answer) => {
    const others = shuffle(pool.filter((s) => s !== answer))
    let best = Infinity,
      options,
      signature
    for (let i = 0; i < others.length; i++) {
      for (const other of others.slice(i + 1)) {
        const trio = [answer, others[i], other]
        const key = trio
          .map((s) => s.id)
          .sort()
          .join(',')
        if (seen.has(key)) continue
        const overlap = trio.filter((s) => previous.includes(s)).length
        // A five-sound pool forces one overlap. Avoid a second whenever possible.
        const cost =
          (overlap > 1 ? 20 : 0) +
          trio.reduce((sum, s) => sum + (counts.get(s) || 0), 0)
        if (cost >= best) continue
        best = cost
        options = trio
        signature = key
      }
    }
    seen.add(signature)
    previous = options
    for (const sound of options) counts.set(sound, (counts.get(sound) || 0) + 1)
    return { answer, options: shuffle(options) }
  })
}

// Use a calendar seed so every participant gets the same ordering without an account.
export function deal(seed, topic = '', version = currentDeckVersion) {
  const keyFor = versions[version - 1]
  // Spread neighboring seeds before the first draw of a small topic pool.
  let state = version === 1 ? seed >>> 0 : Math.imul(seed, 0x9e3779b1) >>> 0
  function shuffle(items) {
    const result = items.slice()
    for (let i = result.length - 1; i > 0; i--) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      const j = Math.floor((state / 4294967296) * (i + 1))
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }
  if (quizTopics.includes(topic)) {
    const pool = shuffle([...pools[version - 1].get(topic).values()])
    if (version >= 4) return variedTopicDeck(pool, shuffle)
    return pool.slice(0, 5).map((answer) => {
      const others = shuffle(pool.filter((s) => s !== answer)).slice(0, 2)
      return { answer, options: shuffle([answer, ...others]) }
    })
  }
  const pool = library.filter((s) => s.model !== 'v' && s.category !== '視覺')
  const used = new Set(),
    topics = new Set()
  const draw = (predicate) => {
    const item = shuffle(pool).find((s) => !used.has(keyFor(s)) && predicate(s))
    if (item) used.add(keyFor(item))
    return item
  }
  return Array.from({ length: 5 }, (_, i) => {
    const advanced = i >= 2
    // In later rounds all three choices must be credible within the same topic.
    const available = new Map()
    if (advanced) {
      for (const s of pool) {
        const key = keyFor(s)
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
