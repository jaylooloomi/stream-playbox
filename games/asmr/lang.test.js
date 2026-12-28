import { expect, it } from 'vitest'
import { parseTable } from '../../src/i18n/tr.ts'
import { library } from './library'
import { table } from './lang'

it('names every sound and category, distinctly in each language', () => {
  const rows = parseTable(table)
  const names = [...new Set(library.map((s) => s.name))]
  const topics = [...new Set(library.map((s) => s.category))]
  for (const list of [names, topics]) {
    expect(list.filter((name) => !rows.has(name))).toEqual([])
    for (const column of [1, 2, 3])
      expect(new Set(list.map((name) => rows.get(name)[column])).size).toBe(
        list.length,
      )
  }
})
