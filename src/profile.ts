import type { DailyResult } from './daily'
import type { Round } from './engine'
export type Profile = {
  daily?: Round
  history: Record<string, DailyResult>
  done: string[]
  free?: Round
  records: Record<number, number>
  games: number
  ms: number
  duration: number
  sound: boolean
  motion: boolean
  vibration: boolean
}
export const defaults: Profile = {
  history: {},
  done: [],
  records: {},
  games: 0,
  ms: 0,
  duration: 120,
  sound: true,
  motion: true,
  vibration: true,
}
const key = 'revueltas-v1'
export function read(): Profile {
  return { ...defaults, ...JSON.parse(localStorage.getItem(key) ?? '{}') }
}
export function save(p: Profile) {
  localStorage.setItem(key, JSON.stringify(p))
}
export function complete(p: Profile, id: string) {
  return p.done.includes(id) ? p : { ...p, done: [...p.done, id] }
}
export function record(p: Profile, r: Round) {
  return {
    ...p,
    games: p.games + 1,
    records: {
      ...p.records,
      [r.duration]: Math.max(p.records[r.duration] ?? 0, r.score),
    },
  }
}
