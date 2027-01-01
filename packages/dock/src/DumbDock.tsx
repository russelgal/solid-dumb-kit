// DumbDock — открытые окна, программы или инструменты, как Dock macOS: значки растут к
// мыши, таскаются с плавным расступанием, вытащенный закрывается. Тот же док показывает
// плашки с названиями (`view="labels"`) — жесты общие, меняется только вид.
//
// Ряд поделён на группы чертой, как в macOS: закреплённое, открытое, служебное. У каждой
// свои правила — сортируется ли, пускает ли чужих.
//
// Прятать у края — дело DumbEdgePanel: док кладётся в неё содержимым.
import { createEffect, createMemo, createSignal, createUniqueId, For, onCleanup, Show, untrack } from 'solid-js'
import { Dynamic, type JSX } from '@solidjs/web'
import type { EdgeSide } from '@solid-dumb-kit/edge-panel'
import { injectStyle, refCleanup, resolveCloseSide, shouldAnimate, type CloseSideOption } from '@solid-dumb-kit/shared'
import { DockBody, FOLDER_STYLES } from './DockFolder'
import { createDockEngine, SEP } from './dockCore'
import { fitGroups, slotsFor, type SlotEntry } from './dockMath'

export type DumbDockItem = {
  id: string
  label: string
  /** Вторая строка смысла: клиент, дата. В подписи и подсказке — бледнее */
  hint?: string
  /** Класс значка */
  icon?: string
  /** Картинка вместо значка: логотип программы */
  image?: string
  /** Две-четыре буквы под значком: пять одинаковых документов иначе не различить */
  caption?: string
  /** Счётчик на углу */
  badge?: string | number
  /** Классы цвета значка */
  tone?: string
  href?: string
  /** Точка под значком: запущено. Не задано — точка у `active` */
  open?: boolean
  /** Не двигается и не закрывается, другие его не сдвигают: Finder в macOS */
  fixed?: boolean
  /** Закреплён: остаётся в доке и закрытым. Крестика нет, вытащили — открепился */
  pinned?: boolean
  /** `false` — не закрыть: ни крестика, ни вытаскивания */
  closable?: boolean
  /** Подпрыгивает: просит внимания */
  attention?: boolean
  /**
   * Подпункты: значок становится папкой. Она раскрывается щелчком и долгим нажатием, ссылка
   * самого значка остаётся для новой вкладки. Их число — листами стопки (верхний — сам значок) и в подписи
   */
  items?: readonly DumbDockItem[]
}

export type DumbDockGroup = {
  id: string
  /** Имя группы — для скринридера и списка непоместившегося */
  label?: string
  items: readonly DumbDockItem[]
  /** `false` — порядок задан, руками не меняется */
  sortable?: boolean
  /** Из каких групп сюда можно перетащить: `true` — из любых */
  accepts?: boolean | readonly string[]
}

export type DumbDockTool = {
  id: string
  label: string
  icon?: string
  pressed?: boolean
  onClick?: () => void
  /** Своя кнопка вместо готовой: с выпадающим списком, например. Рисуется один раз */
  render?: () => JSX.Element
}

/** Кнопка в углу плитки подпункта: закрепить в доке, скрыть */
export type DumbDockLeafAction = {
  icon: string
  label: string
  /** Видна и без мыши: уже закреплён */
  pressed?: boolean
  onClick: () => void
}

export type DumbDockMove = {
  id: string
  /** Группы: откуда и куда; одинаковые — сменился порядок */
  from: string
  to: string
  /** Новый порядок группы `to` целиком, вместе с непоместившимися */
  order: string[]
}

export type DumbDockView = 'icons' | 'labels'

export type DumbDockFaceProps = {
  item: DumbDockItem
  view: DumbDockView
  class: string
  'aria-label': string
  /** У папки: передать ссылке как есть */
  'aria-haspopup'?: 'dialog'
  'aria-expanded'?: 'true' | 'false'
  title?: string
  children: JSX.Element
}

export type DumbDockClasses = Partial<Record<'root' | 'plate' | 'tile' | 'body' | 'face' | 'icon' | 'name' | 'label' | 'close' | 'badge' | 'sep' | 'tool' | 'folder' | 'leaf', string>>

