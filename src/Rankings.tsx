import { useState, useEffect } from 'react'
import {
  message,
  request,
  rankingPath,
  type Ranking,
  type useAlon,
} from './alon'
import { format } from './clock'
import { Trophy } from 'lucide-react'
export function Rankings({
  cloud,
  initial,
  today,
}: {
  cloud: ReturnType<typeof useAlon>
  initial: string
  today: string
}) {
  const { user, status, enabled } = cloud
  const [board, setBoard] = useState(initial)
  const [rows, setRows] = useState<Ranking>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [alias, setAlias] = useState('')
  const daily = board.includes('-')
  useEffect(() => {
    if (!user) return
    let active = true
    request<{ me: { alias: string } | null }>(
      user,
      '/jugoteca/v1/rankings/daily?limit=1',
    )
      .then((data) => {
        if (active) setAlias(data.me?.alias ?? '')
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user])
  useEffect(() => {
    if (!user) return
    let active = true
    request<Ranking>(user, rankingPath + (daily ? 'day=' : 'duration=') + board)
      .then((data) => {
        if (active) setRows(data)
      })
      .catch((e) => {
        if (active) setError(message(e))
      })
    return () => {
      active = false
    }
  }, [user, board, daily, refresh, status, enabled])
  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
      setRows(undefined)
      setRefresh((n) => n + 1)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="ranks">
      <Trophy color="#ed9915" size={40} />
      <h2>Rankings</h2>
      {error && <p role="alert">{error}</p>}
      {!user ? (
        <>
          <p>
            Accede con Google para ver la clasificación del reto diario y del
            contrarreloj.
          </p>
          <button
            className="cta"
            disabled={busy}
            onClick={() => run(cloud.login)}
          >
            Continuar con Google
          </button>
          <p>
            Puedes seguir jugando sin cuenta. Tu progreso permanece en este
            dispositivo.
          </p>
        </>
      ) : (
        <>
          <p>{user.displayName || 'Cuenta de Google'}</p>
          {enabled && alias && <p>Alias · {alias}</p>}
          <details open={!enabled}>
            <summary>
              {enabled ? 'Gestionar alias' : 'Participar con un alias'}
            </summary>
            <p>
              Tu alias de Jugoteca será público. Al participar se enviarán los
              puntos y el tiempo de tus próximas partidas cronometradas a
              AlonApi.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void run(() => cloud.participate(alias.trim()))
              }}
            >
              <input
                aria-label="Alias público"
                placeholder="Alias público"
                required
                maxLength={24}
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
              />
              <button className="cta" disabled={busy || !alias.trim()}>
                {enabled ? 'Guardar' : 'Participar'}
              </button>
            </form>
            {enabled && (
              <button
                className="danger"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      '¿Retirar tu alias de todos los rankings de Jugoteca y descartar los envíos pendientes?',
                    )
                  )
                    void run(cloud.leave)
                }}
              >
                Retirarme de Jugoteca
              </button>
            )}
          </details>
          <div className="times">
            {[today, '60', '90', '120', '180'].map((b) => (
              <button
                key={b}
                aria-pressed={b === board}
                onClick={() => {
                  setBoard(b)
                  setRows(undefined)
                  setError('')
                  setRefresh((n) => n + 1)
                }}
              >
                {b === today ? 'Reto' : b + ' s'}
              </button>
            ))}
          </div>
          <h3>
            {daily
              ? 'Reto · ' + board.split('-').reverse().join('/')
              : 'Contrarreloj · ' + board + ' s'}
          </h3>
          {status && <p>{status}</p>}
          {rows ? (
            <>
              <p>
                {rows.total
                  ? rows.total + ' participantes'
                  : 'Aún no hay resultados.'}
              </p>
              {rows.me && <p>Tu posición · {rows.me.rank}º</p>}
              {rows.entries.map((e) => (
                <div className={'line ' + (e.self ? 'self' : '')} key={e.alias}>
                  <span>
                    {e.rank}º · {e.alias}
                  </span>
                  <b>
                    {e.score}
                    {daily ? '/7 · ' + format(e.elapsed) : ' pts'}
                  </b>
                </div>
              ))}
            </>
          ) : (
            !error && <p>Cargando…</p>
          )}
          <button
            className="cta"
            onClick={() => {
              setError('')
              setRefresh((n) => n + 1)
            }}
          >
            Actualizar
          </button>
          <button
            className="danger"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await cloud.logout()
                setAlias('')
              })
            }
          >
            Cerrar sesión
          </button>
        </>
      )}
    </div>
  )
}
