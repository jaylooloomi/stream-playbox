import { it, expect } from 'vitest'
import { library } from './library'
import { patternCode, echoKeys, readCode, parseRoom, roomId } from './echo'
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
