// DumbTable под диагностикой Solid: смена набора строк не гоняет условие «есть строки».
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { attribution } from 'solid-js/attribution'
import { DumbTable, type DumbColumn } from '../src/DumbTable'

type Row = { id: string; name: string }
const COLS: DumbColumn<Row>[] = [{ key: 'name', label: 'Название' }]
const make = (count: number, salt: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${salt}-${i}`, name: `строка ${salt}-${i}` }))

let cleanup: Array<() => void> = []
afterEach(() => {
  cleanup.splice(0).forEach((f) => f())
  vi.restoreAllMocks()
})

/** Таблица под наблюдением: пороги занижены, чтобы находка не зависела от скорости машины */
const watch = () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  cleanup.push(attribution.enable({ log: false, historyLimit: 5000, wastedRecompute: { minRuns: 5, ratio: 0.8, budgetMs: 0, windowMs: 60_000 } }))
  const [rows, setRows] = createSignal(make(3, 0))
  const host = document.createElement('div')
  document.body.append(host)
  cleanup.push(render(() => <DumbTable rows={rows()} columns={COLS} rowId={(r) => r.id} empty={<p>пусто</p>} />, host), () => host.remove())
  flush()
  /** Перезапуски областей `<Show>`: его условие и значение условия */
  const showRuns = () => attribution.history('rerun').filter((r) => r.nodeName === 'condition' || r.nodeName === 'condition value')
  const wasted = () => warn.mock.calls.map((c) => String(c[0])).filter((m) => m.startsWith('[WASTED_RECOMPUTE]') && m.includes('<Show>'))
  return { host, setRows, showRuns, wasted }
}

describe('DumbTable — лишние пересчёты', () => {
  it('строки сменились, таблица не опустела — условие показа не пересчитывается', () => {
    const t = watch()
    const head = t.host.querySelector('thead')
    for (let k = 1; k <= 12; k++) {
      t.setRows(make(3 + (k % 4), k))
      flush()
    }
    expect(t.host.querySelectorAll('tbody tr')).toHaveLength(3)
    expect(t.host.querySelector('tbody td')!.textContent).toBe('строка 12-0')
    expect(t.host.querySelector('thead')).toBe(head)
    expect(t.showRuns()).toEqual([])
    expect(t.wasted()).toEqual([])
  })

  it('опустела и наполнилась — заглушка и таблица сменяют друг друга', () => {
    const t = watch()
    t.setRows([])
    flush()
    expect(t.host.querySelector('table')).toBeNull()
    expect(t.host.textContent).toBe('пусто')
    t.setRows(make(2, 1))
    flush()
    expect(t.host.querySelectorAll('tbody tr')).toHaveLength(2)
    expect(t.host.textContent).not.toContain('пусто')
  })
})
