import { initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth'
import { useEffect, useState } from 'react'
import type { Round } from './engine'

const config = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyDlsvRoB3_IVLQK1OIl1G20VvFA4hz4iXA',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'alonsoftware.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'alonsoftware',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'alonsoftware.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '928763728875',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:928763728875:web:cd49619140844491e6ffae',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-JRWQ28HPY1',
}
const auth = getAuth(initializeApp(config))
const origin = (
  import.meta.env.VITE_ALON_API_URL ||
  'https://idbuslad-express-alonapi.apps-5.websson.cloud'
).replace(/\/+$/, '')
export async function request<T>(
  user: User,
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  const token = await user.getIdToken()
  if (auth.currentUser?.uid !== user.uid) throw Error('Sesión cambiada')
  const response = await fetch(origin + path, {
    method,
    signal: AbortSignal.timeout(12000),
    headers: {
      Authorization: 'Bearer ' + token,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await response.json().catch(() => null)
  if (!response.ok)
    throw Error(
      response.status === 409
        ? 'Ese alias ya está ocupado.'
        : response.status === 401
          ? 'Vuelve a iniciar sesión.'
          : response.status === 400
            ? 'Revisa el alias y los datos.'
            : 'AlonApi no está disponible.',
    )
  return json?.data
}
export type Row = {
  alias: string
  rank: number
  self: boolean
  score: number
  elapsed: number
}
export type Ranking = { entries: Row[]; me: Row | null; total: number }
export const rankingPath = '/jugoteca/v1/rankings/palabras-revueltas?'
export function message(e: unknown) {
  if (e instanceof Error && e.message.includes('unauthorized-domain'))
    return 'Este dominio no está autorizado en Firebase.'
  if (e instanceof Error && e.message.includes('popup'))
    return 'No se completó el acceso con Google.'
  return e instanceof Error && e.name === 'Error'
    ? e.message
    : 'No se pudo conectar. Comprueba tu conexión.'
}
const key = (uid: string) => 'pr-ranking:' + uid
const queueKey = (uid: string) => 'pr-pending:' + uid
type EventBody = {
  event_id: string
  game_id: string
  event_type: string
  schema_version: number
  occurred_at: string
  scope: { board: string }
  data: { score: number; elapsed: number }
}
function pending(uid: string): EventBody[] {
  return JSON.parse(localStorage.getItem(queueKey(uid)) || '[]')
}
export function useAlon() {
  const [user, setUser] = useState<User | null>(null)
  const [enabled, setEnabled] = useState(false)
  const [status, setStatus] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u)
        setEnabled(!!u && localStorage.getItem(key(u.uid)) === 'yes')
        setStatus('')
      }),
    [],
  )
  useEffect(() => {
    if (!user || !enabled) return
    let active = true,
      running = false
    async function sync() {
      if (!user || !active || running || !pending(user.uid).length) return
      running = true
      setStatus('Enviando resultado…')
      try {
        for (const item of pending(user.uid)) {
          if (!active) return
          await request(user, '/jugoteca/v1/me/events', 'POST', item)
          localStorage.setItem(
            queueKey(user.uid),
            JSON.stringify(
              pending(user.uid).filter((e) => e.event_id !== item.event_id),
            ),
          )
        }
        if (active) setStatus('Resultado enviado')
      } catch {
        if (active) setStatus('Resultado pendiente de conexión')
      } finally {
        running = false
      }
    }
    void sync()
    const id = setInterval(sync, 30000)
    window.addEventListener('online', sync)
    return () => {
      active = false
      clearInterval(id)
      window.removeEventListener('online', sync)
    }
  }, [user, enabled, revision])
  async function login() {
    const { user: u } = await signInWithPopup(auth, new GoogleAuthProvider())
    try {
      await request(u, '/alonapi/v1/auth/login', 'POST')
    } catch (e) {
      await signOut(auth)
      throw e
    }
  }
  async function logout() {
    if (user)
      await request(user, '/alonapi/v1/auth/logout', 'POST').catch(() => {})
    await signOut(auth)
  }
  async function participate(alias: string) {
    if (!user) return
    await request(user, '/jugoteca/v1/me/ranking', 'PUT', { alias })
    localStorage.setItem(key(user.uid), 'yes')
    setEnabled(true)
  }
  async function leave() {
    if (!user) return
    await request(user, '/jugoteca/v1/me/ranking', 'DELETE')
    localStorage.removeItem(key(user.uid))
    localStorage.removeItem(queueKey(user.uid))
    setEnabled(false)
    setStatus('')
  }
  function submit(r: Round) {
    if (!r.timed || !r.owner) return
    try {
      const item: EventBody = {
        event_id: crypto.randomUUID(),
        game_id: 'palabras-revueltas',
        event_type: r.day ? 'daily' : 'timed',
        schema_version: 1,
        occurred_at: new Date().toISOString(),
        scope: { board: r.day ?? String(r.duration) },
        data: {
          score: r.score,
          elapsed: Math.max(
            0,
            Math.min(
              r.duration,
              Math.ceil((Date.now() - r.end) / 1000) + r.duration,
            ),
          ),
        },
      }
      localStorage.setItem(
        queueKey(r.owner),
        JSON.stringify([...pending(r.owner), item]),
      )
      setRevision((n) => n + 1)
    } catch {
      setStatus('No se pudo guardar el envío.')
    }
  }
  return {
    user,
    login,
    logout,
    participate,
    leave,
    submit,
    enabled,
    status,
    owner: enabled ? user?.uid : undefined,
  }
}
