// DumbEdgePanel — панель у края окна, как Dock macOS.
//
// Не закреплена — спрятана за краем и выезжает к мыши; закреплена — стоит всегда.
// Без мыши (телефон, планшет) её ведёт прокрутка: вниз — уходит, вверх — возвращается.
// Закрепление держит потребитель (`pinned` + `onPinnedChange`): ему решать, где
// его помнить — в браузере или в базе.
//
// Прячем через `transform`, а не `translate`: свойство `translate` остаётся
// потребителю — панель по центру (`left: 50%; translate: -50%`) прячется ровно так
// же, как панель во всю ширину.
import { createSignal, onCleanup, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { injectStyle, refCleanup, shouldAnimate } from '@solid-dumb-kit/shared'
import { createEdgeWatch, startsShown, type EdgeSide } from './edgeCore'

export type EdgePanelApi = {
  /** на экране ли панель: закреплена или выехала */
  shown: () => boolean
  pinned: () => boolean
  /** закрепить или открепить */
  toggle: () => void
}

export type DumbEdgePanelProps = {
  /** у какого края стоит; по умолчанию — снизу */
  side?: EdgeSide
  /** закреплена — видна всегда */
  pinned?: boolean
  /** нажали булавку; не задан — булавки нет */
  onPinnedChange?: (pinned: boolean) => void
  /** не прятать, даже если мышь ушла: открыто меню вне панели, тащат плашку. Открытое внутри панели она видит сама */
  busy?: () => boolean
  /** панель выехала или спряталась */
  onToggle?: (shown: boolean) => void
  /** дальше стольких px от края мышь считается ушедшей вглубь; по умолчанию 96 */
  deep?: number
  /** сколько мышь держится у края до показа, мс; по умолчанию 120 */
  showDelay?: number
  /** через сколько после ухода мыши прятать, мс; по умолчанию 450 */
  hideDelay?: number
  /** за сколько панель выезжает, мс; по умолчанию 260 */
  showDuration?: number
  /** за сколько уезжает, мс; по умолчанию 390 — уход мягче появления: плавный разгон вместо рывка в первых кадрах */
  hideDuration?: number
  /** `false` — без движения; не задан — по системной настройке */
  animate?: boolean
  /** классы значков булавки — свой набор даёт потребитель */
  icons?: { pin?: string; unpin?: string }
  /** подписи булавки */
  labels?: { pin?: string; unpin?: string }
  role?: JSX.HTMLAttributes<HTMLDivElement>['role']
  'aria-label'?: string
  class?: JSX.HTMLAttributes<HTMLDivElement>['class']
  style?: JSX.CSSProperties
  /** содержимое; функцией — если своей разметке нужны состояние и булавка */
  children: JSX.Element | ((api: EdgePanelApi) => JSX.Element)
}

// :where() — нулевая специфичность, слой components — ниже утилит Tailwind: место панели перебивается любым классом
// потребителя. Без слоя стили лежали вне слоёв и побеждали утилиты (`absolute`, `relative`) при любой специфичности.
// Уход — своей кривой: у появления резкий старт и мягкий финиш, и на уходе панель за два кадра пролетала больше половины пути —
// край «пропадал», а не уезжал.
// --dumb-edge-away — запас за краем, чтобы из-за него не выглядывала тень.
const STYLES = `
@layer theme, base, components, utilities;
@layer components {
  :where(.dumb-edge) { position: fixed; z-index: 40 }
  :where(.dumb-edge[data-side=top]) { inset: 0 0 auto }
  :where(.dumb-edge[data-side=bottom]) { inset: auto 0 0 }
  :where(.dumb-edge[data-side=left]) { inset: 0 auto 0 0 }
  :where(.dumb-edge[data-side=right]) { inset: 0 0 0 auto }
  .dumb-edge[data-animate] { transition: transform var(--dumb-edge-show, 260ms) cubic-bezier(.16, 1, .3, 1) }
  .dumb-edge[data-animate][data-away] { transition: transform var(--dumb-edge-hide, 390ms) cubic-bezier(.4, 0, .2, 1) }
  .dumb-edge[data-away][data-side=top] { transform: translateY(calc(-100% - var(--dumb-edge-away, 3.5rem))) }
  .dumb-edge[data-away][data-side=bottom] { transform: translateY(calc(100% + var(--dumb-edge-away, 3.5rem))) }
  .dumb-edge[data-away][data-side=left] { transform: translateX(calc(-100% - var(--dumb-edge-away, 3.5rem))) }
  .dumb-edge[data-away][data-side=right] { transform: translateX(calc(100% + var(--dumb-edge-away, 3.5rem))) }
}
`

const ms = (value: number | undefined) => (value === undefined ? undefined : `${value}ms`)

export function DumbEdgePanel(props: DumbEdgePanelProps): JSX.Element {
  injectStyle('edge-panel', STYLES)
  const side = () => props.side ?? 'bottom'
  const [out, setOut] = createSignal(startsShown())
  const pinned = () => props.pinned === true
  const shown = () => pinned() || out()

  const watch =
    typeof window === 'undefined'
      ? undefined
      : createEdgeWatch({
          side: () => untrack(side),
          busy: () => untrack(() => !!props.busy?.()),
          deep: () => untrack(() => props.deep),
          showDelay: () => untrack(() => props.showDelay),
          hideDelay: () => untrack(() => props.hideDelay),
          onChange: (value) => {
            setOut(value)
            if (!untrack(pinned)) props.onToggle?.(value)
          },
        })
  onCleanup(() => watch?.destroy())
  const root = refCleanup((el: HTMLDivElement) => watch?.attach(el))

  const toggle = () => {
    // Открепили — не выдёргиваем из-под руки: спрячется, когда мышь уйдёт или пролистнут вниз
    if (pinned()) watch?.show()
    props.onPinnedChange?.(!pinned())
  }
  const api: EdgePanelApi = { shown, pinned, toggle }
  const label = () => (pinned() ? (props.labels?.unpin ?? 'Скрывать, пока не нужна') : (props.labels?.pin ?? 'Закрепить'))
  const icon = () => (pinned() ? props.icons?.unpin : props.icons?.pin)
  const content = () => (typeof props.children === 'function' ? props.children(api) : props.children)

  return (
    <div
      ref={root}
      role={props.role}
      aria-label={props['aria-label']}
      class={['dumb-edge', props.class]}
      style={{ '--dumb-edge-show': ms(props.showDuration), '--dumb-edge-hide': ms(props.hideDuration), ...props.style }}
      data-side={side()}
      data-pinned={pinned() ? '' : undefined}
      data-away={shown() ? undefined : ''}
      data-animate={shouldAnimate(props.animate) ? '' : undefined}
    >
      {content()}
      {props.onPinnedChange ? (
        <button
          type="button"
          class="dumb-edge-pin btn btn-ghost btn-sm btn-square"
          aria-pressed={pinned() ? 'true' : 'false'}
          aria-label={label()}
          title={label()}
          onClick={toggle}
        >
          {icon() ? <span class={['size-4', icon()]} aria-hidden="true" /> : <span aria-hidden="true">{pinned() ? '📍' : '📌'}</span>}
        </button>
      ) : null}
    </div>
  )
}
