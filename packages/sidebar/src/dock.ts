// Режим дока: свёрнутое меню не раскрывается, подразделы показывает окошком сбоку.
import { createContext } from 'solid-js'

export type DumbSidebarDock = {
  /** меню свёрнуто и работает доком */
  on: () => boolean
  /** чьё окошко открыто */
  opened: () => string | null
  /** открыть через паузу или сразу, если соседнее уже открыто */
  enter: (id: string) => void
  /** закрыть через паузу: курсор успевает дойти до окошка */
  leave: () => void
  /** открыто сразу за соседним: проявлять не нужно */
  warm: () => boolean
  /** открыть или закрыть сейчас же */
  show: (id: string | null) => void
}

export const DockContext = createContext<DumbSidebarDock | null>(null)
/** Список внутри группы: в окошке он плиткой, и перестановка столбиком там не работает */
export const InGroupContext = createContext(false)

const OPEN_MS = 90
/** Соседнее — почти сразу, но проезд курсора через значок окошко не дёргает */
const NEXT_MS = 50
const CLOSE_MS = 140
/** Столько меню остаётся «разогретым»: следующее окошко встаёт готовым, без проявления */
const WARM_MS = 400

/** Очередь показа: одно окошко на всё меню */
export function dockTimer(opened: () => string | null, set: (id: string | null) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let touched = -WARM_MS
  let warm = false
  const show = (id: string | null) => {
    clearTimeout(timer)
    warm = opened() !== null || performance.now() - touched < WARM_MS
    touched = performance.now()
    set(id)
  }
  const later = (id: string | null, ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => show(id), ms)
  }
  return {
    show,
    warm: () => warm,
    /** курсор перешёл на другой значок */
    touch: () => { touched = performance.now() },
    enter: (id: string) => {
      if (opened() === id) clearTimeout(timer)
      else later(id, opened() === null ? OPEN_MS : NEXT_MS)
    },
    leave: () => later(null, CLOSE_MS),
    stop: () => clearTimeout(timer),
  }
}

/**
 * Подпись у значка и рост значка под курсором. Узел подписи один на меню, место ему даёт якорь —
 * строка с атрибутом `data-dumb-tip`; сигналов нет, меню на движение мыши не пересчитывается.
 * Между соседними значками подпись не прячется, а переезжает; пока открыто окошко, её нет
 */
export function dockTip(tip: () => HTMLElement | undefined, touch: () => void) {
  let row: Element | null = null
  let busy = false
  let since = -WARM_MS
  const mark = (next: Element | null) => {
    const item = row?.closest('li')
    for (const near of [item?.previousElementSibling, item?.nextElementSibling]) near?.removeAttribute('data-dumb-near')
    row?.removeAttribute('data-dumb-tip')
    row = next
    row?.setAttribute('data-dumb-tip', '')
    const now = row?.closest('li')
    for (const near of [now?.previousElementSibling, now?.nextElementSibling]) near?.setAttribute('data-dumb-near', '')
  }
  /** привести подпись к строке под курсором */
  const sync = () => {
    const box = tip()
    if (!box) return
    // У группы вместо подписи окошко, название — в нём
    const text = !busy && row && !row.classList.contains('dumb-side-head') ? row.querySelector('.dumb-side-label')?.textContent : ''
    const shown = box.matches(':popover-open')
    if (text) {
      box.textContent = text
      if (!shown) box.showPopover?.()
    } else if (shown) box.hidePopover()
  }
  const hide = () => {
    mark(null)
    sync()
  }
  const point = (target: EventTarget | null) => {
    const el = target as Element | null
    const next = el?.closest('.dumb-side-panel') ? null : (el?.closest('.dumb-side-row') ?? null)
    if (next === row) return
    // Курсор ведут вдоль рейки, а не остановились на значке: следующее окошко проявлять незачем
    const now = performance.now()
    if (row && next && now - since < WARM_MS) touch()
    since = now
    mark(next)
    sync()
  }
  /** окошко открылось или закрылось */
  const cover = (open: boolean) => {
    busy = open
    sync()
  }
  return { point, hide, cover }
}
