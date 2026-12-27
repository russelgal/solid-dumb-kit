import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { DumbDock, type DumbDockGroup, type DumbDockProps } from '../src'

let dispose: (() => void) | undefined
const host = document.createElement('div')
document.body.append(host)

/** Док стоит у нижнего края с x = 100: место отдаёт наблюдатель, как в браузере */
class Seen {
  constructor(private cb: (e: unknown[], self: Seen) => void) {}
  observe() {
    this.cb([{ boundingClientRect: { left: 100, top: window.innerHeight - 64, right: 0, bottom: 0 } }], this)
  }
  disconnect() {}
}
let frames: FrameRequestCallback[] = []
const settle = () => {
  let time = performance.now()
  for (let i = 0; i < 200 && frames.length; i++) frames.splice(0).forEach((f) => f((time += 40)))
  flush()
}
beforeEach(() => {
  frames = []
  vi.stubGlobal('IntersectionObserver', Seen)
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f))
  vi.stubGlobal('cancelAnimationFrame', () => {})
})
afterEach(async () => {
  dispose?.()
  dispose = undefined
  vi.unstubAllGlobals()
  vi.useRealTimers()
  // Щелчок после перетаскивания глушится до следующей задачи
  await new Promise((done) => setTimeout(done))
})

const item = (id: string, more = {}) => ({ id, label: id.toUpperCase(), ...more })
const GROUPS: DumbDockGroup[] = [
  { id: 'pin', accepts: true, items: [item('home', { fixed: true }), item('mail', { pinned: true })] },
  { id: 'sec', items: [item('a'), item('b'), item('c')] },
  { id: 'doc', sortable: false, items: [item('x'), item('y')] },
]
const spies = () => ({ onMove: vi.fn(), onClose: vi.fn(), onUnpin: vi.fn(), onOpen: vi.fn(), onDrag: vi.fn() })
const mount = (props: Partial<DumbDockProps> = {}) => {
  dispose = render(() => <DumbDock groups={GROUPS} room={2000} zoom={1} {...props} />, host)
  flush()
}
const tile = (id: string) => host.querySelector<HTMLElement>(`[data-id="${id}"]`)!
const row = () => [...host.querySelectorAll<HTMLElement>('.dumb-dock > [data-dock]')].map((e) => (e.dataset.dock === 'sep' ? '|' : e.dataset.id)).join(' ')
const pointer = (el: Element, type: string, x: number, y = window.innerHeight - 30, buttons = 1) =>
  el.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, buttons, button: 0, pointerId: 1, isPrimary: true, pointerType: 'mouse', bubbles: true }))
/** Середина в покое: значок 48, промежуток и поле 8, черта 9 */
const X = { mail: 100 + 8 + 56 + 24, a: 0, b: 0, c: 0 }
X.a = X.mail + 24 + 8 + 9 + 8 + 24
X.b = X.a + 56
X.c = X.b + 56
const drag = (id: keyof typeof X, x: number, y?: number) => {
  pointer(tile(id), 'pointerdown', X[id])
  pointer(document.documentElement, 'pointermove', x, y)
  settle()
}

describe('перетаскивание', () => {
  it('соседи расступаются, отпустили — новый порядок группы', () => {
    const on = spies()
    mount(on)
    expect(row()).toBe('home mail | a b c | x y')
    drag('a', X.c)
    expect(tile('a').hasAttribute('data-held')).toBe(true)
    expect(tile('b').style.transform).toBe('translate(-56.00px, 0.00px)')
    expect(on.onDrag).toHaveBeenLastCalledWith('a')
    pointer(document.documentElement, 'pointerup', X.c)
    expect(on.onMove).toHaveBeenCalledWith({ id: 'a', from: 'sec', to: 'sec', order: ['b', 'c', 'a'] })
    expect(on.onDrag).toHaveBeenLastCalledWith(null)
  })

  it('в принимающую группу — закрепили, за неподвижный не встаёт', () => {
    const on = spies()
    mount(on)
    drag('b', 0)
    pointer(document.documentElement, 'pointerup', 0)
    expect(on.onMove).toHaveBeenCalledWith({ id: 'b', from: 'sec', to: 'pin', order: ['home', 'b', 'mail'] })
  })

  it('вытащили — закрыли, закреплённый — открепили; Esc и возврат — ничего', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const on = spies()
    mount({ ...on, animate: false })
    drag('b', X.b, 300)
    expect(tile('b').hasAttribute('data-out')).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    pointer(document.documentElement, 'pointerup', X.b, 300)
    expect(on.onClose).not.toHaveBeenCalled()
    drag('b', X.b, 300)
    pointer(document.documentElement, 'pointerup', X.b, 300)
    expect(on.onClose).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }))
    vi.advanceTimersByTime(600)
    drag('mail', X.mail, 300)
    pointer(document.documentElement, 'pointerup', X.mail, 300)
    expect(on.onUnpin).toHaveBeenCalledWith(expect.objectContaining({ id: 'mail' }))
    expect(on.onMove).not.toHaveBeenCalled()
    vi.advanceTimersByTime(600)
  })

  it('короткий сдвиг — щелчок, а не перетаскивание', () => {
    const on = spies()
    mount(on)
    drag('a', X.a + 3)
    expect(on.onDrag).not.toHaveBeenCalled()
    pointer(document.documentElement, 'pointerup', X.a + 3)
    tile('a').querySelector<HTMLElement>('.dumb-dock-face')!.click()
    expect(on.onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }), expect.anything())
  })
})

