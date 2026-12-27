import calendar from './daily.json'
import { deal, type Round } from './engine'
export const days: Record<string, { id: string; clue: string }[]> = calendar
export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
export function dailyRound(day: string, now = Date.now()): Round {
  return deal({
    day,
    timed: true,
    ids: days[day].map((e) => e.id),
    score: 0,
    passes: 0,
    duration: 120,
    end: now + 120000,
    slots: [],
    tiles: [],
  })
}
export type DailyResult = { score: number; elapsed: number; passes: number }
export function dailyResult(r: Round, now = Date.now()): DailyResult {
  return {
    score: r.score,
    passes: r.passes,
    elapsed: Math.max(
      0,
      Math.min(120, Math.ceil((now - r.end + 120000) / 1000)),
    ),
  }
}
