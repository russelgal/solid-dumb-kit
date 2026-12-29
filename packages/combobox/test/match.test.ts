// Поиск, подсветка и окно длинного списка — чистая арифметика.
import { describe, expect, it } from 'vitest'
import { highlightParts, matchOptions } from '../src/match'
import { LIST_HEIGHT, offsetsOf, toRows, windowOf } from '../src/rows'

const options = (...labels: Array<string>) => labels.map((label) => ({ label }))
const found = (labels: Array<string>, query: string) =>
  matchOptions(options(...labels), query).map((o) => o.label)

describe('matchOptions', () => {
  it('начало названия — первым, потом начало слова, потом середина', () => {
    expect(found(['Кауфа', 'Село Уфа', 'Уфа', 'Омск'], 'уфа')).toEqual(['Уфа', 'Село Уфа', 'Кауфа'])
  })
  it('без регистра, «ё» = «е», слова в любом порядке', () => {
    expect(found(['Орёл', 'Омск'], 'ОРЕЛ')).toEqual(['Орёл'])
    expect(found(['Орел'], 'орёл')).toEqual(['Орел'])
    expect(found(['Петрова Анна', 'Анна Сидорова'], 'анна пет')).toEqual(['Петрова Анна'])
  })
  it('ищет и по подписи; пустой запрос отдаёт всё тем же массивом', () => {
    const list = [{ label: 'Уфа', hint: 'Екатеринбург, +5' }, { label: 'Омск' }]
    expect(matchOptions(list, 'екат')).toEqual([list[0]])
    expect(matchOptions(list, '  ')).toBe(list)
  })
})

describe('highlightParts', () => {
  const marked = (text: string, query: string) =>
    highlightParts(text, query).map((p) => (p.hit ? `[${p.text}]` : p.text)).join('')
  it('подсвечивает набранное, сохраняя исходные буквы', () => {
    expect(marked('Орёл', 'оре')).toBe('[Орё]л')
    expect(marked('Петрова Анна', 'анна пет')).toBe('[Пет]рова [Анна]')
  })
  it('накрывающие друг друга слова не двоят текст; не нашлось — строка целиком', () => {
    expect(marked('Анна', 'ан анна').replace(/[[\]]/g, '')).toBe('Анна')
    expect(marked('Омск', 'уфа')).toBe('Омск')
  })
  it('разметка в названии остаётся текстом', () => {
    expect(highlightParts('<b>x</b>', 'x').map((p) => p.text).join('')).toBe('<b>x</b>')
  })
})

describe('окно', () => {
  const many = Array.from({ length: 5000 }, (_, i) => ({
    value: String(i), label: `Строка ${i}`, item: i, group: i < 2500 ? 'А' : 'Б', hint: i % 2 ? 'подпись' : undefined,
  }))
  it('рисует десятки строк из тысяч, а распорки дают ту же высоту', () => {
    const rows = toRows(many)
    const sums = offsetsOf(rows)
    const total = sums[rows.length]
    for (const top of [0, 5000, total / 2, total - LIST_HEIGHT]) {
      const w = windowOf(sums, top)
      expect(w.end - w.start).toBeLessThan(30)
      expect(w.before).toBeLessThanOrEqual(top)
      expect(total - w.after).toBeGreaterThanOrEqual(Math.min(total, top + LIST_HEIGHT))
      expect(w.before + (sums[w.end] - sums[w.start]) + w.after).toBeCloseTo(total)
    }
  })
  it('группы — по первому появлению, даже если варианты вперемешку', () => {
    const rows = toRows([
      { value: '1', label: 'a', group: 'X', item: 0 }, { value: '2', label: 'b', item: 0 },
      { value: '3', label: 'c', group: 'Y', item: 0 }, { value: '4', label: 'd', group: 'X', item: 0 },
    ])
    expect(rows.map((r) => (r.kind === 'group' ? r.title : r.option.value))).toEqual(['2', 'X', '1', '4', 'Y', '3'])
  })
})