describe('долгое нажатие', () => {
  const click = (id: string) => tile(id).querySelector<HTMLElement>('.dumb-dock-face')!.click()
  const press = (id: 'a' | 'b', ms: number, move = 0) => {
    pointer(tile(id), 'pointerdown', X[id])
    if (move) pointer(document.documentElement, 'pointermove', X[id] + move)
    vi.advanceTimersByTime(ms)
  }
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) })

  it('забрали — ни щелчка, ни перетаскивания; следующий щелчок обычный', () => {
    const on = { ...spies(), onLongPress: vi.fn(() => true) }
    mount(on)
    press('a', 500)
    expect(on.onLongPress).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }), expect.anything())
    pointer(document.documentElement, 'pointermove', X.c)
    settle()
    expect(on.onDrag).not.toHaveBeenCalled()
    pointer(document.documentElement, 'pointerup', X.c)
    click('a')
    expect(on.onOpen).not.toHaveBeenCalled()
    // Меню приложения внутри дока отпускание выбирает само
    const chosen = vi.fn()
    const menu = document.createElement('button')
    menu.dataset.dockNodrag = ''
    menu.onclick = chosen
    tile('a').append(menu)
    menu.click()
    menu.remove()
    expect(chosen).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    press('a', 50)
    pointer(document.documentElement, 'pointerup', X.a)
    click('a')
    expect(on.onOpen).toHaveBeenCalledTimes(1)
  })

  it('не забрали — щелчок остаётся; сдвинули или отпустили раньше — не долгое', () => {
    const on = { ...spies(), onLongPress: vi.fn() }
    mount(on)
    press('a', 500)
    pointer(document.documentElement, 'pointerup', X.a)
    click('a')
    expect(on.onOpen).toHaveBeenCalledTimes(1)
    press('b', 100)
    pointer(document.documentElement, 'pointerup', X.b)
    vi.advanceTimersByTime(500)
    press('b', 500, 20)
    pointer(document.documentElement, 'pointerup', X.b)
    expect(on.onLongPress).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
  })
})

