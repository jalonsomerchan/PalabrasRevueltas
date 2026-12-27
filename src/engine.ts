import { catalog, byId, categories } from './catalog'
export function randomize<T>(arr: T[]) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function mix(word: string) {
  const tiles = randomize([...word])
  if (tiles.join('') === word) tiles.push(tiles.shift()!)
  return tiles
}
export function deck(done: string[]) {
  const exclude = new Set(done)
  const groups = categories.map((c) =>
    randomize(
      catalog
        .filter((e) => e.category === c && !exclude.has(e.id))
        .map((e) => e.id),
    ),
  )
  const ids: string[] = []
  while (groups.some((g) => g.length))
    for (const group of randomize(groups))
      if (group.length) ids.push(group.pop()!)
  return ids
}
export type Round = {
  owner?: string
  day?: string
  timed: boolean
  ids: string[]
  tiles: string[]
  slots: number[]
  score: number
  passes: number
  duration: number
  end: number
}
export function deal(r: Round): Round {
  const word = byId.get(r.ids[0])?.word ?? ''
  return {
    ...r,
    tiles: word ? mix(word) : [],
    slots: Array(word.length).fill(-1),
  }
}
export function start(done: string[], duration: number): Round {
  const ids = deck(done)
  const first = ids.findIndex(
    (id) =>
      byId.get(id)!.word.length <= 8 &&
      byId.get(id)!.clue.length > 26 &&
      !byId.get(id)!.clue.startsWith('Elemento'),
  )
  if (first > 0) ids.unshift(...ids.splice(first, 1))
  return deal({
    timed: !!duration,
    ids,
    score: 0,
    passes: 0,
    end: Date.now() + duration * 1000,
    duration,
    tiles: [],
    slots: [],
  })
}
export function move(r: Round, id: number, to?: number) {
  const slots = r.slots.slice(),
    from = slots.indexOf(id)
  const dest = to ?? (from < 0 ? slots.indexOf(-1) : -1)
  if (from >= 0) slots[from] = dest < 0 ? -1 : slots[dest]
  if (dest >= 0) slots[dest] = id
  return { ...r, slots }
}
export const correct = (r: Round) =>
  r.slots.map((i) => r.tiles[i]).join('') === byId.get(r.ids[0])?.word
export function advance(r: Round, hit: boolean) {
  return deal({
    ...r,
    ids: r.day && !hit ? [...r.ids.slice(1), r.ids[0]] : r.ids.slice(1),
    score: r.score + Number(hit),
    passes: r.passes + Number(!hit),
  })
}
export function resume(r: Round, done: string[]) {
  const used = new Set(done)
  const ids = r.ids.filter((id) => !used.has(id) && byId.has(id))
  return ids[0] === r.ids[0] ? { ...r, ids } : deal({ ...r, ids })
}
