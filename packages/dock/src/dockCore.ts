// Движок дока: рост к мыши, перестановка и вытаскивание. Без фреймворка.
//
// Один покадровый проход на всё. Он знает у каждого элемента место в покое (сумма длин)
// и место сейчас и пишет разницу в `transform`. Мимо сигналов: через граф Solid каждое
// движение мыши перебирало бы привязки всех значков, хотя шевелятся ближние.
//
// Layout не читается вовсе. Место дока снимает IntersectionObserver, длины плашек —
// ResizeObserver: оба отдают готовое, ничего не форся. Остальное — арифметика (dockMath).
//
// За мышью волна идёт сразу, без CSS-переходов: с ними она отстаёт от курсора и растёт
// не тот значок, что под ним. Плавно меняется одна сила увеличения, поэтому плавны
// подход и уход, а не само слежение.
//
// Разметка: первый ребёнок корня — подложка, дальше элементы по порядку. У значка первый
// ребёнок — подпись, второй — тело, оно и растёт. `data-dock="sep"` — черта, не растёт.
import { createExitPoint, type EdgeSide } from '@solid-dumb-kit/edge-panel'
import { prefersReducedMotion, restoreTextSelection, suppressTextSelection } from '@solid-dumb-kit/shared'
import { centersOf, grow, lengthOf, nearestSlot, spread, type Track } from './dockMath'

/** Плавность подхода и ухода мыши, мс */
const EASE = 110
/** Как быстро соседи расступаются и отпущенное встаёт на место, мс */
const GLIDE = 90
/** Сдвиг, с которого нажатие — уже перетаскивание, px */
const GRAB = 5
/** Сколько держать на месте, чтобы нажатие стало долгим, мс */
const LONG = 400
/** На сколько от дока вытащить, чтобы закрылось, и где это снова «вставлено», px */
const OUT = 40
const BACK = 20
/** Насколько приподнято то, что в руке */
const LIFT = 0.15
/** Длина черты между группами вместе с её полями, px */
export const SEP = 9

export type DockEngineOptions = {
  side: () => EdgeSide
  /** Длина значка и толщина ряда, px */
  size: () => number
  gap: () => number
  pad: () => number
  /** Во сколько раз растёт значок под мышью; 1 — не растёт */
  zoom: () => number
  /** Длины у элементов разные (плашки с названиями) — снимать их наблюдателем */
  measured: () => boolean
  /** Подписывать значок под мышью */
  named: () => boolean
  /** `false` — без движения; не задан — по системной настройке */
  animate: () => boolean | undefined
  /** Куда можно поставить элемент: номера мест в ряду без него. Пусто — его не взять */
  slots: (index: number) => readonly number[]
  removable: (index: number) => boolean
  /** Держат на месте; `true` — нажатие забрали: ни перетаскивания, ни щелчка */
  onLong: (index: number, e: PointerEvent) => boolean
  /** Взяли или отпустили (`null`) */
  onHold: (index: number | null) => void
  /** `to` — место в ряду без самого элемента */
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
  /** Длины сменились: в кадре, до отрисовки */
  onMeasure?: (sizes: ReadonlyArray<readonly [HTMLElement, number]>) => void
}

export type DockEngine = {
  attach: (root: HTMLElement) => () => void
  /** Разметка сменилась: порядок, состав, размеры, край */
  sync: () => void
  /** Открыт список или меню: `true` — не увеличивать, `hold` — замереть как есть */
  still: (value: boolean | 'hold') => void
  destroy: () => void
}

type Press = {
  el: HTMLElement
  id: number
  /** Мышь вдоль дока сейчас, где нажали и как далеко отвели от дока */
  x: number
  x0: number
  away: number
  y0: number
  from: number
  to: number
  slots: readonly number[]
  /** От мыши до середины элемента — в долях его длины */
  grip: number
  held: boolean
  /** Вытащен из дока: отпустят — закроется */
  out: boolean
  /** Отпустили снаружи: гаснет, мышь его уже не ведёт */
  leaving: boolean
}