describe('рост под мышью', () => {
  const scale = (id: string) => (tile(id).children[1] as HTMLElement).style.transform
  it('still: hold — замирает как есть и опадает, когда отпустили; true — опадает сразу', () => {
    const [still, setStill] = createSignal<boolean | 'hold'>(false)
    dispose = render(() => <DumbDock groups={GROUPS} room={2000} zoom={1.6} still={still()} />, host)
    flush()
    pointer(document.documentElement, 'pointermove', X.b, undefined, 0)
    settle()
    const grown = scale('b')
    expect(grown).toMatch(/^scale\(1\.[56]/)
    setStill('hold')
    flush()
    pointer(document.documentElement, 'pointermove', X.b, 100, 0)
    settle()
    expect(scale('b')).toBe(grown)
    setStill(false)
    flush()
    settle()
    expect(scale('b')).toBe('')
    pointer(document.documentElement, 'pointermove', X.b, undefined, 0)
    settle()
    setStill(true)
    flush()
    settle()
    expect(scale('b')).toBe('')
  })
})

describe('без мыши и вид', () => {
  const key = (id: string, k: string, altKey = false) =>
    tile(id).querySelector('.dumb-dock-face')!.dispatchEvent(new KeyboardEvent('keydown', { key: k, altKey, bubbles: true, cancelable: true }))

  it('Alt+стрелки двигают в пределах правил, Delete закрывает', () => {
    const on = spies()
    mount(on)
    key('a', 'ArrowRight', true)
    expect(on.onMove).toHaveBeenCalledWith({ id: 'a', from: 'sec', to: 'sec', order: ['b', 'a', 'c'] })
    on.onMove.mockClear()
    key('x', 'ArrowRight', true)
    key('home', 'ArrowRight', true)
    expect(on.onMove).not.toHaveBeenCalled()
    key('x', 'Delete')
    key('home', 'Delete')
    expect(on.onClose.mock.calls.map(([i]) => i.id)).toEqual(['x'])
  })

  it('крестик есть у закрываемых; щелчок по нему не открывает', () => {
    const on = spies()
    mount(on)
    expect(tile('mail').querySelector('.dumb-dock-close')).toBeNull()
    tile('a').querySelector<HTMLElement>('.dumb-dock-close')!.click()
    expect(on.onClose).toHaveBeenCalledTimes(1)
    expect(on.onOpen).not.toHaveBeenCalled()
  })

  it('мало места — «+N», открытое сейчас остаётся; открыли другое — меняются', () => {
    const [active, setActive] = createSignal('c')
    dispose = render(() => <DumbDock groups={GROUPS} room={380} zoom={1} active={active()} />, host)
    flush()
    expect(tile('c')).toBeTruthy()
    expect(row()).toContain('#more')
    expect(host.querySelector('[popover]')!.textContent).toContain('B')
    setActive('b')
    flush()
    expect(tile('b').getAttribute('aria-current')).toBe('page')
  })

  it('«ещё» берёт место, только когда без неё не влезло: «+1» не бывает; своя — по moreWhen', () => {
    const [room, setRoom] = createSignal(0)
    const groups = [{ id: 'g', items: ['a', 'b', 'c', 'd'].map((id) => item(id)) }]
    // Четыре значка: 4 × 56, поле 8, черта группы 17
    const full = 4 * 56 + 8 + 17
    setRoom(full)
    flush()
    dispose = render(() => <DumbDock groups={groups} zoom={1} room={() => room()} moreWhen="hidden" more={(hidden) => <b>{hidden().length}</b>} />, host)
    flush()
    expect(row()).toBe('a b c d')
    setRoom(full - 1)
    flush()
    expect(row()).toBe('a b | #more')
    expect(host.querySelector('b')!.textContent).toBe('2')
  })

  it('minSize — сначала ужимаются все, и только потом «ещё»', () => {
    const [room, setRoom] = createSignal(4 * 56 + 8 + 17)
    const groups = [{ id: 'g', items: ['a', 'b', 'c', 'd'].map((id) => item(id)) }]
    dispose = render(() => <DumbDock groups={groups} zoom={1} room={() => room()} minSize={30} />, host)
    flush()
    const size = () => host.querySelector<HTMLElement>('.dumb-dock')!.style.getPropertyValue('--dumb-dock-size')
    expect([size(), row()]).toEqual(['48px', 'a b c d'])
    setRoom(4 * 40 + 8 + 17)
    flush()
    expect([size(), row()]).toEqual(['32px', 'a b c d'])
    setRoom(4 * 30 + 8 + 17)
    flush()
    expect(size()).toBe('30px')
    expect(row()).toContain('#more')
  })

  it('сменили край — место считается по высоте окна', () => {
    vi.stubGlobal('innerWidth', 4000)
    vi.stubGlobal('innerHeight', 500)
    const [side, setSide] = createSignal<'bottom' | 'left'>('bottom')
    dispose = render(() => <DumbDock groups={GROUPS} zoom={1} side={side()} />, host)
    flush()
    expect(row()).not.toContain('#more')
    setSide('left')
    flush()
    expect(row()).toContain('#more')
  })

  it('плашки: название видно; compactPinned — у закреплённой один значок', () => {
    const groups = [{ id: 'g', items: [item('a', { icon: 'i' }), item('m', { icon: 'i', pinned: true })] }]
    const [compact, setCompact] = createSignal(false)
    dispose = render(() => <DumbDock groups={groups} view="labels" room={2000} compactPinned={compact()} />, host)
    flush()
    expect(tile('m').querySelector('.dumb-dock-face')!.textContent).toBe('M')
    setCompact(true)
    flush()
    expect(tile('a').querySelector('.dumb-dock-face')!.textContent).toBe('A')
    expect(tile('m').querySelector('.dumb-dock-face')!.textContent).toBe('')
    expect(tile('m').querySelector('.dumb-dock-face')!.getAttribute('aria-label')).toBe('M')
  })
})
