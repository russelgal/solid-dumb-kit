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
  /** открыть или закрыть сейчас же */
  show: (id: string | null) => void
}

export const DockContext = createContext<DumbSidebarDock | null>(null)
/** Список внутри группы: в окошке он плиткой, и перестановка столбиком там не работает */
export const InGroupContext = createContext(false)

const OPEN_MS = 90
const CLOSE_MS = 180

/** Очередь показа: одно окошко на всё меню */
export function dockTimer(opened: () => string | null, set: (id: string | null) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const show = (id: string | null) => {
    clearTimeout(timer)
    set(id)
  }
  const later = (id: string | null, ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => set(id), ms)
  }
  return {
    show,
    enter: (id: string) => (opened() === null ? later(id, OPEN_MS) : show(id)),
    leave: () => later(null, CLOSE_MS),
    stop: () => clearTimeout(timer),
  }
}

/**
 * Подпись у значка и рост значка под курсором. Узел подписи один на меню, место ему даёт якорь —
 * строка с атрибутом `data-dumb-tip`; сигналов нет, меню на движение мыши не пересчитывается
 */
export function dockTip(tip: () => HTMLElement | undefined) {
  let row: Element | null = null
  const mark = (next: Element | null) => {
    const item = row?.closest('li')
    for (const near of [item?.previousElementSibling, item?.nextElementSibling]) near?.removeAttribute('data-dumb-near')
    row?.removeAttribute('data-dumb-tip')
    row = next
    row?.setAttribute('data-dumb-tip', '')
    const now = row?.closest('li')
    for (const near of [now?.previousElementSibling, now?.nextElementSibling]) near?.setAttribute('data-dumb-near', '')
  }
  const hide = () => {
    mark(null)
    const box = tip()
    if (box?.matches(':popover-open')) box.hidePopover()
  }
  const point = (target: EventTarget | null) => {
    const el = target as Element | null
    const next = el?.closest('.dumb-side-panel') ? null : (el?.closest('.dumb-side-row') ?? null)
    if (next === row) return
    hide()
    mark(next)
    const box = tip()
    // У группы вместо подписи окошко, название — в нём
    if (!box || !next || next.classList.contains('dumb-side-head')) return
    box.textContent = next.querySelector('.dumb-side-label')?.textContent ?? ''
    if (box.textContent) box.showPopover?.()
  }
  return { point, hide }
}
