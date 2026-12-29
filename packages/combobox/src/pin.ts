// Запасная привязка списка к полю — для Safari до 26, где нет anchor positioning.
//
// Место поля отдаёт IntersectionObserver: `boundingClientRect` и границы экрана
// посчитаны браузером вместе с кадром, forced layout не бывает. Наблюдатель
// отвечает следующим кадром — до ответа список невидим, иначе он мелькнул бы в
// углу экрана.

import { LIST_HEIGHT } from './rows'

/** зазор до поля и отступ от края экрана, px */
const GAP = 4
const EDGE = 8
/** уже этого список не бывает (то же число — в стилях) */
const MIN_WIDTH = 256

export const hasAnchors = () =>
  typeof CSS !== 'undefined' &&
  !!CSS.supports?.('position-area', 'bottom span-right') &&
  CSS.supports('width', 'anchor-size(width)')

export function pinToField(field: Element, panel: HTMLElement): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {}
  let observer: IntersectionObserver | undefined
  let frame = 0
  panel.style.visibility = 'hidden'

  const place = (entry: IntersectionObserverEntry) => {
    const at = entry.boundingClientRect
    const screenW = entry.rootBounds?.width ?? window.innerWidth
    const screenH = entry.rootBounds?.height ?? window.innerHeight
    const below = screenH - at.bottom - GAP - EDGE
    const above = at.top - GAP - EDGE
    const up = below < LIST_HEIGHT && above > below
    const width = Math.min(Math.max(at.width, MIN_WIDTH), screenW - EDGE * 2)

    Object.assign(panel.style, {
      width: `${width}px`,
      left: `${Math.max(EDGE, Math.min(at.left, screenW - width - EDGE))}px`,
      top: up ? 'auto' : `${at.bottom + GAP}px`,
      bottom: up ? `${screenH - at.top + GAP}px` : 'auto',
      maxHeight: `${Math.min(LIST_HEIGHT, up ? above : below)}px`,
      visibility: '',
    })
  }

  /** свежий замер: наблюдатель заново отвечает на каждый `observe` */
  const look = () => {
    observer?.disconnect()
    observer = new IntersectionObserver((entries) => place(entries[entries.length - 1]))
    observer.observe(field)
  }
  /** уехала страница — список едет за полем; прокрутка самого списка не в счёт */
  const follow = (event: Event) => {
    if (frame || (event.target instanceof Node && panel.contains(event.target))) return
    frame = requestAnimationFrame(() => {
      frame = 0
      look()
    })
  }

  look()
  window.addEventListener('scroll', follow, { capture: true, passive: true })
  window.addEventListener('resize', follow)
  return () => {
    observer?.disconnect()
    if (frame) cancelAnimationFrame(frame)
    window.removeEventListener('scroll', follow, { capture: true })
    window.removeEventListener('resize', follow)
  }
}