export type DumbDockProps = {
  groups: readonly DumbDockGroup[]
  /** `icons` — значки, `labels` — плашки с названиями, `auto` — плашки, пока все помещаются */
  view?: DumbDockView | 'auto'
  /** Край окна, у которого стоит; у `left` и `right` ряд вертикальный */
  side?: EdgeSide
  /** Ключ открытого сейчас */
  active?: string
  /** Щёлкнули по значку или подпункту папки. У `href` переход делает браузер */
  onOpen?: (item: DumbDockItem, e: MouseEvent) => void
  /**
   * Значок держат на месте, как в Dock macOS: открыть своё меню или папку. `true` — забрали нажатие: щелчка
   * и перетаскивания не будет
   */
  onLongPress?: (item: DumbDockItem, e: PointerEvent) => boolean | void
  /** Крестик, средняя кнопка, Delete или вытащили из дока. Не задан — ничего не закрывается */
  onClose?: (item: DumbDockItem) => void
  /** Вытащили закреплённый или нажали на нём Delete: открепить. Закрепляют перетаскиванием — это `onMove` в группу, где `accepts` */
  onUnpin?: (item: DumbDockItem) => void
  /** Переставили. Не задан — порядок руками не меняется */
  onMove?: (move: DumbDockMove) => void
  onContextMenu?: (item: DumbDockItem, e: MouseEvent) => void
  /** Взяли или отпустили (`null`): панель вокруг не должна прятаться */
  onDrag?: (id: string | null) => void
  /** Кнопка у подпункта папки, видна под мышью; нажали — папка закрывается. Без неё — ничего не возвращать */
  leafAction?: (item: DumbDockItem) => DumbDockLeafAction | undefined
  /** Открыли папку или закрыли (`null`): панель вокруг не должна прятаться */
  onFolder?: (id: string | null) => void
  /** Служебное в конце ряда: не двигается и не закрывается */
  tools?: readonly DumbDockTool[]
  /**
   * Непоместившееся: по умолчанию списком, `folder` — папкой, `false` — не показывать.
   * Функция — своя кнопка, стоит всегда
   */
  more?: false | 'folder' | ((hidden: () => DumbDockItem[]) => JSX.Element)
  /** Подпись кнопки «ещё» */
  moreLabel?: string
  /** Закреплённая плашка — один значок без названия, как вкладка браузера; по умолчанию название остаётся */
  compactPinned?: boolean
  /** Сторона значка, px; по умолчанию 48 */
  size?: number
  /** До скольких ужимать значки, когда все не влезают, px; не задан — не ужимать, лишнее уходит под «ещё» */
  minSize?: number
  /** Между значками и по краям, px; по умолчанию 8 */
  gap?: number
  /** Во сколько раз растёт под мышью; по умолчанию 1.85 у значков и 1 у плашек */
  zoom?: number
  /** Сколько места у дока, px, или счёт от стороны окна, вдоль которой он стоит; по умолчанию — окно без полей по 64 px */
  room?: number | ((screen: number) => number)
  /** Рядом открыто меню: `true` — не увеличивать, `hold` — замереть как есть, пока оно открыто */
  still?: boolean | 'hold'
  /** `false` — без движения; не задан — по системной настройке */
  animate?: boolean
  closeSide?: CloseSideOption
  /** Чем рисовать ссылку: `Link` своего роутера в обёртке */
  face?: (props: DumbDockFaceProps) => JSX.Element
  /** Классы ВМЕСТО оформления кита — по частям */
  classes?: DumbDockClasses
  labels?: { close?: string; unpin?: string; more?: string }
  class?: JSX.HTMLAttributes<HTMLDivElement>['class']
  'aria-label'?: string
}

const GUESS = 140
const MORE = '#more'
/** Куда раскрывается «ещё». Классы целиком: из кусочков Tailwind их не соберёт */
const OPENS: Record<EdgeSide, string> = { bottom: 'dropdown-top', top: 'dropdown-bottom', left: 'dropdown-right', right: 'dropdown-left' }