export function createDockEngine(o: DockEngineOptions): DockEngine {
  let root: HTMLElement | undefined
  let plate: HTMLElement | undefined
  /** Ряд, каким он сейчас стоит в разметке */
  let list: HTMLElement[] = []
  let track: Track = { sizes: [], gap: 0, pad: 0 }
  let rest: number[] = []
  let length = 0
  let side: EdgeSide = 'bottom'
  let upright = false

  /** Края дока в окне: вдоль — начало, поперёк — кромка, что смотрит на страницу */
  let from: number | undefined
  let brim = 0
  let width = window.innerWidth
  let height = window.innerHeight
  let seen: IntersectionObserver | undefined

  let near = false
  let paused: boolean | 'hold' = false
  /** Где мышь была, когда док замер (`hold`) */
  let frozen: number | undefined
  /** Сила увеличения, 0…1, и к чему идёт */
  let now = 0
  let goal = 0
  let frame = 0
  let last = 0
  /** Где мышь на самом деле и насколько волна от неё отстала: в работе — ноль */
  let real = 0
  let lag = 0
  /** Мышь за окном: браузер о ней молчит, вернуться может где угодно */
  let gone = false
  let shown: Element | undefined

  /** Где стоит середина элемента без увеличения, px от начала дока. В покое — его место */
  const at = new WeakMap<Element, number>()
  const measuredSize = new WeakMap<Element, number>()
  /** Какой длины док кажется: подложка доезжает до настоящей */
  let seeming: number | undefined
  /** Насколько элемент отведён от своего места поперёк, px */
  let rise = 0
  let lift = 0
  /** Поверх соседей: в руке и пока встаёт на место */
  let top: HTMLElement | undefined
  let press: Press | undefined
  const held = () => (press?.held ? press : undefined)

  const calm = () => o.animate() === false || (o.animate() === undefined && prefersReducedMotion())
  const reach = () => (o.size() + o.gap()) * 2.6
  const along = (e: { clientX: number; clientY: number }) => (upright ? e.clientY : e.clientX)
  /** Насколько мышь от края окна, у которого стоит док */
  const depthOf = (e: { clientX: number; clientY: number }) =>
    side === 'bottom' ? height - e.clientY : side === 'top' ? e.clientY : side === 'left' ? e.clientX : width - e.clientX
  /** Координата «прочь от дока»: растёт вглубь страницы */
  const awayOf = depthOf
  const outward = () => (side === 'bottom' || side === 'right' ? -1 : 1)

  /** Что уже записано: вдали от мыши всё стоит, трогать незачем */
  const written = new WeakMap<Element, string>()
  const write = (el: Element | null | undefined, value: string) => {
    if (!el || (written.get(el) ?? '') === value) return
    written.set(el, value)
    ;(el as HTMLElement).style.transform = value
  }
  /** Сдвиг по осям дока: вдоль и поперёк */
  const shiftBy = (a: number, c: number) => {
    const [x, y] = upright ? [c, a] : [a, c]
    return x || y ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : ''
  }
  /** Мышь вдоль дока, не дальше середины крайних: сбоку от дока растёт крайний */
  const wave = () => {
    if (from === undefined || !rest.length) return undefined
    return Math.max(rest[0]!, Math.min(rest[rest.length - 1]!, (frozen ?? real + lag) - from))
  }

  function paint() {
    const m = wave()
    const force = m === undefined ? 0 : now
    const mouse = m ?? 0
    const [zoom, far, size] = [o.zoom(), reach(), o.size()]
    const shift = (x: number) => (force ? force * spread(x - mouse, zoom, far) : 0)
    const hand = held()
    let label: Element | undefined
    let closest = Infinity
    for (const [i, el] of list.entries()) {
      const x = at.get(el) ?? rest[i]!
      const sep = el.dataset.dock === 'sep'
      const swell = force && !sep ? force * grow(x - mouse, zoom, far) : 0
      const up = el === top ? Math.max(swell, lift) : swell
      // То, что в руке, — точно под мышью: увеличение соседей его не сдвигает
      write(el, shiftBy((el === hand?.el ? 0 : shift(x)) + x - rest[i]!, el === top ? outward() * rise : 0))
      if (sep) continue
      write(el.children[1], up ? `scale(${(1 + up).toFixed(4)})` : '')
      write(el.children[0], up ? shiftBy(0, outward() * up * size) : '')
      const d = Math.abs(rest[i]! - mouse) - track.sizes[i]! / 2
      if (d < closest) [closest, label] = [d, el.children[0]]
    }
    // Подложка тянется за крайними. Не `scale`: он исказил бы скругление и размытие
    if (plate) {
      const slack = (length - (seeming ?? length)) / 2
      const edges = `${(shift(0) + slack).toFixed(2)}px ${(slack - shift(length)).toFixed(2)}px`
      if (written.get(plate) !== edges) {
        written.set(plate, edges)
        plate.style.inset = upright ? `${edges.replace(' ', ' 0px ')} 0px` : `0px ${edges.split(' ')[1]} 0px ${edges.split(' ')[0]}`
      }
    }
    const next = near && !paused && !hand && m !== undefined && o.named() ? label : undefined
    if (next !== shown) {
      shown?.removeAttribute('data-shown')
      next?.setAttribute('data-shown', '')
      shown = next
    }
  }

  /** Подвинуть всё к своим местам; `keep` — какая доля пути остаётся. Едет ли ещё кто-то */
  function glide(keep: number): boolean {
    const hand = held()
    let busy = false
    const near0 = (value: number, target: number, eps: number) => {
      const next = target + (value - target) * keep
      if (Math.abs(next - target) < eps) return target
      busy = true
      return next
    }
    // Без вытащенного док уже короче и стоит по середине: закроется — ничто не сдвинется
    const size = hand ? track.sizes[hand.from]! + track.gap : 0
    const goals = hand ? centersOf(track, hand.from, hand.out ? undefined : hand.to) : rest
    list.forEach((el, i) => {
      if (el === hand?.el) return
      if (el.hasAttribute('data-fresh')) return
      const target = goals[i]! + (hand?.out ? size / 2 : 0)
      at.set(el, near0(at.get(el) ?? target, target, 0.3))
    })
    lift = near0(lift, hand ? LIFT : 0, 0.004)
    seeming = near0(seeming ?? length, hand?.out ? length - size : length, 0.3)
    if (hand) rise = Math.max(0, hand.away - hand.y0)
    else if (rise) rise = near0(rise, 0, 0.5)
    if (hand && from !== undefined) {
      const own = track.sizes[hand.from]!
      const x = hand.x - from + hand.grip * own * (1 + lift)
      // В доке не выезжает за крайние разрешённые места
      const lo = centersOf(track, hand.from, hand.slots[0])[hand.from]!
      const hi = centersOf(track, hand.from, hand.slots[hand.slots.length - 1])[hand.from]!
      at.set(hand.el, hand.out ? x : Math.max(lo, Math.min(hi, x)))
    } else if (top && !busy) {
      top.removeAttribute('data-held')
      top = undefined
    }
    return busy
  }

  function step(time: number) {
    // Время кадра бывает раньше момента, когда мышь вошла: без нуля первый кадр шёл бы назад
    const passed = Math.max(0, Math.min(50, time - last))
    const keep = Math.exp(-passed / EASE)
    last = time
    now = goal + (now - goal) * keep
    if (Math.abs(goal - now) < 0.004) now = goal
    lag = Math.abs(lag) < 0.5 ? 0 : lag * keep
    const busy = glide(calm() ? 0 : Math.exp(-passed / GLIDE))
    paint()
    frame = now === goal && !lag && !busy ? 0 : requestAnimationFrame(step)
  }
  /** Событий мыши за кадр сколько угодно, проход — один */
  function draw() {
    goal = (frozen !== undefined || (near && !paused)) && !held() && o.zoom() > 1 && !calm() ? 1 : 0
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(step)
  }

  function locate() {
    seen?.disconnect()
    if (!root) return
    seen = new IntersectionObserver(([entry], self) => {
      self.disconnect()
      if (!entry) return
      const box = entry.boundingClientRect
      from = upright ? box.top : box.left
      brim = side === 'bottom' ? height - box.top : side === 'top' ? box.bottom : side === 'left' ? box.right : width - box.left
      draw()
    })
    seen.observe(root)
  }

  /** Пересчитать ряд. Изменилась длина — док сдвинулся целиком: места переводятся, и всё доезжает, а не прыгает */
  function layout() {
    const measured = o.measured()
    const sizes = list.map((el) => (el.dataset.dock === 'sep' ? SEP : measured ? measuredSize.get(el) : o.size()))
    // Ряд рисуют впервые: наблюдатель ответит в этом же кадре, до отрисовки
    if (!rest.length && sizes.includes(undefined)) return
    // Новую плашку мерят кадром позже. До тех пор она вне потока и места не занимает:
    // длина «минус промежуток» убирает её из ряда, а номера остальных не сбивает
    list.forEach((el, i) => el.toggleAttribute('data-fresh', sizes[i] === undefined))
    const was = rest.length ? length : undefined
    track = { sizes: sizes.map((s) => s ?? -o.gap()), gap: o.gap(), pad: o.pad() }
    rest = centersOf(track)
    length = lengthOf(track)
    const moved = was === undefined ? 0 : (length - was) / 2
    if (moved && from !== undefined) from -= moved
    list.forEach((el, i) => {
      if (sizes[i] === undefined) return
      const old = at.get(el)
      if (old !== undefined) at.set(el, old + moved)
      else {
        at.set(el, rest[i]!)
        if (was !== undefined && !calm())
          el.animate?.([{ opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1 }], { duration: 180, easing: 'ease-out' })
      }
    })
    if (moved && near) locate()
    paint()
    draw()
  }

  const measure = new ResizeObserver((entries) => {
    const fresh: Array<[HTMLElement, number]> = []
    for (const { target, borderBoxSize } of entries) {
      const box = borderBoxSize[0]
      if (!box) continue
      const size = upright ? box.blockSize : box.inlineSize
      if (measuredSize.get(target) === size) continue
      measuredSize.set(target, size)
      fresh.push([target as HTMLElement, size])
    }
    if (!fresh.length || !o.measured()) return
    layout()
    o.onMeasure?.(fresh)
  })

  function sync() {
    if (!root) return
    const next = [...root.children].slice(1) as HTMLElement[]
    const same = next.length === list.length && next.every((el) => list.includes(el))
    const turned = side !== o.side()
    side = o.side()
    upright = side === 'left' || side === 'right'
    // Состав сменился, пока держали, — держать больше нечего
    if (!same || turned) letGo()
    for (const el of list) if (!next.includes(el)) measure.unobserve(el)
    for (const el of next) if (!list.includes(el)) measure.observe(el)
    list = next
    if (turned) {
      from = undefined
      near = false
      rest = []
      seeming = undefined
      for (const el of list) at.delete(el)
    }
    layout()
  }

  /** Конец перетаскивания; `to` — куда поставить, без него элемент возвращается */
  function letGo(to?: number) {
    const hand = held()
    press = undefined
    if (!hand) return
    restoreTextSelection()
    hand.el.removeAttribute('data-out')
    root?.removeAttribute('data-dragging')
    // Дальше на элемент снова действует сдвиг увеличения — вычитаем его, чтобы не прыгнул
    const x = at.get(hand.el)
    const m = wave()
    if (x !== undefined && m !== undefined) at.set(hand.el, x - now * spread(x - m, o.zoom(), reach()))
    o.onHold(null)
    if (to !== undefined && to !== hand.from) o.onMove(hand.from, to)
    draw()
  }

  /** Отпустили снаружи: гаснет, и потребитель его убирает. Не убрал — элемент вернётся */
  function leave(hand: Press) {
    hand.leaving = true
    const done = () => {
      o.onRemove(hand.from)
      setTimeout(() => {
        fade?.cancel()
        if (press === hand) letGo()
      }, 500)
    }
    const fade = calm()
      ? undefined
      : hand.el.animate?.([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.4 }], { duration: 140, easing: 'ease-in', fill: 'forwards' })
    if (fade) fade.onfinish = done
    else done()
  }

  /** Долгое нажатие: идущий отсчёт и мышь, чей щелчок уже не нужен */
  let long: { timer: number; id: number; x: number; y: number } | undefined
  let taken: number | undefined
  const noLong = () => {
    clearTimeout(long?.timer)
    long = undefined
  }
  const waitLong = (index: number, e: PointerEvent) => {
    noLong()
    const el = list[index]
    const timer = window.setTimeout(() => {
      long = undefined
      // Пока держали, ряд мог смениться
      const now = el ? list.indexOf(el) : -1
      if (held() || now < 0 || !o.onLong(now, e)) return
      taken = e.pointerId
      letGo()
    }, LONG)
    long = { timer, id: e.pointerId, x: e.clientX, y: e.clientY }
  }

  const onDown = (e: PointerEvent) => {
    taken = undefined
    const target = e.target as Element
    if (e.button || !e.isPrimary || press?.leaving || target.closest('[data-dock-nodrag]')) return
    const el = target.closest<HTMLElement>('[data-dock]')
    const index = el ? list.indexOf(el) : -1
    if (!el || index < 0) return
    waitLong(index, e)
    const slots = o.slots(index)
    if (!slots.length) return
    press = {
      el,
      id: e.pointerId,
      x: along(e),
      x0: along(e),
      away: awayOf(e),
      y0: awayOf(e),
      from: index,
      to: index,
      slots,
      grip: 0,
      held: false,
      out: false,
      leaving: false,
    }
    // Место дока к началу движения будет уже снято
    locate()
  }

  function drag(e: PointerEvent) {
    if (!press || press.leaving || e.pointerId !== press.id) return
    // Кнопку отпустили там, где браузер нам об этом не сказал
    if (!e.buttons) return letGo()
    press.x = along(e)
    press.away = awayOf(e)
    const own = track.sizes[press.from]!
    if (!press.held) {
      if (Math.hypot(press.x - press.x0, press.away - press.y0) < GRAB || from === undefined || !root) return
      const m = wave()
      const x = at.get(press.el) ?? rest[press.from]!
      const up = m === undefined ? 0 : now * grow(x - m, o.zoom(), reach())
      const centre = from + x + (m === undefined ? 0 : now * spread(x - m, o.zoom(), reach()))
      press.grip = Math.max(-0.5, Math.min(0.5, (centre - press.x0) / (own * (1 + up))))
      press.held = true
      lift = up
      top?.removeAttribute('data-held')
      top = press.el
      top.setAttribute('data-held', '')
      root.setAttribute('data-dragging', '')
      suppressTextSelection()
      // Ведём и за краем окна
      root.setPointerCapture?.(e.pointerId)
      o.onHold(press.from)
    }
    press.out = o.removable(press.from) && press.away - brim > (press.out ? BACK : OUT)
    press.el.toggleAttribute('data-out', press.out)
    press.to = nearestSlot(track, press.from, press.slots, press.x - from! + press.grip * own)
    draw()
  }

  // Щелчок после перетаскивания ссылке не достаётся; меню и папки приложения (`data-dock-nodrag`) — не наше дело
  const swallow = (e: Event) => {
    if ((e.target as Element).closest?.('[data-dock-nodrag]')) return
    e.preventDefault()
    e.stopPropagation()
  }
  const noClick = () => {
    window.addEventListener('click', swallow, true)
    setTimeout(() => window.removeEventListener('click', swallow, true))
  }
  const onUp = (e: PointerEvent) => {
    noLong()
    if (taken === e.pointerId) {
      taken = undefined
      return noClick()
    }
    if (!press || press.leaving || e.pointerId !== press.id) return
    if (press.held) noClick()
    if (press.held && press.out) leave(press)
    else letGo(press.to)
  }
  const onCancel = () => {
    noLong()
    taken = undefined
    if (!press?.leaving) letGo()
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && held()) onCancel()
  }

  const exit = createExitPoint()
  const follow = (e: PointerEvent) => {
    if (e.type === 'pointermove') {
      if (long?.id === e.pointerId && Math.hypot(e.clientX - long.x, e.clientY - long.y) >= GRAB) noLong()
      drag(e)
    }
    if (e.pointerType !== 'mouse' || (o.zoom() <= 1 && !o.named())) return
    const left = e.type === 'pointerleave'
    if (!left) exit.move(e)
    const place = left ? exit.leave(e, width, height) : e
    // Берёт раньше, чем отпускает: мышь на самой границе не дёргает док туда-сюда
    const deep = (o.size() + o.pad() * 2) * (near ? 3 : 2)
    // Меню и папки лежат в разметке дока, а стоят поверх окна: мышь в них — уже не на доке
    const target = e.target as Element
    const inside = depthOf(place) < deep || (!left && !!root?.contains(target) && !root.contains(target.closest('[popover]')))
    if (inside && !near) locate()
    if (inside) {
      // Вернулась в другом месте, а значки ещё выросшие — волна доезжает, а не прыгает
      if ((gone || !near) && now > 0) lag += real - along(place)
      real = along(place)
    }
    gone = left
    if (!inside && !near) return
    near = inside
    draw()
  }
  const onResize = () => {
    width = window.innerWidth
    height = window.innerHeight
    near = false
    frozen = undefined
    from = undefined
    letGo()
    draw()
  }

  const page = document.documentElement
  page.addEventListener('pointermove', follow, { passive: true })
  // За окном браузер о мыши молчит: док замирает там, где она вышла
  page.addEventListener('pointerleave', follow)
  page.addEventListener('pointerup', onUp)
  page.addEventListener('pointercancel', onCancel)
  document.addEventListener('keydown', onKey)
  window.addEventListener('resize', onResize)

  const noNative = (e: Event) => e.preventDefault()
  return {
    attach(el) {
      root = el
      plate = el.children[0] as HTMLElement
      el.addEventListener('pointerdown', onDown)
      // Ссылки и картинки браузер тащит сам
      el.addEventListener('dragstart', noNative)
      return () => {
        el.removeEventListener('pointerdown', onDown)
        el.removeEventListener('dragstart', noNative)
        if (root === el) root = undefined
      }
    },
    sync,
    still(value) {
      if (paused === value) return
      paused = value
      if (value === 'hold') {
        if (near) frozen = real + lag
      } else if (frozen !== undefined) {
        // Мышь на доке — волна доезжает до неё, ушла — опадает на месте
        if (near) lag = frozen - real
        else [real, lag] = [frozen, 0]
        frozen = undefined
      }
      draw()
    },
    destroy() {
      noLong()
      cancelAnimationFrame(frame)
      seen?.disconnect()
      measure.disconnect()
      if (held()) restoreTextSelection()
      page.removeEventListener('pointermove', follow)
      page.removeEventListener('pointerleave', follow)
      page.removeEventListener('pointerup', onUp)
      page.removeEventListener('pointercancel', onCancel)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    },
  }
}
