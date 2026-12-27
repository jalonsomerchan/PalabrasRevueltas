import { useEffect, useState } from 'react'
export const remaining = (end: number, now = Date.now()) =>
  Math.max(0, Math.ceil((end - now) / 1000))
export const format = (s: number) =>
  Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
export function useClock(end: number, duration: number) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    if (!end) return
    const i = setInterval(() => set(Date.now()), 100)
    return () => clearInterval(i)
  }, [end])
  return now < end - duration * 1000 ? duration : remaining(end, now)
}