// Только устройство: ряд, оси, слои. Как выглядит — классы daisyUI ниже.
const STYLES = `
  .dumb-dock { position: relative; display: flex; align-items: center; box-sizing: border-box; width: max-content; height: max-content; gap: var(--dumb-dock-gap); padding: var(--dumb-dock-pad); -webkit-user-select: none; user-select: none; -webkit-touch-callout: none }
  .dumb-dock:is([data-side=left], [data-side=right]) { flex-direction: column }
  .dumb-dock[data-view=labels]:is([data-side=left], [data-side=right]) { align-items: stretch }
  .dumb-dock-plate { position: absolute; inset: 0 }
  .dumb-dock-hint { margin-left: .5em; opacity: .75; font-variant-numeric: tabular-nums }
  .dumb-dock-tile { position: relative; flex: none; height: var(--dumb-dock-size); touch-action: none }
  .dumb-dock[data-view=icons] .dumb-dock-tile { width: var(--dumb-dock-size) }
  .dumb-dock-tile[data-fresh] { position: absolute; width: max-content; visibility: hidden }
  .dumb-dock-tile[data-held] { z-index: 2 }
  .dumb-dock[data-dragging], .dumb-dock[data-dragging] * { cursor: grabbing }
  .dumb-dock-body { position: relative; display: flex; align-items: center; width: 100%; height: 100%; transform-origin: bottom }
  .dumb-dock[data-side=top] .dumb-dock-body { transform-origin: top }
  .dumb-dock[data-side=left] .dumb-dock-body { transform-origin: left }
  .dumb-dock[data-side=right] .dumb-dock-body { transform-origin: right }
  .dumb-dock-face { position: relative; display: flex; align-items: center; min-width: 0; height: 100% }
  .dumb-dock[data-view=icons] .dumb-dock-face { flex-direction: column; justify-content: center; width: 100% }
  .dumb-dock[data-view=icons] .dumb-dock-face::after { content: ''; position: absolute; inset: 100% 0 auto; height: var(--dumb-dock-edge, 1rem) }
  .dumb-dock[data-view=icons][data-side=top] .dumb-dock-face::after { inset: auto 0 100% }
  .dumb-dock[data-view=icons][data-side=left] .dumb-dock-face::after { inset: 0 100% 0 auto; width: var(--dumb-dock-edge, 1rem); height: auto }
  .dumb-dock[data-view=icons][data-side=right] .dumb-dock-face::after { inset: 0 auto 0 100%; width: var(--dumb-dock-edge, 1rem); height: auto }
  .dumb-dock-label { position: absolute; z-index: 1; bottom: calc(100% + .5rem); left: 50%; translate: -50% 0; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity .15s }
  .dumb-dock[data-side=top] .dumb-dock-label { inset: calc(100% + .5rem) auto auto 50% }
  .dumb-dock[data-side=left] .dumb-dock-label { inset: 50% auto auto calc(100% + .5rem); translate: 0 -50% }
  .dumb-dock[data-side=right] .dumb-dock-label { inset: 50% calc(100% + .5rem) auto auto; translate: 0 -50% }
  .dumb-dock-label[data-shown], .dumb-dock[data-view=icons]:not([data-dragging]) .dumb-dock-tile:has(:is(.dumb-dock-face, .dumb-dock-close):focus-visible) .dumb-dock-label, .dumb-dock-tile[data-out] .dumb-dock-label { opacity: 1 }
  .dumb-dock-bye, .dumb-dock-tile[data-out] .dumb-dock-name { display: none }
  .dumb-dock-tile[data-out] .dumb-dock-bye { display: inline }
  .dumb-dock-close { opacity: 0; transition: opacity .15s }
  .dumb-dock[data-view=icons] .dumb-dock-close { position: absolute; z-index: 1; top: -4px; left: -4px; pointer-events: none }
  .dumb-dock[data-view=icons][data-close=right] .dumb-dock-close { left: auto; right: -4px }
  .dumb-dock[data-view=labels][data-close=left] .dumb-dock-close { order: -1 }
  .dumb-dock:not([data-dragging]) .dumb-dock-tile:hover .dumb-dock-close, .dumb-dock-close:focus-visible { opacity: 1; pointer-events: auto }
  .dumb-dock-dot { position: absolute; bottom: calc(var(--dumb-dock-pad) * -.5 - 2px); left: calc(50% - 2px); width: 4px; height: 4px; border-radius: 50%; background: currentColor; pointer-events: none }
  .dumb-dock[data-side=top] .dumb-dock-dot { inset: calc(var(--dumb-dock-pad) * -.5 - 2px) auto auto calc(50% - 2px) }
  .dumb-dock[data-side=left] .dumb-dock-dot { inset: calc(50% - 2px) auto auto calc(var(--dumb-dock-pad) * -.5 - 2px) }
  .dumb-dock[data-side=right] .dumb-dock-dot { inset: calc(50% - 2px) calc(var(--dumb-dock-pad) * -.5 - 2px) auto auto }
  .dumb-dock:not([data-side=left], [data-side=right]) [data-active] > .dumb-dock-dot { width: 14px; left: calc(50% - 7px) }
  .dumb-dock:is([data-side=left], [data-side=right]) [data-active] > .dumb-dock-dot { height: 14px; top: calc(50% - 7px) }
  [data-active] > .dumb-dock-dot { border-radius: 2px; background: var(--color-primary, currentColor) }
  .dumb-dock-sep { position: relative; flex: none; display: grid; place-items: center; width: ${SEP}px; height: var(--dumb-dock-size) }
  .dumb-dock-sep::before { content: ''; width: 1px; height: 70% ; background: currentColor; opacity: .35 }
  .dumb-dock:is([data-side=left], [data-side=right]) .dumb-dock-sep { width: var(--dumb-dock-size); height: ${SEP}px }
  .dumb-dock:is([data-side=left], [data-side=right]) .dumb-dock-sep::before { width: 70%; height: 1px }
  .dumb-dock[data-animate] [data-attention] .dumb-dock-face { animation: dumb-dock-hop 1.1s cubic-bezier(.3, 0, .4, 1) infinite }
  @keyframes dumb-dock-hop { 0%, 60%, 100% { translate: 0 0 } 25% { translate: var(--dumb-dock-hop, 0 -40%) } }
  .dumb-dock[data-side=top] { --dumb-dock-hop: 0 40% }
  .dumb-dock[data-side=left] { --dumb-dock-hop: 40% 0 }
  .dumb-dock[data-side=right] { --dumb-dock-hop: -40% 0 }
${FOLDER_STYLES}`

const FOLDER_LOOK = {
  folder: 'bg-base-200 text-base-content shadow-xl',
  leaf: 'rounded-xl bg-linear-to-b from-white/25 to-black/10 shadow-md',
}

