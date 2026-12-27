import { catalog, categories } from './catalog'
import { format } from './clock'
import type { Profile } from './profile'
export function Stats({ p }: { p: Profile }) {
  const history = Object.entries(p.history).sort(([a], [b]) =>
    b.localeCompare(a),
  )
  const done = new Set(p.done)
  return (
    <>
      <h2>Estadísticas</h2>
      <strong>
        {done.size} de {catalog.length} palabras ·{' '}
        {((100 * done.size) / catalog.length).toLocaleString('es', {
          maximumFractionDigits: 2,
        })}{' '}
        %
      </strong>
      <p>
        Tiempo jugado · {Math.floor(p.ms / 3600000)} h{' '}
        {format(Math.floor(p.ms / 1000) % 3600)} min
      </p>
      <p>Partidas contrarreloj · {p.games}</p>
      {Object.entries(p.records).map(([time, n]) => (
        <div key={time}>
          Récord en {format(+time)} · {n}
        </div>
      ))}
      <h3>Reto diario</h3>
      <p>
        {history.length} jugados ·{' '}
        {history.filter(([, v]) => v.score === 7).length} perfectos ·{' '}
        {history.reduce((n, [, v]) => n + v.score, 0)} aciertos
      </p>
      {history.length > 0 && (
        <details>
          <summary>Historial de retos</summary>
          {history.map(([day, v]) => (
            <div className="line" key={day}>
              {day.split('-').reverse().join('/')}
              <b>
                {v.score}/7 · {format(v.elapsed)}
              </b>
            </div>
          ))}
        </details>
      )}
      <h3>Aciertos por categoría</h3>
      {categories.map((c) => {
        const rows = catalog.filter((e) => e.category === c)
        return (
          <div className="line" key={c}>
            {c}
            <b>
              {rows.filter((e) => done.has(e.id)).length} / {rows.length}
            </b>
          </div>
        )
      })}
    </>
  )
}
