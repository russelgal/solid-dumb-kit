// DumbSidebar — боковое меню «парящая пластина».
//
// В потоке стоит распорка, пластина лежит поверх неё: свёрнутое меню раскрывается по
// наведению и с клавиатуры, не сдвигая страницу. Подписи при сворачивании не
// убираются, а обрезаются шириной, поэтому значки не прыгают.
//
// Про роутер, права и память пакет не знает: свёрнуто ли меню и какие группы раскрыты,
// держит потребитель, ссылку рисует он же. Текущий пункт узнаётся по aria-current="page",
// как его ставит любой роутер.
import { Show, createEffect, createMemo, createSignal, createUniqueId, onSettled, useContext } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { injectStyle } from '@solid-dumb-kit/shared'
import { DockContext, InGroupContext, dockTimer, dockTip } from './dock'
import { swallowDropClick } from './DumbSidebarItems'
import { STYLES } from './styles'

/** Пауза перед раскрытием по наведению: курсор, пролетающий к странице, меню не дёргает */
const HOVER_DELAY_MS = 120

/** Класс строки меню — своей ссылке или кнопке; внутрь кладётся `DumbSidebarFace` */
export const DUMB_SIDE_ROW = 'dumb-side-row'
/** Класс «гаснет в рейке» — своему содержимому нижнего блока и строк */
export const DUMB_SIDE_FADE = 'dumb-side-fade'

export type DumbSidebarLabels = {
  /** подпись кнопки у развёрнутого меню */
  collapse?: string
  /** подпись кнопки у свёрнутого */
  pin?: string
  /** подсказка кнопки у развёрнутого меню */
  collapseTitle?: string
  /** подсказка кнопки у свёрнутого */
  pinTitle?: string
}

export type DumbSidebarProps = {
  /** меню свёрнуто до значков */
  rail?: boolean
  /** нажали «Свернуть» или «Закрепить»; не задан — кнопки нет */
  onRail?: (rail: boolean) => void
  /**
   * свёрнутое меню под курсором: `peek` (по умолчанию) раскрывается поверх страницы, `dock` стоит на месте —
   * значок подрастает, сбоку его подпись, а у группы окошко с её пунктами плиткой. Кнопка закрепления — внизу
   */
  hover?: 'peek' | 'dock'
  /** название навигации для программ чтения с экрана */
  label?: string
  /** тексты кнопки */
  labels?: DumbSidebarLabels
  /** класс значка кнопки; не задан — три линии */
  toggleIcon?: string
  /** «жидкое стекло» вместо плотной пластины; светлое или тёмное — по `color-scheme` темы */
  glass?: boolean
  /**
   * знак приложения в начале верхней строки — обычно ссылка на главную. С ним кнопка сворачивания становится значком
   * справа и в рейке гаснет: в рейке виден один знак, раскрытое меню кнопку возвращает
   */
  brand?: JSX.Element
  /** своё в верхней строке, справа от кнопки; в рейке гаснет */
  top?: JSX.Element
  /** блок, прижатый к низу */
  bottom?: JSX.Element
  /** правый клик где угодно по меню: открыть своё контекстное */
  onContextMenu?: (event: MouseEvent) => void
  /** класс и стиль корня — распорки: здесь же переопределяются переменные `--dumb-side-*` */
  class?: JSX.HTMLAttributes<HTMLDivElement>['class']
  style?: JSX.CSSProperties
  /** пункты: свои `<li>` или `DumbSidebarItems` */
  children: JSX.Element
}

