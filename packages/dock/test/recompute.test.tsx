// DumbDock под диагностикой Solid: те же значки, собранные заново, ряд не перерисовывают.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { attribution } from 'solid-js/attribution'
import { DumbDock, type DumbDockGroup, type DumbDockTool } from '../src'

class Seen {
  constructor(private cb: (e: unknown[], self: Seen) => void) {}
  observe() {
    this.cb([{ boundingClientRect: { left: 100, top: window.innerHeight - 64, right: 0, bottom: 0 } }], this)
  }
  disconnect() {}
}

const item = (id: string, more = {}) => ({ id, label: id.toUpperCase(), ...more })
/** Потребитель собирает значки заново на каждое изменение: объекты новые, содержимое прежнее */
const build = (label = 'B'): DumbDockGroup[] => [
  { id: 'pin', accepts: true, items: [item('home', { fixed: true }), item('mail', { pinned: true })] },
  { id: 'sec', label: 'Разделы', items: [item('a'), item('b', { label }), item('c')] },
  { id: 'doc', sortable: false, items: [item('x'), item('y')] },
]
const TOOLS: DumbDockTool[] = [{ id: 'cfg', label: 'Настройки', icon: 'icon-cfg' }]

let cleanup: Array<() => void> = []
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', Seen)
  vi.stubGlobal('requestAnimationFrame', () => 0)
  vi.stubGlobal('cancelAnimationFrame', () => {})
})
afterEach(() => {
  cleanup.splice(0).forEach((f) => f())
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** Док под наблюдением: пороги занижены, чтобы находка не зависела от скорости машины */
const watch = () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  cleanup.push(attribution.enable({ log: false, historyLimit: 5000, wastedRecompute: { minRuns: 5, ratio: 0.8, budgetMs: 0, windowMs: 60_000 } }))
  const [groups, setGroups] = createSignal(build())
  const [active, setActive] = createSignal('a')
  const host = document.createElement('div')
  document.body.append(host)
  cleanup.push(render(() => <DumbDock groups={groups()} active={active()} tools={TOOLS} room={2000} zoom={1} />, host), () => host.remove())
  flush()
  const nodes = () => [...host.querySelectorAll<HTMLElement>('.dumb-dock > [data-dock]')]
  /** Перезапуски ниже ряда: список, ветки записей и привязки к DOM. Мемо самого дока — заслон, они не в счёт */
  const below = () => [...new Set(attribution.history('rerun').filter((r) => !GATES.includes(r.nodeName)).map((r) => `${r.nodeKind} ${r.nodeName}`))]
  /** Перезапуски, причина которых — запись в сигнал записи ряда: так `<For>` сообщает о новом объекте под тем же ключом */
  const entryRuns = () => attribution.history('rerun').filter((r) => r.causes.some((c) => c.kind === 'write' && c.name === 'signal')).length
  const wasted = () => warn.mock.calls.map((c) => String(c[0])).filter((m) => m.startsWith('[WASTED_RECOMPUTE]') && m.includes('<For>'))
  return { host, setGroups, setActive, nodes, below, entryRuns, wasted }
}
/** Мемо дока, читающие `groups` напрямую: на новый массив они обязаны ответить, но дальше изменение не пускают */
const GATES = ['byGroup', 'size', 'view', 'visible', 'hidden', 'entries']

describe('DumbDock — лишние пересчёты', () => {
  it('значки собраны заново без изменений — ряд не пересчитывается', () => {
    const d = watch()
    const before = d.nodes()
    for (let k = 0; k < 12; k++) {
      d.setGroups(build())
      flush()
    }
    expect(d.nodes()).toEqual(before)
    expect(d.below()).toEqual([])
    expect(d.wasted()).toEqual([])
  })

  it('сменился один значок — обновляется он, остальные узлы те же', () => {
    const d = watch()
    const before = d.nodes()
    d.setGroups(build('Б'))
    flush()
    expect(d.nodes()).toEqual(before)
    expect(d.host.querySelector('[data-id="b"] button')!.getAttribute('aria-label')).toBe('Б')
    expect(d.host.querySelector('[data-id="a"] button')!.getAttribute('aria-label')).toBe('A')
  })

  it('сменился активный — метка переезжает, записи ряда прежние', () => {
    const d = watch()
    for (let k = 1; k <= 12; k++) {
      d.setActive(k % 2 ? 'b' : 'a')
      flush()
    }
    expect(d.host.querySelector('[data-active]')!.getAttribute('data-id')).toBe('a')
    // Значки сверяют себя с активным сами; список ряда и ветки записей при этом не трогаются
    expect(d.below()).not.toContain('memo <For>')
    expect(d.entryRuns()).toBe(0)
  })
})
