import { it, expect, vi, afterEach } from 'vitest'
import { mediaTrack, mediaVolume, mediaDeadline } from './media'
const players = []
class Player {
  readyState = 3
  currentTime = 1
  pause = vi.fn()
  load = vi.fn()
  removeAttribute = vi.fn()
  play() {
    return Promise.resolve()
  }
  constructor() {
    players.push(this)
  }
}
afterEach(() => {
  mediaDeadline(0)
  mediaVolume(1)
  vi.useRealTimers()
  vi.unstubAllGlobals()
  players.length = 0
})
it('native playback honours layer levels, master volume, fade and cleanup', () => {
  vi.useFakeTimers()
  vi.stubGlobal('Audio', Player)
  const voice = mediaTrack('test.mp3', 0.6, vi.fn())
  const [player] = players
  expect(player.loop).toBe(true)
  mediaVolume(0.5)
  expect(player.volume).toBeCloseTo(0.3)
  voice.setLevel(0)
  expect(player.muted).toBe(true)
  voice.setLevel(1)
  expect(player.muted).toBe(false)
  voice.move(0.5, 1)
  expect(player.playbackRate).toBeGreaterThan(1)
  voice.drop(0, 0, true)
  expect(player.currentTime).toBe(0)
  mediaDeadline(Date.now() + 10000)
  vi.advanceTimersByTime(6000)
  expect(player.volume).toBeCloseTo(0.25)
  vi.advanceTimersByTime(4200)
  expect(player.muted).toBe(true)
  voice.stop()
  expect(player.pause).toHaveBeenCalled()
  expect(player.removeAttribute).toHaveBeenCalledWith('src')
  expect(vi.getTimerCount()).toBe(0)
})
it('reports rejected audio only when the track is still active', async () => {
  vi.stubGlobal(
    'Audio',
    class extends Player {
      play() {
        return Promise.reject(new Error('blocked'))
      }
    },
  )
  const report = vi.fn()
  const first = mediaTrack('one', 1, report)
  first.stop()
  const second = mediaTrack('two', 1, report)
  await Promise.resolve()
  expect(report).toHaveBeenCalledTimes(1)
  second.stop()
})