/** Вид кита по умолчанию: темой daisyUI. Потребитель меняет по частям — `classes` */
const LOOK: Record<DumbDockView, Required<DumbDockClasses>> = {
  icons: {
    root: 'text-base-content',
    plate: 'rounded-2xl border border-base-300 bg-base-100/85 shadow-lg backdrop-blur',
    tile: '',
    body: '',
    face: 'cursor-pointer rounded-xl bg-linear-to-b from-white/25 to-black/10 shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-base-content',
    icon: 'size-[62%]',
    name: '',
    label: 'rounded-field border border-base-300 bg-base-100 px-2.5 py-1 text-sm text-base-content shadow-md',
    close: 'grid size-4 cursor-pointer place-items-center rounded-full bg-base-content text-base-100 focus-visible:outline-2',
    badge: 'badge badge-error badge-xs absolute -top-1 -right-1 z-1 font-semibold',
    sep: '',
    tool: 'bg-base-300 text-base-content',
    ...FOLDER_LOOK,
  },
  labels: {
    root: 'text-base-content',
    plate: 'rounded-box border border-base-300 bg-base-100/90 shadow-lg backdrop-blur',
    tile: '',
    body: 'gap-1 rounded-field px-2 hover:bg-base-content/10 [[data-active]>&]:bg-primary/20 [[data-held]>&]:bg-base-100 [[data-held]>&]:shadow-lg',
    face: 'cursor-pointer gap-2 rounded-sm text-sm focus-visible:outline-2 focus-visible:outline-primary',
    icon: 'size-4 shrink-0',
    name: 'max-w-48 truncate',
    label: 'rounded-field border border-base-300 bg-base-100 px-2.5 py-1 text-sm text-base-content shadow-md',
    close: 'grid size-5 cursor-pointer place-items-center rounded-full hover:bg-base-content/15 focus-visible:outline-2',
    badge: 'badge badge-error badge-xs font-semibold',
    sep: '',
    tool: '',
    ...FOLDER_LOOK,
  },
}

type Entry =
  | { kind: 'tile'; id: string; item: DumbDockItem; group: string }
  | { kind: 'sep'; id: string; label?: string }
  | { kind: 'more'; id: string }
  | { kind: 'tool'; id: string; tool: DumbDockTool }

/** Потребитель собирает значки заново на каждое изменение: одинаковые — не повод рисовать */
const sameItem = <T extends object>(a: T, b: T) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof T>
  return [...keys].every((key) => a[key] === b[key])
}
/** Запись ряда та же: прежний объект остаётся на месте, и ниже по ряду ничего не пересчитывается */
const sameEntry = (a: Entry, b: Entry) => {
  if (a.kind === 'tile') return b.kind === 'tile' && a.group === b.group && sameItem(a.item, b.item)
  if (a.kind === 'sep') return b.kind === 'sep' && a.label === b.label
  if (a.kind === 'tool') return b.kind === 'tool' && sameItem(a.tool, b.tool)
  return b.kind === 'more'
}

const DefaultFace = (p: DumbDockFaceProps) => (
  <Show
    when={p.item.href}
    fallback={
      <button type="button" class={p.class} aria-label={p['aria-label']} aria-haspopup={p['aria-haspopup']} aria-expanded={p['aria-expanded']} title={p.title}>
        {p.children}
      </button>
    }
  >
    {(href) => (
      <a href={href()} class={p.class} aria-label={p['aria-label']} aria-haspopup={p['aria-haspopup']} aria-expanded={p['aria-expanded']} title={p.title} draggable="false">
        {p.children}
      </a>
    )}
  </Show>
)

