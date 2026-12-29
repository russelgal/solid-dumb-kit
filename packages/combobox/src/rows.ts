// Строки списка: варианты вперемешку с заголовками групп — и окно по ним,
// когда список длинный. Чистая арифметика, ни DOM, ни фреймворка.
//
// Почему не `createVirtualizer` из shared: он на старте читает `clientHeight`, а
// список открывается с первой буквы — это был бы forced layout прямо на вводе.
// Здесь высота окна известна заранее (потолок списка), и мерить нечего.

import type { ComboboxOption } from './DumbCombobox'

export type Row<T> =
  | { kind: 'group'; key: string; title: string }
  /** `index` — номер среди ВАРИАНТОВ: по нему ходят стрелки */
  | { kind: 'option'; key: string; option: ComboboxOption<T>; index: number; first: boolean }

/** потолок высоты списка, px — он же высота окна для расчёта */
export const LIST_HEIGHT = 320
/**
 * С какого числа строк рисуется окно. Короче — рисуется всё, и строки растут по
 * содержимому (длинный адрес переносится); длиннее — высота строк заявлена, и
 * название обрезается многоточием.
 */
export const WINDOW_FROM = 120

const OVERSCAN = 6

export const heightOf = (row: Row<unknown>): number =>
  row.kind === 'group' ? 32 : row.option.hint ? 48 : 40

/** Группы — по первому появлению, варианты без группы — первыми. */
export function toRows<T>(options: ReadonlyArray<ComboboxOption<T>>): Array<Row<T>> {
  const groups = new Map<string, Array<ComboboxOption<T>>>([['', []]])
  for (const option of options) {
    const title = option.group ?? ''
    const own = groups.get(title)
    if (own) own.push(option)
    else groups.set(title, [option])
  }

  const rows: Array<Row<T>> = []
  let index = 0
  for (const [title, own] of groups) {
    if (title) rows.push({ kind: 'group', key: `g:${title}`, title })
    own.forEach((option, i) => {
      rows.push({ kind: 'option', key: `o:${option.value}`, option, index: index++, first: i === 0 })
    })
  }
  return rows
}

/** где начинается каждая строка; последнее число — высота всего списка */
export function offsetsOf(rows: ReadonlyArray<Row<unknown>>): Float64Array {
  const sums = new Float64Array(rows.length + 1)
  for (let i = 0; i < rows.length; i++) sums[i + 1] = sums[i] + heightOf(rows[i])
  return sums
}

/** последняя строка, начавшаяся не ниже точки */
function rowAt(sums: Float64Array, y: number): number {
  let lo = 0
  let hi = sums.length - 2
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (sums[mid] <= y) lo = mid
    else hi = mid - 1
  }
  return lo
}

export type RowsWindow = { start: number; end: number; before: number; after: number }

/** какие строки рисовать при такой прокрутке и чем заменить остальные */
export function windowOf(sums: Float64Array, scrollTop: number): RowsWindow {
  const count = sums.length - 1
  const start = Math.max(0, rowAt(sums, scrollTop) - OVERSCAN)
  const end = Math.min(count, rowAt(sums, scrollTop + LIST_HEIGHT) + 1 + OVERSCAN)
  return { start, end, before: sums[start], after: sums[count] - sums[end] }
}
