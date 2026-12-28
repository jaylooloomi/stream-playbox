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
  expect(player.playbackRate).toBeCloseTo(1.2)
  voice.move(0, 0)
  expect(player.playbackRate).toBeCloseTo(0.8)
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
it('preserves native fallback balance and recovers gain after muting a layer', () => {
  vi.stubGlobal('Audio', Player)
  const tracks = []
  try {
    mediaVolume(0.8)
    for (const level of [1, 0.75, 0.25])
      tracks.push(mediaTrack('test', level, () => {}))
    const volumes = () => players.map((p) => Number(p.volume.toFixed(3)))
    expect(volumes()).toEqual([0.4, 0.3, 0.1])
    tracks[0].setLevel(0)
    expect(volumes()).toEqual([0, 0.6, 0.2])
    expect(players[0].muted).toBe(true)
    mediaVolume(0)
    expect(volumes()).toEqual([0, 0, 0])
  } finally {
    tracks.forEach((t) => t.stop())
  }
})

it('leaves native backing time intact and fades back after simultaneous pad taps', () => {
  vi.useFakeTimers()
  vi.stubGlobal('Audio', Player)
  const voice = mediaTrack('glass.mp3', 1, vi.fn(), 1, 'glass')
  try {
    const [bed, ...clips] = players
    expect(clips).toHaveLength(3)
    voice.knock(2)
    voice.knock(5)
    const hits = clips.filter((c) => c.currentTime === 0)
    expect(hits).toHaveLength(2)
    expect(bed.currentTime).toBe(1)
    expect(
      bed.volume + hits.reduce((sum, c) => sum + c.volume, 0),
    ).toBeLessThanOrEqual(1)
    mediaVolume(0)
    expect(players.every((p) => p.muted)).toBe(true)
    mediaVolume(1)
    for (const h of hits) h.onended()
    vi.advanceTimersByTime(1300)
    expect(bed.volume).toBeGreaterThan(0.065)
    expect(bed.volume).toBeLessThan(1)
    vi.advanceTimersByTime(600)
    expect(bed.volume).toBe(1)
    voice.knock(1)
  } finally {
    voice.stop()
  }
  expect(players.every((p) => p.pause.mock.calls.length === 1)).toBe(true)
  expect(vi.getTimerCount()).toBe(0)
})
it.each(['sand', 'fx44', 'fx46', 'fx47'])(
  'plays bounded native cuts on %s without restarting the bed',
  (key) => {
    vi.useFakeTimers()
    vi.stubGlobal('Audio', Player)
    const voice = mediaTrack(key + '.mp3', 1, vi.fn(), 1, key)
    try {
      const [bed, ...clips] = players
      expect(clips).toHaveLength(6)
      const played = () => clips.filter((c) => c.currentTime === 0)
      voice.strike(0, 0.5, 1, undefined, 'cut')
      voice.strike(0, 0.5, 4, undefined, 'scrape')
      expect(played()).toHaveLength(1)
      const first = played()[0]
      vi.advanceTimersByTime(65)
      voice.strike(0, 0.5, 80, undefined, 'scrape')
      expect(played()).toHaveLength(2)
      const second = played().find((c) => c !== first)
      expect(second.volume).toBeGreaterThan(first.volume)
      expect(second.volume + first.volume + bed.volume).toBeLessThanOrEqual(1)
      expect(bed.currentTime).toBe(1)
      mediaVolume(0)
      expect(players.every((p) => p.muted)).toBe(true)
      mediaVolume(1)
      first.onended()
      second.onended()
      vi.advanceTimersByTime(1000)
      expect(bed.volume).toBe(1)
    } finally {
      voice.stop()
    }
    expect(players.every((p) => p.pause.mock.calls.length === 1)).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  },
)
it('keeps separate native gesture banks, respects mute and releases each clip', () => {
  vi.useFakeTimers()
  vi.stubGlobal('Audio', Player)
  for (const [key, count] of [
    ['slime', 12],
    ['keys', 4],
    ['click', 7],
    ['paw-pad', 9],
    ['ice', 4],
  ]) {
    players.length = 0
    const voice = mediaTrack(key + '.mp3', 1, vi.fn(), 1, key)
    try {
      const [bed, ...clips] = players
      expect(clips).toHaveLength(count)
      if (key === 'slime') {
        for (const phase of ['press', 'stretch', 'release']) {
          vi.advanceTimersByTime(120)
          voice.strike(0, 0.5, 2, undefined, phase)
        }
        for (let i = 0; i < 12; i += 4)
          expect(
            clips.slice(i, i + 4).filter((c) => c.currentTime === 0),
          ).toHaveLength(1)
      } else if (key === 'click') {
        voice.knock(3)
        expect(clips.slice(4).some((c) => c.currentTime === 0)).toBe(true)
        voice.knock(2)
        expect(clips.slice(0, 4).some((c) => c.currentTime === 0)).toBe(true)
      } else if (key === 'keys') voice.knock(1)
      else voice.strike(0, 0.5)
      expect(clips.some((c) => c.currentTime === 0)).toBe(true)
      expect(bed.currentTime).toBe(1)
      mediaVolume(0)
      expect(players.every((p) => p.muted)).toBe(true)
      mediaVolume(1)
    } finally {
      voice.stop()
    }
    expect(players.every((p) => p.pause.mock.calls.length === 1)).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  }
})

it('rings rising bells that follow the volume and stop with the track', () => {
  vi.useFakeTimers()
  vi.stubGlobal('Audio', Player)
  const voice = mediaTrack('test.mp3', 0.6, vi.fn())
  mediaVolume(0.5)
  for (let i = 0; i < 6; i++) voice.chime(i, 0, i)
  vi.advanceTimersByTime(170)
  const bells = players.slice(1)
  expect(bells).toHaveLength(4)
  expect(bells.map((b) => b.playbackRate)).toEqual(
    [...bells.map((b) => b.playbackRate)].sort((a, b) => a - b),
  )
  expect(bells[0].volume).toBeCloseTo(0.5)
  mediaVolume(0)
  expect(bells[0].volume).toBe(0)
  voice.stop()
  for (const bell of bells) expect(bell.pause).toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
})
