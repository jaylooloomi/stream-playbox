import { it, expect } from 'vitest'
import { listeningSeed, listeningReport } from './listening'
import { deal } from './challenge'

it('accepts only canonical unsigned 32-bit listening codes', () => {
  for (const value of [null, '', '-1', '01', '1e4', '4294967296', ' 1'])
    expect(listeningSeed(value)).toBeNull()
  expect(listeningSeed('0')).toBe(0)
  expect(listeningSeed('4294967295')).toBe(4294967295)
})
it('exports five fixed-width rows with uncertainty and no account or time data', () => {
  const rows = deal(42).map(({ answer }, i) => ({
    seed: 42,
    answer,
    choice: i ? answer : undefined,
    elapsed: 12345,
    replays: 0,
    level: 48,
  }))
  const lines = listeningReport(rows).split('\r\n')
  expect(lines).toHaveLength(6)
  for (const line of lines) expect(line.split(',')).toHaveLength(13)
  expect(lines[1]).toContain(',不確定,0,')
  expect(lines[2]).toContain(',1,0,0,0,12.3,0,48')
})
