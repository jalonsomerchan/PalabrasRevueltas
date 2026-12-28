import { track } from "./analytics";
import { useAlon } from './alon'
import { Rankings } from './Rankings'
import { dailyRound, dailyResult, localDay, days } from './daily'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  ChartNoAxesColumn,
  Settings,
  Volume2,
  VolumeX,
  ChevronRight,
  CircleHelp,
  House,
  X,
  Infinity as Loop,
  BookOpen,
  Star,
  Timer,
  Check,
  Trophy,
  CalendarDays,
} from 'lucide-react'
import confetti from 'canvas-confetti'
import { catalog } from './catalog'
import { correct, advance, resume, start, type Round } from './engine'
import { save, read, record, complete, type Profile } from './profile'
import { useClock, format } from './clock'
import { Stats } from './Stats'
import { Board } from './Board'
import './App.css'

let sound: AudioContext | undefined
function beep(freq: number) {
  try {
    sound ??= new AudioContext()
    const osc = sound.createOscillator(),
      gain = sound.createGain()
    osc.frequency.value = freq
    gain.gain.value = 0.08
    gain.gain.exponentialRampToValueAtTime(0.001, sound.currentTime + 0.14)
    osc.connect(gain).connect(sound.destination)
    osc.start()
    osc.stop(sound.currentTime + 0.15)
  } catch {
    /* Audio unavailable */
  }
}
function Decor() {
  return (
    <div className="decor" aria-hidden>
      {['A', 'R', 'Ñ', 'S', 'E', 'O'].map((l, i) => (
        <i key={l} className={'tile c' + [0, 2, 1, 3, 4, 0][i]}>
          {l}
        </i>
      ))}
      {Array.from({ length: 42 }, (_, i) => (
        <span
          key={i}
          style={{
            left: ((i * 37) % 99) + '%',
            top: ((i * 53 + i * i * 7) % 97) + '%',
            fontSize: 8 + (i % 6) * 4,
            opacity: 0.23 + (i % 4) * 0.16,
          }}
        >
          {i % 3 ? '•' : '✦'}
        </span>
      ))}
    </div>
  )
}
function Logo() {
  return (
    <h1 aria-label="Palabras Revueltas">
      {['PALABRAS', 'REVUELTAS'].map((s) => (
        <div key={s}>
          {[...s].map((l, i) => (
            <span key={i} data-letter={l}>
              {l}
            </span>
          ))}
        </div>
      ))}
      <b>✦</b>
      <b>✦</b>
    </h1>
  )
}
type Panel =
  | 'rankings'
  | 'daily'
  | 'stats'
  | 'help'
  | 'settings'
  | 'reset'
  | 'result'
  | 'won'
  | 'exit'
  | ''
