// Автоскрытие панели у края окна — движок, без фреймворка.
//
// Мышь упёрлась в край — панель показать. Окно не на весь экран, упереться не во
// что, поэтому выход мыши ЗА этот край считается тоже: рывок вниз пролетает
// последние пиксели окна за один кадр, и ловить только «мышь у края» значит
// срабатывать через раз.
//
// Прячет панель не таймер, а уход мыши ВГЛУБЬ страницы: пока мышь за окном или
// рядом с краем, панель стоит. Иначе она закрывается из-под руки у того, кто
// проскочил её и возвращается.
//
// Мыши нет (телефон, планшет) — панель слушает прокрутку, как панели мобильного
// Safari: листают вниз, читают — уходит, повернули вверх — возвращается. Начинает
// она видимой: край, к которому надо подвести мышь, пальцем не нащупать.
//
// Layout не читаем вовсе: место мыши приходит в событии, размер окна снят один
// раз и обновляется по `resize` (`innerHeight` на каждое движение форсил бы его).

export type EdgeSide = 'top' | 'bottom' | 'left' | 'right'

export type EdgeOptions = {
  side: () => EdgeSide
  /** показать или спрятать */
  onChange: (shown: boolean) => void
  /** не прятать и без мыши: открыто меню, тащат плашку */
  busy?: () => boolean
  /** дальше стольких px от края мышь «ушла вглубь» */
  deep?: () => number | undefined
  /** сколько мышь держится у края до показа, мс: пролёт мимо — не просьба */
  showDelay?: () => number | undefined
  /** через сколько после ухода прятать, мс */
  hideDelay?: () => number | undefined
}

export type EdgeWatch = {
  /** панель: наведение и фокус внутри неё держат её на экране */
  attach: (el: HTMLElement) => () => void
  /** показать сейчас; спрячется сама: мышь уйдёт вглубь или страницу пролистнут вниз */
  show: () => void
  destroy: () => void
}

export const DEEP = 96
export const SHOW_DELAY = 120
export const HIDE_DELAY = 450
/** «у самого края», px: место выхода браузер сообщает и чуть внутри окна */
const EDGE = 8

/** столько px в одну сторону — листают; меньше — дрожит палец */
const SCROLL_STEP = 12

type Point = { clientX: number; clientY: number }

/**
 * Где мышь вышла из окна. За окном браузер молчит, а в событии выхода при рывке
 * может прийти место, где она ещё не дошла до края: сотня пикселей за кадр —
 * обычное дело. Поэтому последний шаг продолжаем по прямой до границы окна.
 *
 * Продолжаем не дальше двух таких шагов: мышь могла уйти и в середине окна — на
 * чужое окно поверх нашего, и к краю её тогда никто не вёл.
 */
export function createExitPoint() {
  let from: Point | undefined
  let last: Point | undefined
  const move = (e: Point) => {
    if (last && last.clientX === e.clientX && last.clientY === e.clientY) return
    from = last
    last = { clientX: e.clientX, clientY: e.clientY }
  }
  return {
    /** каждое движение внутри окна */
    move,
    /** событие выхода → точка на границе; не дотянуться — место из события */
    leave(e: Point, width: number, height: number): Point {
      move(e)
      const at = { clientX: e.clientX, clientY: e.clientY }
      const near = Math.min(e.clientX, e.clientY, width - e.clientX, height - e.clientY)
      const start = from
      from = last = undefined
      if (near <= EDGE || !start) return at
      const dx = e.clientX - start.clientX
      const dy = e.clientY - start.clientY
      // через сколько таких же шагов мышь встретит границу
      const steps = Math.min(
        dx > 0 ? (width - e.clientX) / dx : dx < 0 ? -e.clientX / dx : Infinity,
        dy > 0 ? (height - e.clientY) / dy : dy < 0 ? -e.clientY / dy : Infinity,
      )
      return steps > 2 ? at : { clientX: e.clientX + dx * steps, clientY: e.clientY + dy * steps }
    },
  }
}

/** Мыши нет — панель ведёт прокрутка */
const noHover = () => (typeof matchMedia === 'function' ? matchMedia('(hover: none)') : undefined)
/** С чего панель начинает: без мыши — видимой */
export const startsShown = () => !!noHover()?.matches