export function DumbDock(props: DumbDockProps): JSX.Element {
  injectStyle('dock', STYLES)
  const uid = createUniqueId()
  const side = () => props.side ?? 'bottom'
  const upright = () => side() === 'left' || side() === 'right'
  const gap = () => props.gap ?? 8
  const closable = (item: DumbDockItem) => !item.pinned && !item.fixed && !!props.onClose && item.closable !== false
  /** Уходит из дока вытаскиванием: закрывается или открепляется */
  const leaves = (item: DumbDockItem) => (item.pinned ? !item.fixed && !!props.onUnpin : closable(item))
  const byGroup = createMemo(() => new Map(props.groups.map((g) => [g.id, g])))

  // Сколько помещается. Длины плашек помним по ключу: спрятанную не измерить
  const [known, setKnown] = createSignal<Record<string, number>>({})
  const extent = () => (typeof window === 'undefined' ? { width: Infinity, height: Infinity } : { width: window.innerWidth, height: window.innerHeight })
  const [page, setPage] = createSignal(extent())
  /** Край могут сменить на ходу: место — по той стороне окна, вдоль которой док стоит сейчас */
  const screen = () => (upright() ? page().height : page().width)
  if (typeof window !== 'undefined') {
    const onResize = () => { setPage(extent()) }
    window.addEventListener('resize', onResize)
    onCleanup(() => window.removeEventListener('resize', onResize))
  }
  const customMore = () => typeof props.more === 'function'
  const room = () => (typeof props.room === 'function' ? props.room(screen()) : (props.room ?? screen() - 128))
  const zoomOf = (view: DumbDockView) => props.zoom ?? (view === 'icons' ? 1.85 : 1)
  /** Сторона значка: не влезли все — ужимается до `minSize`, как Dock macOS, и только потом прячет лишнее */
  const size = createMemo(() => {
    const full = props.size ?? 48
    const least = Math.min(props.minSize ?? full, full)
    if (least === full) return full
    const count = props.groups.reduce((sum, g) => sum + g.items.length, 0) + (props.tools?.length ?? 0) + (customMore() ? 1 : 0)
    const cells = count + Math.max(0, zoomOf('icons') - 1) * 2.6
    const fits = Math.floor((room() - gap() - props.groups.length * (SEP + gap())) / cells - gap())
    return Math.max(least, Math.min(full, fits))
  })
  /** Место под значки: без служебных, черт и того, на сколько док вырастает под мышью */
  const roomFor = (view: DumbDockView, more: boolean) => {
    const own = (id: string) => (view === 'icons' ? size() : (known()[id] ?? size()))
    const extra = (props.tools ?? []).reduce((sum, t) => sum + own(t.id) + gap(), 0) + (more ? own(MORE) + gap() : 0)
    const swell = Math.max(0, zoomOf(view) - 1) * (size() + gap()) * 2.6
    return room() - gap() - extra - swell - props.groups.length * (SEP + gap())
  }
  const fit = (view: DumbDockView, more: boolean) =>
    fitGroups(
      props.groups.map((g) => ({
        items: g.items.map((i) => ({
          id: i.id,
          size: view === 'icons' || upright() ? size() : (known()[i.id] ?? GUESS),
          keep: i.fixed || i.id === props.active,
        })),
      })),
      gap(),
      roomFor(view, more),
    )
  const total = () => props.groups.reduce((sum, g) => sum + g.items.length, 0)
  /** Место под «ещё» отнимаем, только если без неё не влезло: иначе «+1» стоит там, где встал бы сам спрятанный */
  const fitted = (view: DumbDockView) => {
    const all = fit(view, customMore())
    return all.size === total() || customMore() || props.more === false ? all : fit(view, true)
  }
  const view = createMemo<DumbDockView>(() => {
    if (props.view !== 'auto') return props.view ?? 'icons'
    return fitted('labels').size === total() ? 'labels' : 'icons'
  })
  // Раскладку считаем заново на каждую смену значков и активного; тот же набор — не изменение
  const visible = createMemo(() => fitted(view()), {
    equals: (a, b) => a.size === b.size && [...a].every((id) => b.has(id)),
  })
  const hidden = createMemo(() => props.groups.flatMap((g) => g.items.filter((i) => !visible().has(i.id))), {
    equals: (a, b) => a.length === b.length && a.every((item, i) => sameItem(item, b[i]!)),
  })

  /**
   * Ряд, каким он стоит на экране. Записи, что не изменились, — прежними
   * объектами, а ряд без единой перемены — прежним массивом: потребитель
   * собирает значки заново на каждый чих, и новые объекты на каждый пересчёт
   * будили бы весь ряд ради того же самого.
   */
  const entries = createMemo((prev?: Entry[]): Entry[] => {
    const out: Entry[] = []
    const line = (id: string, label?: string) => {
      if (out.length) out.push({ kind: 'sep', id: `#sep:${id}`, label })
    }
    for (const g of props.groups) {
      const items = g.items.filter((i) => visible().has(i.id))
      // Пустая, но принимающая чужих остаётся чертой: иначе в неё не попасть
      if (!items.length && !g.accepts) continue
      line(g.id, g.label)
      for (const item of items) out.push({ kind: 'tile', id: item.id, item, group: g.id })
    }
    const more = customMore() || (props.more !== false && hidden().length > 0)
    const tools = props.tools ?? []
    if (more || tools.length) line('tools')
    if (more) out.push({ kind: 'more', id: MORE })
    for (const tool of tools) out.push({ kind: 'tool', id: tool.id, tool })
    if (!prev) return out
    const old = new Map(prev.map((e) => [e.id, e]))
    const next = out.map((e) => {
      const was = old.get(e.id)
      return was && sameEntry(was, e) ? was : e
    })
    return next.length === prev.length && next.every((e, i) => e === prev[i]) ? prev : next
  })

  /** Всё, что движок спрашивает в обработчиках: разом и без подписки */
  const slots = (index: number): number[] =>
    untrack(() => {
      const list = entries()
      const e = list[index]
      if (e?.kind !== 'tile') return []
      const seq = list.map((x): SlotEntry => (x.kind === 'tile' ? { group: x.group, fixed: x.item.fixed } : { group: null }))
      // Служебные — край ряда: за них не поставить
      const end = list.findIndex((x) => x.kind === 'more' || x.kind === 'tool')
      const limit = end < 0 ? list.length - 1 : end - 2
      const into = (id: string) => {
        if (!props.onMove) return false
        const g = byGroup().get(id)
        if (id === e.group) return g?.sortable !== false
        return g?.accepts === true || (Array.isArray(g?.accepts) && g.accepts.includes(e.group))
      }
      const found = slotsFor(seq, index, into, props.groups.map((g) => g.id)).filter((k) => k === index || k <= limit)
      return found.length > 1 || leaves(e.item) ? found : []
    })
  const move = (from: number, to: number) => {
    const list = entries()
    const e = list[from]
    if (e?.kind !== 'tile') return
    const rest = list.filter((_, i) => i !== from)
    const before = rest[to - 1]
    const after = rest[to]
    // Группа — по соседу; между двумя группами стоит черта, поэтому сосед один
    const own = (x: Entry | undefined) => (x?.kind === 'tile' ? x.group : undefined)
    const sepOf = (x: Entry | undefined) => (x?.kind === 'sep' ? x.id.slice(5) : undefined)
    const target = own(before) ?? own(after) ?? (byGroup().has(sepOf(before) ?? '') ? sepOf(before)! : props.groups.find((g) => g.accepts && !g.items.length)?.id) ?? e.group
    const order = (byGroup().get(target)?.items ?? []).map((i) => i.id).filter((id) => id !== e.id)
    const at =
      before?.kind === 'tile' && before.group === target
        ? order.indexOf(before.id) + 1
        : after?.kind === 'tile' && after.group === target
          ? order.indexOf(after.id)
          : order.length
    order.splice(at, 0, e.id)
    props.onMove?.({ id: e.id, from: e.group, to: target, order })
  }
  const close = (index: number) => {
    const e = entries()[index]
    if (e?.kind !== 'tile' || !leaves(e.item)) return
    if (e.item.pinned) props.onUnpin?.(e.item)
    else props.onClose?.(e.item)
  }

  const [listOpen, setListOpen] = createSignal(false)
  const [folder, setFolder] = createSignal<string | null>(null)
  let opened: string | null = null
  /** Соседняя папка закрывается уже ПОСЛЕ того, как открылась новая, — её «закрылась» не затирает */
  const onFolder = (id: string, open: boolean) => {
    if (open ? opened === id : opened !== id) return
    opened = open ? id : null
    setFolder(opened)
    props.onFolder?.(opened)
  }
  const expanded = (id: string) => (folder() === id ? 'true' : 'false')
  const folders = new Map<string, () => void>()
  const engine =
    typeof window === 'undefined'
      ? undefined
      : createDockEngine({
          side: () => untrack(side),
          size: () => untrack(size),
          gap: () => untrack(gap),
          pad: () => untrack(gap),
          zoom: () => untrack(() => zoomOf(view())),
          measured: () => untrack(() => view() === 'labels' && !upright()),
          named: () => untrack(() => view() === 'icons'),
          animate: () => untrack(() => props.animate),
          slots,
          removable: (i) =>
            untrack(() => {
              const e = entries()[i]
              return e?.kind === 'tile' && leaves(e.item)
            }),
          onLong: (i, event) =>
            untrack(() => {
              const e = entries()[i]
              if (e?.kind !== 'tile') return false
              if (props.onLongPress?.(e.item, event) === true) return true
              if (!e.item.items?.length) return false
              folders.get(e.id)?.()
              return true
            }),
          onHold: (i) => props.onDrag?.(i === null ? null : (entries()[i]?.id ?? null)),
          onMove: move,
          onRemove: close,
          onMeasure: (fresh) => {
            setKnown((was) => ({ ...was, ...Object.fromEntries(fresh.map(([el, px]) => [el.dataset.id ?? '', px])) }))
          },
        })
  onCleanup(() => engine?.destroy())
  const root = refCleanup((el: HTMLDivElement) => engine?.attach(el))
  createEffect(
    () => [entries().map((e) => e.id), view(), side(), size(), gap(), zoomOf(view())],
    () => { engine?.sync() },
  )
  createEffect(
    () => (folder() !== null ? 'hold' : listOpen() || (props.still ?? false)),
    (value) => { engine?.still(value) },
  )

  const cls = (part: keyof DumbDockClasses) => props.classes?.[part] ?? LOOK[view()][part]
  const animated = () => shouldAnimate(props.animate)
  const hintOf = (item: DumbDockItem) => item.hint ?? (item.items?.length ? String(item.items.length) : undefined)
  const title = (item: DumbDockItem) => [item.label, hintOf(item)].filter(Boolean).join(' · ')

  /** С клавиатуры: Alt+стрелки двигают, Delete закрывает */
  const onKey = (index: number, e: KeyboardEvent & { currentTarget: HTMLElement }) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      return close(index)
    }
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (!e.altKey || !step) return
    e.preventDefault()
    const places = slots(index)
    const to = places[places.indexOf(index) + step]
    if (to === undefined) return
    move(index, to)
    // Переставленный элемент браузер лишает фокуса
    const own = e.currentTarget
    const focused = document.activeElement as HTMLElement | null
    requestAnimationFrame(() => { if (focused && own.contains(focused)) focused.focus() })
  }

  const Tip = (p: { label: string; hint?: string; pinned?: boolean }) => (
    <span class={['dumb-dock-label', cls('label')]} aria-hidden="true">
      <span class="dumb-dock-name">
        {p.label}
        <Show when={p.hint}>
          <span class="dumb-dock-hint">{p.hint}</span>
        </Show>
      </span>
      <span class="dumb-dock-bye">{p.pinned ? (props.labels?.unpin ?? 'Открепить') : (props.labels?.close ?? 'Закрыть')}</span>
    </span>
  )

  const Body = (p: { id: string; title: string; class?: string; items?: readonly DumbDockItem[]; stack?: boolean; children: JSX.Element }) => (
    <DockBody
      id={p.id}
      title={p.title}
      side={side()}
      class={p.class}
      items={p.items}
      stack={p.stack}
      shown={folder() === p.id}
      folders={folders}
      onToggle={(open) => onFolder(p.id, open)}
      onOpen={(item, e) => props.onOpen?.(item, e)}
      action={(item) => props.leafAction?.(item)}
      face={props.face ?? DefaultFace}
      classes={{ folder: cls('folder'), leaf: cls('leaf') }}
    >
      {p.children}
    </DockBody>
  )

  const Tile = (p: { item: DumbDockItem; index: number }) => {
    const active = () => p.item.id === props.active
    return (
      <div
        class={['dumb-dock-tile group', cls('tile')]}
        data-dock="tile"
        data-id={p.item.id}
        data-active={active() ? '' : undefined}
        data-pinned={p.item.pinned ? '' : undefined}
        data-attention={p.item.attention ? '' : undefined}
        aria-current={active() ? 'page' : undefined}
        onClick={(e) => {
          if (!p.item.items?.length && !(e.target as Element).closest('[data-dock-nodrag]')) props.onOpen?.(p.item, e)
        }}
        onAuxClick={(e) => {
          if (e.button !== 1) return
          e.preventDefault()
          close(p.index)
        }}
        onContextMenu={(e) => props.onContextMenu?.(p.item, e)}
        onKeyDown={(e) => onKey(p.index, e)}
      >
        <Tip label={p.item.label} hint={hintOf(p.item)} pinned={p.item.pinned} />
        <Body id={p.item.id} title={p.item.label} class={cls('body')} items={p.item.items} stack={view() === 'icons'}>
          <Dynamic
            component={props.face ?? DefaultFace}
            item={p.item}
            view={view()}
            class={`dumb-dock-face ${cls('face')} ${view() === 'icons' ? (p.item.tone ?? 'bg-neutral text-neutral-content') : ''}`}
            aria-label={title(p.item)}
            aria-haspopup={p.item.items?.length ? 'dialog' : undefined}
            aria-expanded={p.item.items?.length ? expanded(p.item.id) : undefined}
            title={view() === 'labels' ? title(p.item) : undefined}
          >
            <Show
              when={p.item.image}
              fallback={<Show when={p.item.icon}><span class={[cls('icon'), p.item.icon, { 'scale-80': view() === 'icons' && !!p.item.caption }]} aria-hidden="true" /></Show>}
            >
              {(src) => <img src={src()} alt="" class={cls('icon')} draggable="false" />}
            </Show>
            <Show when={view() === 'labels'} fallback={<Show when={p.item.caption}><span class="text-[10px] leading-none font-semibold tabular-nums">{p.item.caption}</span></Show>}>
              {/* Без значка сжимать не до чего */}
              <Show when={!props.compactPinned || !p.item.pinned || !(p.item.icon || p.item.image)} fallback={p.item.caption}>
                <span class={cls('name')}>{p.item.label}</span>
              </Show>
            </Show>
            <Show when={p.item.badge !== undefined && p.item.badge !== ''}>
              <span class={cls('badge')}>{p.item.badge}</span>
            </Show>
          </Dynamic>
          <Show when={closable(p.item)}>
            <button
              type="button"
              class={['dumb-dock-close', cls('close')]}
              data-dock-nodrag=""
              title={props.labels?.close ?? 'Закрыть'}
              aria-label={`${props.labels?.close ?? 'Закрыть'}: ${p.item.label}`}
              onClick={() => close(p.index)}
            >
              <svg viewBox="0 0 10 10" class="size-2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                <path d="M2 2l6 6M8 2l-6 6" />
              </svg>
            </button>
          </Show>
        </Body>
        <Show when={p.item.open ?? active()}>
          <span class="dumb-dock-dot" aria-hidden="true" />
        </Show>
      </div>
    )
  }

  const Fixed = (p: { id: string; label: string; items?: readonly DumbDockItem[]; children: JSX.Element }) => (
    <div class={['dumb-dock-tile group', cls('tile')]} data-dock="tool" data-id={p.id}>
      <Tip label={p.label} />
      <Body id={p.id} title={p.label} items={p.items}>{p.children}</Body>
    </div>
  )
  const toolFace = () => `dumb-dock-face ${cls('face')} ${cls('tool')} ${view() === 'labels' ? 'px-2' : ''}`

  /** Непоместившееся папкой: те же плитки, что в доке */
  const MoreFolder = () => (
    <button type="button" class={toolFace()} aria-label={`${props.labels?.more ?? 'Ещё'}: ${hidden().length}`} aria-haspopup="dialog" aria-expanded={expanded(MORE)}>
      <span class="text-sm font-semibold tabular-nums">+{hidden().length}</span>
    </button>
  )

  /** Готовый список непоместившегося: Popover API и якорь daisyUI */
  const More = () => (
    <>
      <button
        type="button"
        class={toolFace()}
        popovertarget={`dock-${uid}`}
        style={{ 'anchor-name': `--dock-${uid}` }}
        aria-label={`${props.labels?.more ?? 'Ещё'}: ${hidden().length}`}
      >
        <span class="text-sm font-semibold tabular-nums">+{hidden().length}</span>
      </button>
      <ul
        id={`dock-${uid}`}
        popover
        class={`dropdown ${OPENS[side()]} dropdown-center max-h-[60vh] w-64 overflow-y-auto rounded-box border border-base-300 bg-base-100 p-1 text-base-content shadow-lg`}
        style={{ 'position-anchor': `--dock-${uid}` }}
        onToggle={(e) => { setListOpen((e as ToggleEvent).newState === 'open') }}
        onClick={(e) => e.currentTarget.hidePopover?.()}
      >
        <For each={hidden()} keyed={(i) => i.id}>
          {(item) => (
            <li onClick={(e) => props.onOpen?.(item(), e)}>
              <Dynamic component={props.face ?? DefaultFace} item={item()} view="labels" class="flex w-full cursor-pointer items-center gap-2 rounded-field px-3 py-2 text-left text-sm hover:bg-base-content/10 focus-visible:outline-2 focus-visible:outline-primary" aria-label={title(item())}>
                <Show when={item().icon}>
                  <span class={['size-4 shrink-0', item().icon]} aria-hidden="true" />
                </Show>
                <span class="truncate">{item().label}</span>
              </Dynamic>
            </li>
          )}
        </For>
      </ul>
    </>
  )

  return (
    <div
      ref={root}
      role="toolbar"
      aria-label={props['aria-label']}
      aria-orientation={upright() ? 'vertical' : 'horizontal'}
      class={['dumb-dock', cls('root'), props.class]}
      style={{ '--dumb-dock-size': `${size()}px`, '--dumb-dock-gap': `${gap()}px`, '--dumb-dock-pad': `${gap()}px` }}
      data-side={side()}
      data-view={view()}
      data-close={resolveCloseSide(props.closeSide)}
      data-animate={animated() ? '' : undefined}
    >
      <div class={['dumb-dock-plate', cls('plate')]} aria-hidden="true" />
      <For each={entries()} keyed={(e) => e.id}>
        {(entry, index) => {
          // Вид записи у ключа не меняется, содержимое — меняется: ветку выбираем по виду
          const is = (kind: Entry['kind']) => entry().kind === kind
          const tool = () => (entry() as Extract<Entry, { kind: 'tool' }>).tool
          return (
            <>
              <Show when={is('tile')}>
                <Tile item={(entry() as Extract<Entry, { kind: 'tile' }>).item} index={index()} />
              </Show>
              <Show when={is('sep')}>
                <div
                  class={['dumb-dock-sep', cls('sep')]}
                  data-dock="sep"
                  role="separator"
                  aria-label={(entry() as Extract<Entry, { kind: 'sep' }>).label}
                />
              </Show>
              <Show when={is('more')}>
                <Fixed id={MORE} label={props.moreLabel ?? `${props.labels?.more ?? 'Ещё'}: ${hidden().length}`} items={props.more === 'folder' ? hidden() : undefined}>
                  {typeof props.more === 'function' ? props.more(hidden) : props.more === 'folder' ? <MoreFolder /> : <More />}
                </Fixed>
              </Show>
              <Show when={is('tool')}>
                <Fixed id={entry().id} label={tool().label}>
                  <Show when={!tool().render} fallback={untrack(() => tool().render?.())}>
                    <button
                      type="button"
                      class={toolFace()}
                      aria-label={tool().label}
                      title={tool().label}
                      aria-pressed={tool().pressed === undefined ? undefined : tool().pressed ? 'true' : 'false'}
                      onClick={() => tool().onClick?.()}
                    >
                      <span class={[cls('icon'), tool().icon]} aria-hidden="true" />
                    </button>
                  </Show>
                </Fixed>
              </Show>
            </>
          )
        }}
      </For>
    </div>
  )
}
