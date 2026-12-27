import { library } from './library'
import { it, expect, vi } from 'vitest'
import { frame, createGallery } from './frames'
function gallery() {
  const pending = {},
    display = vi.fn()
  const load = vi.fn(
    (key) =>
      new Promise((resolve, reject) => {
        pending[key] = { resolve, reject }
      }),
  )
  const show = createGallery(load, display, 2)
  return { show, pending, display, load }
}
it('never replaces a newer scene with a late arrival', async () => {
  const { show, pending, display } = gallery()
  const first = show('pond'),
    second = show('cat')
  pending.cat.resolve({ name: 'cat' })
  await second
  pending.pond.resolve({ name: 'pond' })
  await first
  expect(display).toHaveBeenCalledTimes(1)
  expect(display.mock.calls[0][0].name).toBe('cat')
})
it('reuses recent scenes, retires old textures and retries failed loads', async () => {
  const { show, pending, display, load } = gallery()
  const a = { dispose: vi.fn() },
    b = { dispose: vi.fn() },
    c = { dispose: vi.fn() }
  for (const [key, texture] of Object.entries({ a, b })) {
    const promise = show(key)
    pending[key].resolve(texture)
    await promise
  }
  await show('a')
  expect(load).toHaveBeenCalledTimes(2)
  const failed = show('c')
  pending.c.reject(new Error('network'))
  await failed
  expect(display).toHaveBeenLastCalledWith(a)
  const retry = show('c')
  pending.c.resolve(c)
  await retry
  expect(display).toHaveBeenLastCalledWith(c)
  expect(b.dispose).toHaveBeenCalledTimes(1)
  expect(a.dispose).not.toHaveBeenCalled()
  expect(c.dispose).not.toHaveBeenCalled()
})
it('selects the portrait kitten only for narrow opening scenes', () => {
  expect(frame(0, 0.56)).not.toBe(frame(0, 1.78))
  expect(frame(0, 0.56)).toBeTruthy()
  expect(frame(140, 0.56)).toContain('fox-tall.webp')
  expect(frame(140, 1.78)).toContain('141-hd.webp')
  expect(frame(1, 0.56)).toBe(frame(1, 1.78))
})
it('retries a failed image twice and cancels stale retries on a new selection', async () => {
  vi.useFakeTimers()
  try {
    const load = vi.fn(async () => {
      throw Error('offline')
    })
    const show = createGallery(load, vi.fn())
    await show('first')
    await show('second')
    await vi.runAllTimersAsync()
    expect(load.mock.calls.map((call) => call[0])).toEqual([
      'first',
      'second',
      'second',
      'second',
    ])
  } finally {
    vi.useRealTimers()
  }
})

it('uses the standalone illustrations for the four interactive shortcuts', () => {
  for (const id of [13, 66, 84, 99]) {
    expect(frame(id - 1)).toContain('/' + id + '-hd.webp')
  }
})

it('preloads the next illustration without displaying or reloading it', async () => {
  const { show, pending, display, load } = gallery()
  const preload = show.prepare('ocean')
  pending.ocean.resolve({ name: 'ocean' })
  await preload
  expect(display).not.toHaveBeenCalled()
  await show('ocean')
  expect(load).toHaveBeenCalledTimes(1)
  expect(display).toHaveBeenCalledTimes(1)
})
it('retries if a preload fails while it is becoming the active scene', async () => {
  vi.useFakeTimers()
  try {
    const { show, pending, load } = gallery()
    const jobs = [show.prepare('ocean'), show('ocean')]
    pending.ocean.reject(Error('offline'))
    await Promise.all(jobs)
    await vi.advanceTimersByTimeAsync(500)
    expect(load).toHaveBeenCalledTimes(2)
    pending.ocean.resolve({ name: 'ocean' })
  } finally {
    vi.useRealTimers()
  }
})

it('selects a standalone painting for every sound', () => {
  for (let n = 1; n <= library.length; n++) {
    const suffix = n === 1 || n === 19 ? '' : '-hd'
    expect(frame(n - 1)).toContain('/' + n + suffix + '.webp')
  }
})

it('falls back to the matching smaller image after repeated HD failures', async () => {
  vi.useFakeTimers()
  try {
    const hd = frame(28)
    const display = vi.fn()
    const load = vi.fn(async (url) => {
      if (url === hd) throw Error('HD unavailable')
      return { url }
    })
    await createGallery(load, display)(hd)
    await vi.runAllTimersAsync()
    expect(load).toHaveBeenCalledTimes(4)
    expect(display).toHaveBeenCalledTimes(1)
    expect(display.mock.calls[0][0].url).toContain('/29.webp')
  } finally {
    vi.useRealTimers()
  }
})

it('coalesces rapid misses and cancels queued work for a cached selection', async () => {
  vi.useFakeTimers()
  try {
    const load = vi.fn(async (key) => ({ key, dispose: vi.fn() }))
    const display = vi.fn()
    const select = createGallery(load, display, 3, 120)
    await select('first')
    select('skip')
    select('last')
    await vi.advanceTimersByTimeAsync(119)
    expect(load).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(display.mock.calls.at(-1)[0].key).toBe('last')
    await select('first')
    select('cancel')
    await select('last')
    await vi.runAllTimersAsync()
    expect(load.mock.calls.flat()).toEqual(['first', 'last'])
    expect(display.mock.calls.map(([item]) => item.key)).toEqual([
      'first',
      'last',
      'first',
      'last',
    ])
  } finally {
    vi.useRealTimers()
  }
})