export function createEdgeWatch(opts: EdgeOptions): EdgeWatch {
  let root: HTMLElement | undefined
  const touch = noHover()
  let shown = startsShown()
  let arming: ReturnType<typeof setTimeout> | undefined
  let hiding: ReturnType<typeof setTimeout> | undefined
  /** как далеко мышь от края; за окном — меньше нуля, мыши ещё не было — далеко */
  let depth = Infinity
  /** на панель пришли с клавиатуры */
  let keyboard = false
  /** последней нажали Tab: закрытый по Esc список тоже возвращает фокус на панель, но это не приход с клавиатуры */
  let tabbed = false
  let width = window.innerWidth
  let height = window.innerHeight

  const exit = createExitPoint()
  const depthOf = (e: Point) => {
    const side = opts.side()
    if (side === 'top') return e.clientY
    if (side === 'left') return e.clientX
    return side === 'right' ? width - e.clientX : height - e.clientY
  }
  const deep = () => opts.deep?.() ?? DEEP
  /** заняты самой панелью — не прячем ни мышью, ни прокруткой */
  const inUse = () =>
    keyboard ||
    !!opts.busy?.() ||
    // открытое внутри панели живёт в top layer и может стоять далеко от неё
    !!root?.querySelector(':popover-open')
  const held = () => inUse() || depth < deep() || !!root?.matches(':hover')

  function hide() {
    if (!shown) return
    shown = false
    opts.onChange(false)
  }
  function watch() {
    clearTimeout(hiding)
    if (touch?.matches) return
    hiding = setTimeout(() => {
      if (held()) return watch()
      hide()
    }, opts.hideDelay?.() ?? HIDE_DELAY)
  }
  function show() {
    disarm()
    if (!shown) {
      shown = true
      opts.onChange(true)
    }
    watch()
  }
  function disarm() {
    clearTimeout(arming)
    arming = undefined
  }

  // Прокрутка всплывает только с `capture`: листают и внутренний блок, не одну страницу
  let scroller: EventTarget | null = null
  let turn = 0
  const onScroll = (e: Event) => {
    if (!touch?.matches) return
    const el = e.target === document ? document.scrollingElement : (e.target as Element)
    // список внутри самой панели — не страница
    if (!el || root?.contains(el)) return
    const top = el.scrollTop
    if (scroller !== e.target) {
      scroller = e.target
      turn = top
      return
    }
    // верх страницы, в том числе резинка iOS: панель на месте
    if (top <= 0) {
      turn = 0
      return show()
    }
    // `turn` — откуда считаем поворот: показанную ведём от самого верхнего места, спрятанную — от самого нижнего
    turn = shown ? Math.min(turn, top) : Math.max(turn, top)
    if (shown && top - turn >= SCROLL_STEP) {
      turn = top
      if (!inUse()) hide()
    } else if (!shown && turn - top >= SCROLL_STEP) {
      turn = top
      show()
    }
  }
  // Подключили или отключили мышь: планшет с трекпадом меняет правила на ходу
  const onHover = () => show()

  const onMouse = (e: MouseEvent) => {
    // после касания браузер досылает мышиные события — к краю никто не вёл
    if (touch?.matches) return
    const left = e.type === 'mouseleave'
    if (!left) exit.move(e)
    depth = depthOf(left ? exit.leave(e, width, height) : e)
    // с зажатой кнопкой к краю приходят, когда выделяют текст или тащат
    if (shown || e.buttons) return
    if (depth > EDGE) return disarm()
    arming ??= setTimeout(show, opts.showDelay?.() ?? SHOW_DELAY)
  }
  const onResize = () => {
    width = window.innerWidth
    height = window.innerHeight
  }
  const onKey = (e: KeyboardEvent) => {
    tabbed = e.key === 'Tab'
  }
  const onPointer = () => {
    tabbed = false
  }
  const onFocus = () => {
    if (!tabbed) return
    keyboard = true
    show()
  }
  const onBlur = () => {
    keyboard = false
  }

  const page = document.documentElement
  page.addEventListener('mousemove', onMouse, { passive: true })
  page.addEventListener('mouseleave', onMouse)
  document.addEventListener('scroll', onScroll, { capture: true, passive: true })
  touch?.addEventListener?.('change', onHover)
  window.addEventListener('resize', onResize)
  document.addEventListener('keydown', onKey, true)
  document.addEventListener('pointerdown', onPointer, true)

  return {
    attach(el) {
      root = el
      el.addEventListener('focusin', onFocus)
      el.addEventListener('focusout', onBlur)
      return () => {
        el.removeEventListener('focusin', onFocus)
        el.removeEventListener('focusout', onBlur)
        if (root === el) root = undefined
        keyboard = false
      }
    },
    show,
    destroy() {
      disarm()
      clearTimeout(hiding)
      page.removeEventListener('mousemove', onMouse)
      page.removeEventListener('mouseleave', onMouse)
      document.removeEventListener('scroll', onScroll, true)
      touch?.removeEventListener?.('change', onHover)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    },
  }
}
