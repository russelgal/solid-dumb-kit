// Движок автоскрытия — вне реактивного контекста: ни корня, ни Solid.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createEdgeWatch, createExitPoint, type EdgeOptions, type EdgeSide, type EdgeWatch } from '../src/edgeCore'

let watch: EdgeWatch | undefined
let shown: boolean | undefined
const page = document.documentElement
const start = (side: EdgeSide = 'bottom', more: Partial<EdgeOptions> = {}) => {
  shown = undefined
  watch = createEdgeWatch({ side: () => side, onChange: (v) => (shown = v), ...more })
  return watch
}
const mouse = (x: number, y: number, type = 'mousemove', buttons = 0) =>
  page.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, buttons, bubbles: type === 'mousemove' }))
const H = () => window.innerHeight
const W = () => window.innerWidth

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  watch?.destroy()
  watch = undefined
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('мышь', () => {
  it.each<[EdgeSide, () => [number, number], () => [number, number]]>([
    ['bottom', () => [300, H() + 20], () => [300, H() - 200]],
    ['top', () => [300, -20], () => [300, 200]],
    ['left', () => [-20, 300], () => [200, 300]],
    ['right', () => [W() + 20, 300], () => [W() - 200, 300]],
  ])('%s: вышла за край — показали и держим, ушла вглубь — спрятали', (side, out, deep) => {
    start(side)
    mouse(...out(), 'mouseleave')
    vi.advanceTimersByTime(200)
    expect(shown).toBe(true)
    vi.advanceTimersByTime(60_000)
    expect(shown).toBe(true)
    mouse(...deep())
    vi.advanceTimersByTime(500)
    expect(shown).toBe(false)
  })

  it('рядом с краем панель стоит, внутри окна у самого края — выезжает', () => {
    start()
    mouse(300, H() - 3)
    vi.advanceTimersByTime(200)
    expect(shown).toBe(true)
    mouse(300, H() - 90)
    vi.advanceTimersByTime(5000)
    expect(shown).toBe(true)
  })

  it('пролёт мимо, выход вбок и зажатая кнопка — не просьба', () => {
    start()
    mouse(300, H() - 3)
    vi.advanceTimersByTime(50)
    mouse(300, 100)
    vi.advanceTimersByTime(1000)
    mouse(-20, 300, 'mouseleave')
    vi.advanceTimersByTime(1000)
    mouse(300, H() + 20, 'mouseleave', 1)
    vi.advanceTimersByTime(1000)
    expect(shown).toBeUndefined()
  })

  it('рывок: событие выхода не дошло до края — достраиваем путь; ушла на окно поверх нашего — нет', () => {
    start()
    mouse(300, H() - 400)
    mouse(300, H() - 220)
    mouse(300, H() - 100, 'mouseleave')
    vi.advanceTimersByTime(200)
    expect(shown).toBe(true)
    watch!.destroy()
    start()
    mouse(300, H() - 310)
    mouse(300, H() - 305)
    mouse(300, H() - 300, 'mouseleave')
    vi.advanceTimersByTime(1000)
    expect(shown).toBeUndefined()
  })

  it('место выхода — на прямой последнего шага', () => {
    const exit = createExitPoint()
    exit.move({ clientX: 100, clientY: 300 })
    exit.move({ clientX: 150, clientY: 400 })
    expect(exit.leave({ clientX: 200, clientY: 500 }, 1000, 600)).toEqual({ clientX: 250, clientY: 600 })
  })

  it('пока занята, не прячется', () => {
    let busy = true
    start('bottom', { busy: () => busy })
    mouse(300, H() + 20, 'mouseleave')
    vi.advanceTimersByTime(200)
    mouse(300, 100)
    vi.advanceTimersByTime(5000)
    expect(shown).toBe(true)
    busy = false
    vi.advanceTimersByTime(500)
    expect(shown).toBe(false)
  })

  it('после destroy молчит', () => {
    start().destroy()
    mouse(300, H() + 20, 'mouseleave')
    vi.advanceTimersByTime(1000)
    expect(shown).toBeUndefined()
  })
})

describe('клавиатура', () => {
  const button = () => {
    const el = document.createElement('div')
    el.innerHTML = '<button></button>'
    document.body.append(el)
    return el
  }
  it('Tab показывает и держит, фокус от мыши или Esc — нет', () => {
    const el = button()
    start().attach(el)
    const focus = (type: string) => el.firstElementChild!.dispatchEvent(new FocusEvent(type, { bubbles: true }))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    focus('focusin')
    expect(shown).toBeUndefined()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))
    focus('focusin')
    expect(shown).toBe(true)
    vi.advanceTimersByTime(5000)
    expect(shown).toBe(true)
    focus('focusout')
    vi.advanceTimersByTime(500)
    expect(shown).toBe(false)
  })
})

describe('без мыши — прокрутка', () => {
  const scroller = () => {
    const el = document.createElement('div')
    document.body.append(el)
    return (top: number) => {
      el.scrollTop = top
      el.dispatchEvent(new Event('scroll'))
    }
  }
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  })

  it('вниз — уходит, вверх — возвращается, дрожание не в счёт, у верха видна', () => {
    const to = scroller()
    start()
    to(100)
    to(108)
    expect(shown).toBeUndefined()
    to(130)
    expect(shown).toBe(false)
    to(124)
    expect(shown).toBe(false)
    to(110)
    expect(shown).toBe(true)
    to(400)
    expect(shown).toBe(false)
    to(0)
    expect(shown).toBe(true)
  })

  it('медленная прокрутка по пикселю копится, занятую не прячет', () => {
    const to = scroller()
    let busy = true
    start('bottom', { busy: () => busy })
    to(100)
    for (let i = 101; i <= 130; i++) to(i)
    expect(shown).toBeUndefined()
    busy = false
    for (let i = 131; i <= 150; i++) to(i)
    expect(shown).toBe(false)
  })

  it('касание досылает мышиные события — панель на них не отвечает', () => {
    const to = scroller()
    start()
    to(100)
    to(200)
    mouse(300, H() - 2)
    vi.advanceTimersByTime(1000)
    expect(shown).toBe(false)
  })
})
