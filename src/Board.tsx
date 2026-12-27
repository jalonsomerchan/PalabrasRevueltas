import { days } from './daily'
import { useEffect, useRef } from 'react'
import { byId } from './catalog'
import { move, type Round } from './engine'
import { Delete, SkipForward } from 'lucide-react'
const plain = (s: string) => s.normalize('NFD').replace(/[\u0301\u0308]/g, '')
export function Board({
  r,
  onMove,
  pass,
  surrender,
  hit,
}: {
  r: Round
  onMove: (r: Round) => void
  pass: () => void
  surrender: () => void
  hit: boolean
}) {
  const drag = useRef<{
    el: HTMLElement
    x: number
    y: number
    moved: boolean
  } | null>(null)
  const accent = useRef(false)
  const wrong = !hit && !r.slots.includes(-1)
  function undo() {
    const i = r.slots.findLast((v) => v >= 0)
    if (i !== undefined) onMove(move(r, i))
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (e.key === 'Backspace') {
        e.preventDefault()
        undo()
      }
      if (e.key === 'Escape') return
      if (e.key === 'Dead') {
        accent.current = true
        return
      }
      const letter = e.key.toUpperCase()
      const k =
        accent.current && /^[AEIOU]$/.test(letter)
          ? (letter + '\u0301').normalize()
          : letter
      accent.current = false
      const available = (s: string, i: number) =>
        !r.slots.includes(i) && s === k
      let id = r.tiles.findIndex(available)
      if (id < 0) id = r.tiles.findIndex((s, i) => available(plain(s), i))
      if (id >= 0) onMove(move(r, id))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const entry = byId.get(r.ids[0])!
  const cols = Math.ceil(r.tiles.length / Math.ceil(r.tiles.length / 7))
  function tile(id: number, i: number, bank: boolean) {
    const empty = id < 0 || (bank && r.slots.includes(id))
    return (
      <button
        key={i}
        data-slot={bank ? undefined : i}
        data-bank={bank || undefined}
        aria-label={empty ? 'Hueco ' + (i + 1) : r.tiles[id]}
        className={empty ? 'empty' : 'tile c' + (id % 5)}
        disabled={empty || hit}
        onClick={(e) => {
          if (!e.detail) onMove(move(r, id))
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return
          const el = e.currentTarget
          el.setPointerCapture(e.pointerId)
          drag.current = { el, x: e.clientX, y: e.clientY, moved: false }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || d.el !== e.currentTarget) return
          const x = e.clientX - d.x,
            y = e.clientY - d.y
          if (Math.hypot(x, y) > 6) d.moved = true
          if (d.moved)
            d.el.style.cssText =
              'z-index:10;transform:translate(' +
              x +
              'px,' +
              y +
              'px) scale(1.09);transition:none'
        }}
        onPointerCancel={(e) => {
          e.currentTarget.style.cssText = ''
          drag.current = null
        }}
        onPointerUp={(e) => {
          const d = drag.current
          if (!d) return
          drag.current = null
          d.el.style.cssText = ''
          if (!d.moved) return onMove(move(r, id))
          d.el.style.pointerEvents = 'none'
          const target = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest('button')
          d.el.style.pointerEvents = ''
          const dest = target?.dataset.slot
          if (dest !== undefined) onMove(move(r, id, +dest))
          else if (!bank && target?.closest('.bank')) onMove(move(r, id, -1))
        }}
      >
        {empty ? '' : r.tiles[id]}
      </button>
    )
  }
  return (
    <section
      className={
        'board ' +
        (r.tiles.length > 7 ? 'long ' : '') +
        (hit ? 'hit' : wrong ? 'wrong' : '')
      }
      style={
        { '--cols': cols, '--letters': r.slots.length } as React.CSSProperties
      }
    >
      <article>
        <small>
          {r.day && 'Reto diario · '}
          {entry.category}
        </small>
        <h2>
          {r.day
            ? days[r.day].find((e) => e.id === entry.id)?.clue
            : entry.clue}
        </h2>
      </article>
      <div className="rack answer">
        {r.slots.map((v, i) => tile(v, i, false))}
      </div>
      <div className="feedback" aria-live="polite">
        {hit ? '¡Correcto!' : wrong ? 'Prueba otro orden' : ''}
      </div>
      <div className="rack bank">{r.tiles.map((_, i) => tile(i, i, true))}</div>
      <footer className={r.day ? 'daily-controls' : ''}>
        <button onClick={undo} disabled={hit || r.slots.every((i) => i < 0)}>
          <Delete /> Borrar
        </button>
        {r.day && (
          <button disabled={hit} onClick={surrender}>
            Me rindo
          </button>
        )}
        <button disabled={hit} onClick={pass}>
          Pasar <SkipForward />
        </button>
      </footer>
    </section>
  )
}
