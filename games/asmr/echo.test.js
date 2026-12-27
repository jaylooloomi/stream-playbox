import { it, expect } from 'vitest'
import { library } from './library'
import {
  readEchoDraft,
  rhythmTip,
  gapMs,
  patternCode,
  echoKeys,
  readCode,
  parseRoom,
  roomId,
} from './echo'
it('offers every possible seven-key pattern without immediate repeats exactly once', () => {
  const keys = Array.from({ length: 20480 }, (_, i) => echoKeys(i + 1).join(''))
  expect(new Set(keys).size).toBe(20480)
  expect(keys.every((k) => /^[1-5]{7}$/.test(k) && !/(.)\1/.test(k))).toBe(true)
})
it('accepts canonical room numbers only', () => {
  for (const value of [
    null,
    '',
    '0',
    '01',
    '20481',
    '1.2',
    'Infinity',
    '-1',
    '1e3',
  ])
    expect(readCode(value)).toBe(0)
  expect(readCode('20480')).toBe(20480)
})

it('routes spoken room numbers to the exact percussion sound and pattern', () => {
  const tracks = library.filter((s) => s.category === '敲擊')
  expect(tracks).toHaveLength(8)
  for (const sound of tracks) {
    for (const code of [1, 99, 20480]) {
      const id = roomId(sound.id + 1, code)
      for (const q of [id, id.replace('-', ''), '#' + id, id.replace('-', ' ')])
        expect(parseRoom(q, library)).toEqual({ sound, code })
    }
  }
  expect(parseRoom('６６－００００１', library).code).toBe(1)
  for (const q of [
    '066',
    '66-00000',
    '66-20481',
    '13-00001',
    '66-1',
    'xx6600001',
  ])
    expect(parseRoom(q, library)).toBeNull()
})

it('shares every hand-created pattern through the existing room codes', () => {
  for (let code = 1; code <= 20480; code++) {
    if (patternCode(echoKeys(code)) !== code) throw Error(String(code))
  }
  for (const keys of [
    [],
    [1, 2, 3, 4, 5, 1, 1],
    [1, 2, 3, 4, 5, 1, 6],
    [1, 2, 3, 4, 5, 1, 2.5],
  ])
    expect(patternCode(keys)).toBe(0)
})
it('round trips six optional pauses without changing old room numbers', () => {
  for (let mask = 0; mask < 64; mask++) {
    const room = roomId(66, 422, mask)
    for (const value of [room, room.replaceAll('-', '')]) {
      const parsed = parseRoom(value, library)
      expect(parsed.rests || 0).toBe(mask)
      expect(parsed.code).toBe(422)
    }
    for (let i = 0; i < 6; i++)
      expect(gapMs(mask, i)).toBe((mask >> i) % 2 ? 1400 : 700)
  }
  for (const bad of ['66-00422-00', '66-00422-64', '66-00422-1'])
    expect(parseRoom(bad, library)).toBeNull()
})

it('coaches only the largest relative gap error and ignores initial reaction time', () => {
  expect(rhythmTip([20000, 21400, 22100], 1)).toBe('節奏吻合')
  expect(rhythmTip([0, 1050, 1925], 1)).toBe('節奏吻合')
  expect(rhythmTip([0, 650, 1350], 1)).toBe('第2下稍等一下')
  expect(rhythmTip([0, 1000, 2100], 1)).toBe('第3下早一點敲')
  expect(rhythmTip([0, 50, 200], 0)).toBe('')
  expect(rhythmTip(null, 1)).toBe('')
})

it('validates incomplete patterns and preserves rests before the next key', () => {
  expect(readEchoDraft('125:5')).toEqual({ keys: [1, 2, 5], gaps: 5 })
  expect(readEchoDraft('1234512:63').gaps).toBe(63)
  for (const value of [
    null,
    undefined,
    '',
    '11:0',
    '123:8',
    '1234512:64',
    '12:01',
    '6:0',
    '12345123:0',
    '0:-1',
  ])
    expect(readEchoDraft(value)).toBeNull()
})