export function DumbSidebar(props: DumbSidebarProps): JSX.Element {
  injectStyle('sidebar', STYLES)
  const [hovered, setHovered] = createSignal(false)
  const [keyboardInside, setKeyboardInside] = createSignal(false)
  const rail = () => props.rail === true
  const docked = () => rail() && props.hover === 'dock'
  const peek = () => rail() && !docked() && (hovered() || keyboardInside())
  const [opened, setOpened] = createSignal<string | null>(null)
  const { stop, touch, ...fly } = dockTimer(opened, setOpened)
  let tipBox: HTMLElement | undefined
  const tip = dockTip(() => tipBox, touch)
  createEffect(opened, (id) => tip.cover(id !== null))
  const top = createMemo(() => props.top)
  const brand = createMemo(() => props.brand)
  const toggleTitle = () =>
    rail()
      ? (props.labels?.pinTitle ?? 'Закрепить меню развёрнутым')
      : (props.labels?.collapseTitle ?? 'Свернуть меню до значков')
  const bottom = createMemo(() => props.bottom)
  let hoverTimer: ReturnType<typeof setTimeout> | undefined
  let nav: HTMLElement | undefined

  onSettled(() => {
    // Список длинный: текущий пункт может оказаться ниже видимой части
    nav?.querySelector('[aria-current="page"]')?.scrollIntoView?.({ block: 'center' })
    return () => {
      clearTimeout(hoverTimer)
      stop()
    }
  })

  const toggle = () => {
    clearTimeout(hoverTimer)
    setHovered(false)
    setKeyboardInside(false)
    fly.show(null)
    tip.hide()
    props.onRail?.(!rail())
  }

  return (
    // Наведение ловит распорка: пластина отстоит от края окна, и курсор у самого края в неё не попал бы
    <div
      class={['dumb-side', props.class]}
      style={props.style}
      data-rail={rail() && !peek() ? '' : undefined}
      data-peek={peek() ? '' : undefined}
      data-dock={docked() ? '' : undefined}
      data-glass={props.glass ? '' : undefined}
      onContextMenu={(e) => props.onContextMenu?.(e)}
      onMouseEnter={() => {
        if (!rail() || docked()) return
        clearTimeout(hoverTimer)
        hoverTimer = setTimeout(() => setHovered(true), HOVER_DELAY_MS)
      }}
      onMouseLeave={() => {
        clearTimeout(hoverTimer)
        setHovered(false)
      }}
    >
      <aside
        class="dumb-side-plate"
        // Только клавиатурный фокус: после щелчка он остаётся на ссылке, и меню зависло бы раскрытым
        onFocusIn={(e) => {
          if (!rail() || !(e.target as HTMLElement).matches(':focus-visible')) return
          if (docked()) tip.point(e.target)
          else setKeyboardInside(true)
        }}
        onFocusOut={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
          setKeyboardInside(false)
          tip.hide()
        }}
        onMouseOver={(e) => {
          if (docked()) tip.point(e.target)
        }}
        onMouseLeave={() => tip.hide()}
      >
        <Show when={props.onRail || top() || brand()}>
          <div class="dumb-side-top">
            <Show when={brand()}>
              <div class="dumb-side-brand">{brand()}</div>
              <Show when={props.onRail}>
                <button
                  type="button"
                  class={[DUMB_SIDE_ROW, 'dumb-side-toggle', DUMB_SIDE_FADE]}
                  aria-expanded={rail() ? 'false' : 'true'}
                  aria-label={toggleTitle()}
                  title={toggleTitle()}
                  onClick={toggle}
                >
                  <span class="dumb-side-icon">
                    <Show when={props.toggleIcon} fallback={<Glyph path="M4 6h16M4 12h16M4 18h16" />}>
                      <span class={props.toggleIcon} aria-hidden="true" />
                    </Show>
                  </span>
                </button>
              </Show>
            </Show>
            <Show when={props.onRail && !brand()}>
              <button
                type="button"
                class={DUMB_SIDE_ROW}
                aria-expanded={rail() ? 'false' : 'true'}
                title={toggleTitle()}
                onClick={toggle}
              >
                <DumbSidebarFace
                  icon={props.toggleIcon ?? <Glyph path="M4 6h16M4 12h16M4 18h16" />}
                  label={rail() ? (props.labels?.pin ?? 'Закрепить меню') : (props.labels?.collapse ?? 'Свернуть меню')}
                />
              </button>
            </Show>
            <Show when={top()}>
              <div class={['dumb-side-extra', DUMB_SIDE_FADE]}>{top()}</div>
            </Show>
          </div>
        </Show>
        <nav class="dumb-side-scroll" aria-label={props.label ?? 'Разделы'} ref={[(el) => { nav = el }, swallowDropClick]}>
          <DockContext value={{ on: docked, opened, ...fly }}>
            <ul class="dumb-side-list">{props.children}</ul>
          </DockContext>
        </nav>
        <Show when={bottom() || (docked() && brand() && props.onRail)}>
          <div class="dumb-side-bottom">
            {bottom()}
            {/* При знаке кнопка сворачивания живёт справа от него, а в доке справа места нет */}
            <Show when={docked() && brand() && props.onRail}>
              <button type="button" class={DUMB_SIDE_ROW} aria-expanded="false" onClick={toggle}>
                <DumbSidebarFace
                  icon={props.toggleIcon ?? <Glyph path="M4 6h16M4 12h16M4 18h16" />}
                  label={props.labels?.pin ?? 'Закрепить меню'}
                />
              </button>
            </Show>
          </div>
        </Show>
        <div class="dumb-side-tip" popover="manual" aria-hidden="true" ref={(el) => { tipBox = el }} />
      </aside>
    </div>
  )
}

export type DumbSidebarFaceProps = {
  /** класс значка (`icon-[solar--box-bold]`) или готовый узел: картинка, свой svg */
  icon: JSX.Element
  label: JSX.Element
  /** счётчик у значка; пусто и ноль — кружка нет, числа больше 99 — «99+» */
  badge?: number | string
}

