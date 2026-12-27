// @vitest-environment jsdom
import { renderHook, waitFor, act, cleanup } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useAlon } from './alon'
import { dailyRound } from './daily'
const fb = vi.hoisted(() => ({
  user: { uid: 'player', getIdToken: async () => 'test-id-token' },
  logout: vi.fn(),
}))
vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }))
vi.mock('firebase/auth', () => ({
  getAuth: () => ({ currentUser: fb.user }),
  GoogleAuthProvider: class {},
  onAuthStateChanged: (_: unknown, cb: (u: unknown) => void) => {
    cb(fb.user)
    return () => {}
  },
  signInWithPopup: async () => ({ user: fb.user }),
  signOut: fb.logout,
}))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})
it('inicia sesión, respeta la participación y reintenta con el mismo evento', async () => {
  const fetcher = vi.fn(
    async (_path: string, _init: RequestInit) => new Response('{"data":{}}'),
  )
  vi.stubGlobal('fetch', fetcher)
  const { result } = renderHook(useAlon)
  await act(() => result.current.login())
  expect(fetcher.mock.calls[0][0]).toMatch(/alonapi\/v1\/auth\/login$/)
  expect(fetcher.mock.calls[0][1].headers).toMatchObject({
    Authorization: 'Bearer test-id-token',
  })
  const r = dailyRound('2026-12-27')
  act(() => result.current.submit(r))
  expect(fetcher).toHaveBeenCalledTimes(1)
  await act(() => result.current.participate('Luna'))
  expect(result.current.owner).toBe('player')
  fetcher.mockRejectedValueOnce(Error('offline'))
  act(() =>
    result.current.submit({ ...r, owner: result.current.owner, score: 5 }),
  )
  await waitFor(() => expect(result.current.status).toContain('pendiente'))
  act(() => {
    window.dispatchEvent(new Event('online'))
  })
  await waitFor(() => expect(result.current.status).toContain('enviado'))
  const sent = fetcher.mock.calls.slice(-2)
  expect(sent[0][1].body).toBe(sent[1][1].body)
  expect(JSON.parse(String(sent[0][1].body))).toMatchObject({
    game_id: 'palabras-revueltas',
    scope: { board: '2026-12-27' },
    data: { score: 5 },
    event_type: 'daily',
  })
  await act(() => result.current.leave())
  expect(result.current.owner).toBeUndefined()
  await act(() => result.current.logout())
  expect(fb.logout).toHaveBeenCalled()
})
