export type Entry = {
  id: string
  word: string
  clue: string
  category: string
  difficulty: number
}
export function validate(rows: Entry[]) {
  const ids = new Set(),
    words = new Set(),
    clues = new Set()
  for (const e of rows) {
    if (
      typeof e.id !== 'string' ||
      !e.id.trim() ||
      ids.has(e.id) ||
      typeof e.word !== 'string' ||
      !/^[A-ZÁÉÍÓÚÜÑ]{3,24}$/.test(e.word) ||
      new Set(e.word).size < 2 ||
      words.has(e.word) ||
      typeof e.clue !== 'string' ||
      !e.clue.trim() ||
      clues.has(e.clue.trim().toLowerCase()) ||
      e.clue
        .toUpperCase()
        .split(/[^A-ZÁÉÍÓÚÜÑ]+/)
        .includes(e.word) ||
      typeof e.category !== 'string' ||
      !e.category.trim() ||
      ![1, 2, 3].includes(e.difficulty)
    )
      throw Error('Entrada inválida: ' + JSON.stringify(e))
    clues.add(e.clue.trim().toLowerCase())
    ids.add(e.id)
    words.add(e.word)
  }
  return rows
}
export const catalog = validate(
  Object.values(
    import.meta.glob<Entry[]>('./catalog/*.json', {
      eager: true,
      import: 'default',
    }),
  ).flat(),
)
export const byId = new Map(catalog.map((e) => [e.id, e]))
export const categories = [...new Set(catalog.map((e) => e.category))]