export default function App() {
  const [p, setP] = useState(read),
    profile = useRef(p)
  const cloud = useAlon()
  const [board, setBoard] = useState('')
  function rankings(filter: string) {
    setBoard(filter)
    set('rankings')
  }
  const [r, setR] = useState<Round | undefined>(p.daily)
  const [today, setToday] = useState(() => localDay())
  const [summary, setSummary] = useState('')
  useEffect(() => {
    const refresh = () => setToday(localDay())
    const id = setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  const [panel, set] = useState<Panel>('')
  const [hit, setHit] = useState(false)
  const [result, setResult] = useState<Round>()
  const [error, setError] = useState(false)
  const seconds = useClock(r?.timed ? r.end : 0, r?.duration ?? 0)
  const won = p.done.length === catalog.length
  function update(next: Partial<Profile>) {
    const value = { ...profile.current, ...next }
    profile.current = value
    setP(value)
    try {
      save(value)
    } catch {
      setError(true)
    }
  }
  const activeEnd = r ? (r.timed ? r.end : Infinity) : 0
  useEffect(() => {
    if (!activeEnd) return
    let last = Date.now()
    function count() {
      const now = Date.now()
      if (!document.hidden || last > 0)
        update({
          ms:
            profile.current.ms +
            Math.max(0, Math.min(now, activeEnd) - (last || now)),
        })
      last = document.hidden ? 0 : now
    }
    const id = setInterval(count, 5000)
    document.addEventListener('visibilitychange', count)
    window.addEventListener('pagehide', count)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', count)
      window.removeEventListener('pagehide', count)
      count()
    }
  }, [activeEnd])
  function begin(timed: boolean) {
    if (won) return set('won')
    const saved = !timed && p.free ? resume(p.free, p.done) : undefined
    const next = saved?.ids.length
      ? saved
      : start(p.done, timed ? p.duration : 0)
    if (!saved?.ids.length) { track('game_start', { mode: 'normal' }); track(timed ? 'mode_normal' : 'mode_endless', { mode: 'normal' }) }
    set('')
    setR(timed ? { ...next, owner: cloud.owner } : next)
    setHit(false)
    if (!timed) update({ free: next })
    if (p.sound) beep(540)
  }
  function beginDaily() {
    const day = localDay()
    if (p.history[day]) {
      setSummary(day)
      set('daily')
      return
    }
    if (!days[day]) return
    track('game_start', { mode: 'daily' }); track('mode_daily', { mode: 'daily' })
    const next = { ...dailyRound(day), owner: cloud.owner }
    update({ daily: next })
    setR(next)
    if (p.sound) beep(540)
  }
  function finish(next: Round) {
    track('game_end', { mode: next.day ? 'daily' : 'normal', score: next.score });
    if (next.day) track('challenge_complete', { mode: 'daily', score: next.score })
    cloud.submit(next)
    if (next.day) {
      update({
        daily: undefined,
        history: { ...profile.current.history, [next.day]: dailyResult(next) },
      })
      setSummary(next.day)
      setR(undefined)
      setHit(false)
      set('daily')
      return
    }
    if (next.timed) update(record(profile.current, next))
    else update({ free: undefined })
    setResult(next)
    setR(undefined)
    setHit(false)
    const all = profile.current.done.length === catalog.length
    set(all ? 'won' : 'result')
    if (all && p.motion)
      confetti({ particleCount: 180, spread: 110, zIndex: 50 })
  }
  function proceed(next: Round) {
    setHit(false)
    if (!next.ids.length || (next.timed && Date.now() >= next.end))
      return finish(next)
    setR(next)
    if (next.day) update({ daily: next })
    else if (!next.timed) update({ free: next })
  }
  const expire = useEffectEvent(finish)
  const nextWord = useEffectEvent(proceed)
  const expired = seconds === 0
  useEffect(() => {
    if (!r) return
    if (hit) {
      const id = setTimeout(
        () => nextWord(r.day ? profile.current.daily! : advance(r, true)),
        p.motion ? 620 : 270,
      )
      return () => clearTimeout(id)
    }
    if (r.timed && expired && Date.now() >= r.end) {
      const id = setTimeout(() => expire(r), 0)
      return () => clearTimeout(id)
    }
  }, [hit, expired, r, p.motion])
  function play(next: Round) {
    if (hit || panel || (next.timed && Date.now() >= next.end)) return
    const right = correct(next)
    setR(next)
    if (right) {
      track('word_solved', { mode: next.day ? 'daily' : 'normal' })
      if (next.day) {
        const queued = advance(next, true)
        if (queued.ids.length) {
          update({ daily: queued })
          setHit(true)
        } else finish(queued)
      } else {
        update(complete(profile.current, next.ids[0]))
        setHit(true)
      }
      if (p.motion)
        confetti({
          particleCount: 42,
          spread: 75,
          origin: { y: 0.63 },
          ticks: 75,
        })
    } else if (next.day) update({ daily: next })
    else if (!next.timed) update({ free: next })
    const wrong = !right && !next.slots.includes(-1)
    if (p.sound) beep(right ? 940 : wrong ? 170 : 460)
    if (p.vibration && navigator.vibrate)
      navigator.vibrate(right ? 55 : wrong ? 35 : 8)
  }
  const leave = () => {
    if (!hit) {
      if (r?.timed) set('exit')
      else setR(undefined)
    }
  }
  const close = () => set('')
  const toggle = (k: 'sound' | 'motion' | 'vibration') => update({ [k]: !p[k] })
  const soundButton = (
    <button
      aria-label={p.sound ? 'Silenciar' : 'Activar sonido'}
      onClick={() => toggle('sound')}
    >
      {p.sound ? <Volume2 /> : <VolumeX />}
    </button>
  )
  return (
    <main className={(!p.motion ? 'still ' : '') + (r ? 'playing' : 'home')}>
      <Decor />
      {error && <aside>No se pudo guardar en este dispositivo.</aside>}
      {!r ? (
        <>
          <header>
            <button className="progress" onClick={() => set('stats')}>
              <BookOpen />
              <div>
                {p.done.length}{' '}
                <span>/ {catalog.length.toLocaleString('de')}</span>
                <meter value={p.done.length} max={catalog.length} />
              </div>
            </button>
            <nav>
              <button
                className="rankIcon"
                aria-label="Rankings y cuenta"
                onClick={() => rankings(today)}
              >
                <Trophy />
                {cloud.user && <i />}
              </button>
              <button aria-label="Estadísticas" onClick={() => set('stats')}>
                <ChartNoAxesColumn />
              </button>
              {soundButton}
              <button aria-label="Ajustes" onClick={() => set('settings')}>
                <Settings />
              </button>
            </nav>
          </header>
          <section className="menu">
            <Logo />
            {won ? (
              <button className="mode orange" onClick={() => set('won')}>
                <Trophy />
                ¡Catálogo completado!
              </button>
            ) : (
              <>
                <button className="mode orange" onClick={() => begin(true)}>
                  <Timer className="symbol" />
                  <div>
                    Contrarreloj<small>{p.duration} segundos</small>
                  </div>
                  <ChevronRight />
                </button>
                <button className="mode green" onClick={() => begin(false)}>
                  <Loop className="symbol" />
                  <div>
                    Juego libre
                    <small>
                      {p.free ? 'Continuar partida' : 'Sin límite de tiempo'}
                    </small>
                  </div>
                  <ChevronRight />
                </button>
              </>
            )}
            <button
              className="mode daily"
              onClick={beginDaily}
              disabled={!days[today]}
            >
              <CalendarDays className="symbol" />
              <div>
                Reto diario
                <small>
                  {p.history[today]
                    ? `Ver resultado · ${p.history[today].score}/7`
                    : days[today]
                      ? '7 palabras · 2 minutos'
                      : 'Sin reto para hoy'}
                </small>
              </div>
              <ChevronRight />
            </button>
            <button className="help" onClick={() => set('help')}>
              <CircleHelp /> Cómo jugar
            </button>
          </section>
        </>
      ) : (
        <>
          <header>
            <button disabled={hit} aria-label="Inicio" onClick={leave}>
              <House />
            </button>
            <div className="timer">
              {r.timed ? (
                <>
                  <Timer />
                  {format(seconds)}
                  <progress value={seconds} max={r.duration} />
                </>
              ) : (
                <>
                  <Loop /> Juego libre
                </>
              )}
            </div>
            <nav>
              <strong>
                <Star fill="#ffdc38" color="#ffdc38" />
                {r.score + Number(hit)}
                {r.day && '/7'}
              </strong>
              {soundButton}
            </nav>
          </header>
          <Board
            key={r.ids[0]}
            r={r}
            onMove={play}
            surrender={leave}
            pass={() => {
              if (!hit && (!r.timed || Date.now() < r.end))
                proceed(advance(r, false))
            }}
            hit={hit}
          />
        </>
      )}
      {panel && (
        <div className="shade">
          <dialog
            ref={(el) => {
              if (el && !el.open) el.showModal()
            }}
            onCancel={close}
          >
            <button className="close" aria-label="Cerrar" onClick={close}>
              <X />
            </button>
            {panel === 'rankings' && (
              <Rankings cloud={cloud} initial={board} today={today} />
            )}
            {panel === 'daily' && p.history[summary] && (
              <>
                <Trophy color="#ffa600" size={54} />
                <h2>
                  {p.history[summary].score === 7
                    ? '¡Reto perfecto!'
                    : 'Reto diario'}
                </h2>
                <p>{summary.split('-').reverse().join('/')}</p>
                <h3>{p.history[summary].score} de 7 palabras acertadas</h3>
                <p>
                  Puntuación · {p.history[summary].score}{' '}
                  {p.history[summary].score === 1 ? 'punto' : 'puntos'}
                </p>
                <p>Tiempo empleado · {format(p.history[summary].elapsed)}</p>
                {cloud.status && <p>{cloud.status}</p>}
                <button className="rankLink" onClick={() => rankings(summary)}>
                  <Trophy /> Ranking del reto
                </button>
                <button className="cta" onClick={close}>
                  Inicio
                </button>
                <button
                  className="help"
                  style={{ color: '#155af1', margin: '8px auto 0' }}
                  onClick={() => set('stats')}
                >
                  Estadísticas
                </button>
              </>
            )}
            {panel === 'stats' && <Stats p={p} />}
            {panel === 'help' && (
              <>
                <h2>Cómo jugar</h2>
                <p>
                  Lee la definición y toca las letras en orden. También puedes
                  escribir con el teclado o arrastrarlas hasta los huecos.
                </p>
                <p>
                  Toca una ficha colocada para devolverla o arrástrala sobre
                  otra para intercambiarlas. Puedes pasar y volver a intentarlo
                  en otra partida.
                </p>
                <p>
                  En Contrarreloj y Juego libre, cada acierto suma un punto y
                  retira la palabra de ambos modos. En juego libre, pulsa la
                  casa para salir y continuar más tarde.
                </p>
                <p>
                  Reto diario independiente. Un intento al día, siete palabras y
                  dos minutos. Las que pases vuelven al final de la cola. Cada
                  acierto vale un punto. El reloj sigue aunque cierres el juego.
                </p>
                <button className="cta" onClick={close}>
                  Entendido
                </button>
              </>
            )}
            {panel === 'settings' && (
              <>
                <h2>Ajustes</h2>
                <h3>Duración del contrarreloj</h3>
                <div className="times">
                  {[60, 90, 120, 180].map((n) => (
                    <button
                      key={n}
                      aria-pressed={p.duration === n}
                      onClick={() => update({ duration: n })}
                    >
                      {n} s
                    </button>
                  ))}
                </div>
                {(['sound', 'vibration', 'motion'] as const).map((k, i) => (
                  <button
                    key={k}
                    className="line"
                    role="switch"
                    aria-checked={p[k]}
                    onClick={() => toggle(k)}
                  >
                    {['Sonido', 'Vibración', 'Animaciones'][i]}
                    <i>{p[k] && <Check />}</i>
                  </button>
                ))}
                <button className="danger" onClick={() => set('reset')}>
                  Borrar progreso
                </button>
              </>
            )}
            {panel === 'settings' && <p style={{fontSize: "0.8rem", lineHeight: 1.4}}>Analítica de juego: contamos aperturas, acciones y resultados agregados, además del tipo de dispositivo y navegador. No guardamos tu IP, User-Agent completo ni identificadores en la analítica, ni usamos cookies de medición. Respetamos DNT y GPC del navegador.</p>}
{panel === 'reset' && (
              <>
                <h2>¿Borrar progreso?</h2>
                <p>
                  Perderás el progreso y las estadísticas de este dispositivo.
                  Las puntuaciones de AlonApi se conservan. No se puede
                  deshacer.
                </p>
                <button className="cta" onClick={() => set('settings')}>
                  Cancelar
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    update({
                      done: [],
                      daily: undefined,
                      history: {},
                      free: undefined,
                      games: 0,
                      records: {},
                      ms: 0,
                    })
                    setResult(undefined)
                    close()
                  }}
                >
                  Sí, borrar todo el progreso
                </button>
              </>
            )}
            {panel === 'exit' && (
              <>
                <h2>{r?.day ? '¿Te rindes?' : '¿Terminar partida?'}</h2>
                {r?.day && <p>No podrás repetir el reto de hoy.</p>}
                <p>
                  El reloj sigue corriendo. Conservarás los puntos conseguidos.
                </p>
                <button className="cta" onClick={close}>
                  Seguir jugando
                </button>
                <button className="danger" onClick={() => finish(r!)}>
                  {r?.day ? 'Me rindo' : 'Terminar'}
                </button>
              </>
            )}
            {(panel === 'result' || panel === 'won') && (
              <>
                <Trophy color="#ffa600" size={56} />
                <h2>
                  {panel === 'won'
                    ? '¡Todas las palabras completadas!'
                    : 'Fin de la partida'}
                </h2>
                {result && (
                  <>
                    <h3>
                      {result.score} acertadas · {result.passes} pasadas
                    </h3>
                    {result.timed && (
                      <p>
                        Récord personal en {format(result.duration)} ·{' '}
                        {p.records[result.duration]}
                      </p>
                    )}
                  </>
                )}
                {result?.timed && (
                  <>
                    {cloud.status && <p>{cloud.status}</p>}
                    <button
                      className="rankLink"
                      onClick={() => rankings(String(result.duration))}
                    >
                      <Trophy /> Ranking contrarreloj
                    </button>
                  </>
                )}
                {panel === 'won' ? (
                  <p>¡Has resuelto las {catalog.length} definiciones!</p>
                ) : (
                  <button className="cta" onClick={() => begin(result!.timed)}>
                    Jugar otra vez
                  </button>
                )}
                <button className="danger" onClick={close}>
                  Inicio
                </button>
              </>
            )}
          </dialog>
        </div>
      )}
    </main>
  )
}
