import { it, expect } from 'vitest'
import { days, dailyRound, localDay, dailyResult } from './daily'
import { byId } from './catalog'
import { advance } from './engine'
it('contiene siete pistas únicas por día durante un año completo', () => {
  const date = new Date(2026, 11, 27, 12)
  for (let i = 0; i < 366; i++) {
    const rows = days[localDay(date)]
    expect(rows).toHaveLength(7)
    expect(new Set(rows.map((e) => e.id)).size).toBe(7)
    expect(new Set(rows.map((e) => e.clue)).size).toBe(7)
    for (const row of rows) expect(byId.get(row.id)?.clue).toBe(row.clue)
    date.setDate(date.getDate() + 1)
  }
})
it('rota las pasadas y elimina solo los aciertos', () => {
  let r = dailyRound('2026-12-27', 0)
  const first = r.ids[0]
  r = advance(r, false)
  for (let i = 0; i < 6; i++) r = advance(r, true)
  expect(r.ids).toEqual([first])
  r = advance(r, false)
  expect(r.ids).toEqual([first])
  expect(dailyResult(r, 121000)).toEqual({ elapsed: 120, passes: 2, score: 6 })
  expect(dailyResult(advance(r, true), 42000)).toEqual({
    elapsed: 42,
    passes: 2,
    score: 7,
  })
})
