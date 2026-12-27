import { describe, it, expect } from 'vitest'
import { mix, move, advance, correct, resume, start, deal } from './engine'
import { catalog, categories, validate } from './catalog'
import { remaining } from './clock'
import { record, complete, defaults } from './profile'
describe('catálogo', () => {
  it('incluye diez categorías, pistas distintas y al menos dos mil palabras', () => {
    expect(categories.length).toBeGreaterThanOrEqual(10)
    expect(catalog.length).toBeGreaterThanOrEqual(2000)
    expect(new Set(catalog.map((e) => e.clue)).size).toBe(catalog.length)
  })
  it('rechaza entradas inválidas', () => {
    const e = catalog[0]
    for (const change of [
      { word: 'AA1' },
      { word: 'AAA' },
      { word: 'sin tilde' },
      { clue: ' ' },
      { clue: e.word },
      { category: '' },
      { difficulty: 4 },
      { id: '' },
    ])
      expect(() => validate([{ ...e, ...change }])).toThrow()
    expect(() => validate([e, e])).toThrow()
  })
  it('baraja sin perder letras ni mostrar la solución', () => {
    for (const { word } of catalog) {
      const a = mix(word)
      expect(a.join('')).not.toBe(word)
      expect(a.sort()).toEqual([...word].sort())
    }
  })
})
describe('partida', () => {
  it('cada identificador aparece una sola vez, pasar no puntúa', () => {
    const r = start([], 120)
    expect(new Set(r.ids).size).toBe(catalog.length)
    const next = advance(r, false)
    expect(next.ids).not.toContain(r.ids[0])
    expect(next.passes).toBe(1)
    expect(next.score).toBe(0)
    expect(start([], 0).ids).toContain(r.ids[0])
  })
  it('admite fichas repetidas, intercambios, devolución y acierto', () => {
    let r = deal({ ...start([], 120), ids: ['brújula'] })
    for (const c of 'BRÚJULA')
      r = move(
        r,
        r.tiles.findIndex((v, i) => c === v && !r.slots.includes(i)),
      )
    expect(correct(r)).toBe(true)
    r = move(r, r.slots[0], 1)
    expect(correct(r)).toBe(false)
    r = move(r, r.slots[0], 1)
    r = move(r, r.slots[2])
    expect(r.slots[2]).toBe(-1)
    r = move(r, r.tiles.indexOf('Ú'))
    expect(correct(r)).toBe(true)
    const scored = advance(r, true)
    expect(scored.score).toBe(1)
    const p = record(defaults, scored)
    expect(record(p, { ...scored, score: 0 }).records[120]).toBe(1)
    expect(p.games).toBe(1)
  })
  it('comparte progreso incluso al reanudar', () => {
    const r = start([], 0),
      id = r.ids[0]
    const p = complete(complete(defaults, id), id)
    expect(p.done).toEqual([id])
    expect(resume(r, p.done).ids[0]).toBe(r.ids[1])
    for (const n of [0, 120]) expect(start(p.done, n).ids).not.toContain(id)
    expect(
      start(
        catalog.map((e) => e.id),
        0,
      ).ids,
    ).toEqual([])
  })
  it('calcula el tiempo desde la fecha límite sin acumular retrasos', () => {
    expect(remaining(120000, 0)).toBe(120)
    expect(remaining(120000, 119999)).toBe(1)
    expect(remaining(120000, 120000)).toBe(0)
    expect(remaining(120000, 180000)).toBe(0)
  })
})
