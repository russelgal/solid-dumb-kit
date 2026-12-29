// Поиск по вариантам: что подошло к набранному, в каком порядке и что подсветить.
//
// Чистые функции без DOM и фреймворка. Приведение строк (регистр, «ё»)
// делается ОДИН раз на набор вариантов, а не на каждую букву: на тысячах строк
// именно оно и стоит дороже самого сравнения.

/** то, что ищут: название и, если есть, подпись */
export type Searchable = { label: string; hint?: string }

/**
 * Без регистра, «ё» = «е». Длина строки обязана сохраниться — по ней считается
 * подсветка, а `toLowerCase` у пары экзотических букв её меняет (İ): такая
 * строка сравнивается как есть.
 */
export function fold(text: string): string {
  const lower = text.toLowerCase()
  return (lower.length === text.length ? lower : text).replace(/ё/g, 'е')
}

const wordsOf = (query: string) => fold(query).split(/\s+/).filter(Boolean)

const LETTER = /[\p{L}\p{N}]/u

/** где слово стоит в НАЧАЛЕ слова строки; `-1` — нигде */
function wordStart(text: string, word: string): number {
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    if (at === 0 || !LETTER.test(text[at - 1])) return at
  }
  return -1
}

/** приведённые строки вариантов — считаются один раз на набор */
export type Prepared = ReadonlyArray<{ label: string; hint: string }>

export const prepare = (options: ReadonlyArray<Searchable>): Prepared =>
  options.map((o) => ({ label: fold(o.label), hint: o.hint ? fold(o.hint) : '' }))

/**
 * Что подошло. Каждое набранное слово обязано найтись в названии или подписи.
 * Порядок: название начинается с набранного → все слова с начала слова →
 * вхождение посреди слова; внутри одного ранга порядок вариантов прежний.
 */
export function matchOptions<T extends Searchable>(
  options: ReadonlyArray<T>,
  query: string,
  prepared: Prepared = prepare(options),
): ReadonlyArray<T> {
  const words = wordsOf(query)
  if (!words.length) return options
  const whole = fold(query).trim()
  const ranks: [Array<T>, Array<T>, Array<T>] = [[], [], []]

  for (let i = 0; i < options.length; i++) {
    const { label, hint } = prepared[i]
    if (!words.every((w) => label.includes(w) || hint.includes(w))) continue
    const rank = label.startsWith(whole)
      ? 0
      : words.every((w) => wordStart(label, w) >= 0 || wordStart(hint, w) >= 0)
        ? 1
        : 2
    ranks[rank].push(options[i])
  }
  return ranks[0].concat(ranks[1], ranks[2])
}

export type HighlightPart = { text: string; hit: boolean }

/** Строка кусками: что из неё набрано. Без innerHTML — куски рисует разметка. */
export function highlightParts(text: string, query: string): Array<HighlightPart> {
  const folded = fold(text)
  const hits: Array<[number, number]> = []
  for (const word of wordsOf(query)) {
    const start = wordStart(folded, word)
    const at = start >= 0 ? start : folded.indexOf(word)
    if (at >= 0) hits.push([at, at + word.length])
  }
  if (!hits.length) return [{ text, hit: false }]
  hits.sort((a, b) => a[0] - b[0])

  const parts: Array<HighlightPart> = []
  let done = 0
  for (const [from, to] of hits) {
    // слова запроса могут накрыть одно и то же место («ан анна»)
    const start = Math.max(from, done)
    if (to <= start) continue
    if (start > done) parts.push({ text: text.slice(done, start), hit: false })
    parts.push({ text: text.slice(start, to), hit: true })
    done = to
  }
  if (done < text.length) parts.push({ text: text.slice(done), hit: false })
  return parts
}
