import { it, expect } from 'vitest'
import { echoKeys, readCode } from './echo'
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