/** Лицо строки: значок, счётчик и подпись — внутрь своей ссылки */
export function DumbSidebarFace(props: DumbSidebarFaceProps): JSX.Element {
  // Узел в пропе создаётся на каждое чтение — читаем один раз
  const icon = createMemo(() => props.icon)
  const badge = () => (typeof props.badge === 'number' && props.badge > 99 ? '99+' : props.badge)
  return (
    <>
      <span class="dumb-side-icon">
        <Show when={typeof icon() === 'string'} fallback={icon()}>
          <span class={icon() as string} aria-hidden="true" />
        </Show>
        <Show when={badge()}>
          <span class="dumb-side-badge">{badge()}</span>
        </Show>
      </span>
      <span class="dumb-side-label">{props.label}</span>
    </>
  )
}

export type DumbSidebarGroupProps = DumbSidebarFaceProps & {
  /** группа раскрыта */
  open?: boolean
  /** нажали заголовок */
  onToggle?: (open: boolean) => void
  /** внутри текущая страница: свёрнутая группа отмечена */
  active?: boolean
  /** подсказка заголовка: в рейке подписи не видно */
  title?: string
  /** класс шеврона; не задан — свой рисунок */
  chevronIcon?: string
  /** нажали на заголовок: сюда — `press` из `DumbSidebarItems`, чтобы переставлять и группы */
  onPress?: (event: PointerEvent) => void
  /** пункты группы: свои `<li>` или `DumbSidebarItems` */
  children: JSX.Element
}

export function DumbSidebarGroup(props: DumbSidebarGroupProps): JSX.Element {
  const dock = useContext(DockContext)
  const id = createUniqueId()
  const docked = () => dock?.on() === true
  const flying = () => docked() && dock?.opened() === id
  const open = () => (docked() ? flying() : props.open === true)
  let head: HTMLButtonElement | undefined
  let panel: HTMLElement | undefined
  let tail: HTMLElement | undefined

  createEffect(flying, (show) => {
    if (!panel || panel.matches(':popover-open') === show) return
    if (show) {
      // Больше трёх рядов по четыре — сетка шире, а не выше
      panel.toggleAttribute('data-wide', panel.querySelectorAll('li').length > 12)
      panel.toggleAttribute('data-warm', dock?.warm() === true)
      panel.showPopover?.()
      tail?.showPopover?.()
    }
    // Меню закрепили — у панели уже нет popover, и прятать нечего
    else if (panel.hasAttribute('popover')) {
      panel.hidePopover?.()
      if (tail?.isConnected) tail.hidePopover?.()
    }
  })

  return (
    // Окошко — потомок группы: пока курсор в нём, группа его не теряет
    <div
      class="dumb-side-group"
      data-open={props.open && !docked() ? '' : undefined}
      data-active={props.active ? '' : undefined}
      data-fly={flying() ? '' : undefined}
      onMouseEnter={() => {
        if (docked()) dock?.enter(id)
      }}
      onMouseLeave={() => {
        if (docked()) dock?.leave()
      }}
      onFocusOut={(e) => {
        if (flying() && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) dock?.show(null)
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !flying()) return
        e.stopPropagation()
        dock?.show(null)
        head?.focus()
      }}
    >
      <button
        type="button"
        class={[DUMB_SIDE_ROW, 'dumb-side-head']}
        ref={(el) => { head = el }}
        aria-expanded={open() ? 'true' : 'false'}
        title={docked() ? undefined : (props.title ?? (typeof props.label === 'string' ? props.label : undefined))}
        onClick={(e) => {
          if (!docked()) props.onToggle?.(!props.open)
          // Мышью окошко уже открыто наведением: щелчок его не прячет. С клавиатуры — туда и обратно
          else dock?.show(flying() && !e.detail ? null : id)
        }}
        onPointerDown={(e) => props.onPress?.(e)}
      >
        <DumbSidebarFace icon={props.icon} label={props.label} badge={props.badge} />
        <Show when={props.chevronIcon} fallback={<Glyph class="dumb-side-chevron" path="m6 9 6 6 6-6" />}>
          <span class={['dumb-side-chevron', props.chevronIcon]} aria-hidden="true" />
        </Show>
      </button>
      <div
        class="dumb-side-panel"
        popover={docked() ? 'manual' : undefined}
        ref={(el) => { panel = el }}
        onClick={(e) => {
          if (flying() && (e.target as Element).closest('a, button')) dock?.show(null)
        }}
      >
        <Show when={docked()}>
          <div class="dumb-side-fly-title">{props.title ?? (typeof props.label === 'string' ? props.label : undefined)}</div>
        </Show>
        <InGroupContext value={true}>
          <ul>{props.children}</ul>
        </InGroupContext>
      </div>
      <Show when={docked()}>
        <div class="dumb-side-tail" popover="manual" aria-hidden="true" ref={(el) => { tail = el }} />
      </Show>
    </div>
  )
}

function Glyph(props: { path: string; class?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      class={props.class}
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={props.path} />
    </svg>
  )
}
