// Перестановка пунктов: сам жест живёт в @solid-dumb-kit/sortable, здесь — связка с меню.
// Высоту строк happy-dom не считает, поэтому снимок отдаёт мок: строки по 40 px подряд.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { DUMB_SIDE_ROW, DumbSidebar, DumbSidebarFace, DumbSidebarGroup, DumbSidebarItems } from '../src'

const ROW = 40
type Item = { id: string; label: string; children?: Item[] }
const ITEMS: Item[] = ['a', 'b', 'c'].map((id) => ({ id, label: id.toUpperCase() }))

class Rows {
  private seen: Element[] = []
  constructor(private cb: (entries: unknown[]) => void) {}
  observe(el: Element) {
    this.seen.push(el)
    if (this.seen.length > 1) return
    queueMicrotask(() =>
      this.cb(
        this.seen.map((target, i) => ({
          target,
          boundingClientRect: { left: 0, top: i * ROW, width: 200, height: ROW, right: 200, bottom: (i + 1) * ROW },
        })),
      ),
    )
  }
  disconnect() {}
}

let dispose: (() => void) | undefined
let clock = 0
const host = document.createElement('div')
document.body.append(host)
const warn = vi.spyOn(console, 'warn')
const error = vi.spyOn(console, 'error')
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IntersectionObserver', Rows)
  // Без анимации приземления: бросок доходит до onMove сразу
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  clock = 0
  warn.mockClear()
  error.mockClear()
})
afterEach(() => {
  dispose?.()
  dispose = undefined
  vi.unstubAllGlobals()
  vi.useRealTimers()
  expect([...warn.mock.calls, ...error.mock.calls]).toEqual([])
})

const row = (id: string) => host.querySelector<HTMLElement>(`[data-row="${id}"]`)!
const order = () => [...host.querySelectorAll<HTMLElement>('[data-row]')].map((el) => el.dataset.row)

/** Время события ставим сами: гашение щелчка считает удержание по timeStamp */
function fire(target: EventTarget, type: string, y: number, more: { pointerType?: string; detail?: number } = {}) {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: 10, clientY: y, detail: more.detail ?? 1 })
  Object.defineProperties(e, {
    pointerId: { value: 1 },
    pointerType: { value: more.pointerType ?? 'mouse' },
    timeStamp: { value: clock },
  })
  target.dispatchEvent(e)
  flush()
  return e
}
const hold = async (ms: number) => {
  clock += ms
  await vi.advanceTimersByTimeAsync(ms)
}
/** Взять строку, подержать, увести, отпустить; щелчок браузер шлёт следом */
async function drag(id: string, fromY: number, toY: number, ms = 300, pointerType = 'mouse') {
  fire(row(id), 'pointerdown', fromY, { pointerType })
  await hold(ms)
  fire(window, 'pointermove', toY, { pointerType })
  await hold(100)
  fire(window, 'pointerup', toY, { pointerType })
  const click = fire(row(id), 'click', toY)
  await hold(300)
  flush()
  return click
}

function mount(start: Item[], movable = true) {
  const [items, setItems] = createSignal(start)
  const onMove = vi.fn((from: number, to: number) => {
    setItems((was) => {
      const next = [...was]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    })
  })
  const onInner = vi.fn()
  const onClick = vi.fn()
  const [open, setOpen] = createSignal(true)
  const Leaf = (p: { item: Item; press: (e: PointerEvent) => void }) => (
    <button type="button" class={DUMB_SIDE_ROW} data-row={p.item.id} draggable="false" onPointerDown={(e) => p.press(e)} onClick={() => onClick(p.item.id)}>
      <DumbSidebarFace icon="icon-box" label={p.item.label} />
    </button>
  )
  dispose = render(
    () => (
      <DumbSidebar>
        <DumbSidebarItems items={items()} onMove={movable ? onMove : undefined}>
          {(item, { press }) =>
            item().children ? (
              <DumbSidebarGroup icon="icon-box" label={item().label} open={open()} onToggle={setOpen} onPress={press}>
                <DumbSidebarItems items={item().children!} onMove={onInner}>
                  {(child, inner) => <Leaf item={child()} press={inner.press} />}
                </DumbSidebarItems>
              </DumbSidebarGroup>
            ) : (
              <Leaf item={item()} press={press} />
            )
          }
        </DumbSidebarItems>
      </DumbSidebar>
    ),
    host,
  )
  flush()
  return { onMove, onInner, onClick, setItems, open }
}

describe('DumbSidebarItems', () => {
  it('бросок зовёт onMove с местами, щелчок после него погашен, строки те же', async () => {
    const { onMove, onClick } = mount(ITEMS)
    const a = row('a')
    const click = await drag('a', 20, 110)
    expect(onMove).toHaveBeenCalledExactlyOnceWith(0, 2)
    expect(order()).toEqual(['b', 'c', 'a'])
    expect(row('a')).toBe(a)
    expect(click.defaultPrevented).toBe(true)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('обычный щелчок проходит; медленный без сдвига и нажатие с клавиатуры — тоже', async () => {
    const { onMove, onClick } = mount(ITEMS)
    fire(row('b'), 'pointerdown', 60)
    await hold(80)
    fire(window, 'pointerup', 60)
    fire(row('b'), 'click', 60)
    expect(onClick).toHaveBeenCalledTimes(1)
    fire(row('b'), 'pointerdown', 60)
    await hold(600)
    fire(window, 'pointerup', 62)
    fire(row('b'), 'click', 62)
    expect(onClick).toHaveBeenCalledTimes(2)
    fire(row('b'), 'pointerdown', 60)
    await hold(600)
    fire(row('b'), 'click', 0, { detail: 0 })
    expect(onClick).toHaveBeenCalledTimes(3)
    expect(onMove).not.toHaveBeenCalled()
  })

  it('раньше 300 мс и пальцем пункт не берётся', async () => {
    const { onMove } = mount(ITEMS)
    await drag('a', 20, 110, 250)
    await drag('a', 20, 110, 600, 'touch')
    expect(onMove).not.toHaveBeenCalled()
  })

  it('без onMove перестановки нет, и щелчок со сдвигом не гасится', async () => {
    const { onMove, onClick } = mount(ITEMS, false)
    await drag('a', 20, 110)
    expect(onMove).not.toHaveBeenCalled()
    expect(onClick).toHaveBeenCalledExactlyOnceWith('a')
  })

  it('вложенный список переставляется сам в себе, внешний не трогает', async () => {
    const { onMove, onInner } = mount([{ id: 'g', label: 'Группа', children: ITEMS }, { id: 'z', label: 'Z' }])
    await drag('a', 20, 70)
    expect(onInner).toHaveBeenCalledExactlyOnceWith(0, 1)
    expect(onMove).not.toHaveBeenCalled()
  })

  it('группу тащат за заголовок: строка не пересоздаётся, бросок её не сворачивает', async () => {
    const { onMove, open } = mount([{ id: 'g', label: 'Группа', children: ITEMS }, { id: 'z', label: 'Z' }])
    const head = host.querySelector<HTMLElement>('.dumb-side-head')!
    head.dataset.row = 'g'
    await drag('g', 20, 75)
    expect(onMove).toHaveBeenCalledExactlyOnceWith(0, 1)
    expect(open()).toBe(true)
    expect(host.querySelector('.dumb-side-head')).toBe(head)
    expect(order()).toEqual(['z', 'g', 'a', 'b', 'c'])
  })
})
