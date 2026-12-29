// Папка дока: подпункты значка плитками рядом с ним, с хвостиком. Открывается щелчком,
// долгим нажатием (о нём знает движок) и стрелкой от дока; закрывает платформа — `popover`.
import { createMemo, createSignal, flush, For, onCleanup, Show, untrack } from 'solid-js'
import { Dynamic, type JSX } from '@solidjs/web'
import type { EdgeSide } from '@solid-dumb-kit/edge-panel'
import { refCleanup } from '@solid-dumb-kit/shared'
import type { DumbDockFaceProps, DumbDockItem, DumbDockLeafAction } from './DumbDock'
import { folderPlace, TAIL } from './dockMath'

/** Слоёв в стопке не больше: тоньше двух пикселей их не различить */
const STACK_MAX = 5
/** Один пустой список на все значки без подпунктов: новый `[]` на каждый пересчёт — UNSTABLE_MEMO_OUTPUT */
const NO_ITEMS: readonly DumbDockItem[] = []

/** Листов в стопке — по числу подпунктов, и верхний — сама плитка. Подпункт один — слой всё равно есть: иначе папку не отличить от ссылки */
const layersOf = (items: number) => Math.min(Math.max(items - 1, 1), STACK_MAX)

/** Слой стопки и белая линия под ним. Слоёв меньше `at` — ложится ровно под последний */
const layer = (at: number) => {
  const nth = `min(${at}, var(--dumb-dock-stack))`
  const shift = `${nth} * (min(3.5px, var(--dumb-dock-peek) / var(--dumb-dock-stack)) + 1.3px)`
  const shadow = (more: string, color: string) =>
    `calc(var(--dumb-dock-x) * (${shift} + ${more})) calc(var(--dumb-dock-y) * (${shift} + ${more})) 0 calc(${nth} * -1.3px + ${more}) ${color}`
  const tone = `color-mix(in oklab, var(--dumb-dock-tone, var(--color-neutral, #555)) calc(85% - 40% * (${nth} - 1) / var(--dumb-dock-stack)), white)`
  return `${shadow('0px', tone)}, ${shadow('.5px', '#fffb')}`
}

export const FOLDER_STYLES = `
  .dumb-dock { --dumb-dock-x: 0; --dumb-dock-y: -1; --dumb-dock-peek: 12px }
  .dumb-dock[data-side=top] { --dumb-dock-y: 1 }
  .dumb-dock[data-side=left] { --dumb-dock-x: 1; --dumb-dock-y: 0; --dumb-dock-peek: 10px }
  .dumb-dock[data-side=right] { --dumb-dock-x: -1; --dumb-dock-y: 0; --dumb-dock-peek: 10px }
  .dumb-dock[data-view=icons] [data-stack] > .dumb-dock-face { box-shadow: 0 0 0 1px #fffb, ${Array.from({ length: STACK_MAX }, (_, i) => layer(i + 1)).join(', ')}, 0 4px 6px -1px #0002 }
  .dumb-dock-folder { inset: auto; margin: 0; border: 0; padding: 1rem; overflow: visible; width: min(var(--dumb-dock-cols) * 6rem + 2rem, 100vw - 1rem); border-radius: 1.75rem; transition: opacity .15s ease-out }
  @starting-style { .dumb-dock-folder:popover-open { opacity: 0 } }
  @media (prefers-reduced-motion: reduce) { .dumb-dock-folder { transition: none } }
  .dumb-dock-folder-title { padding-bottom: .75rem; text-align: center; font-size: 1rem; line-height: 1.5; font-weight: 600 }
  .dumb-dock-folder ul { display: grid; grid-template-columns: repeat(auto-fill, 6rem); justify-content: center; row-gap: .25rem; max-height: calc(100dvh - 12rem); margin: 0; padding: 0; list-style: none }
  .dumb-dock-leaf { display: flex; flex-direction: column; align-items: center; gap: .375rem; box-sizing: border-box; width: 100%; height: 100%; padding: .375rem .25rem; border-radius: 1rem; outline: none; cursor: pointer; text-align: center; font-size: .75rem; line-height: 1.35; font-weight: 500 }
  .dumb-dock-leaf:hover, [data-aimed] > .dumb-dock-leaf { background: color-mix(in oklab, currentColor 10%, transparent) }
  .dumb-dock-leaf-tile { display: grid; place-items: center; flex: none; width: 3.5rem; height: 3.5rem }
  .dumb-dock-leaf-tile > * { width: 1.875rem; height: 1.875rem }
  .dumb-dock-leaf:is(:focus-visible, [aria-current=page]) > .dumb-dock-leaf-tile { outline: 2px solid currentColor; outline-offset: 2px }
  .dumb-dock-folder li { position: relative }
  .dumb-dock-leaf-action { position: absolute; top: 0; right: .5rem; display: grid; place-items: center; width: 1.5rem; height: 1.5rem; border-radius: 50%; cursor: pointer; opacity: 0; color: var(--color-base-content, currentColor); background: var(--color-base-100, #fff); box-shadow: 0 1px 4px #0004; transition: opacity .15s }
  .dumb-dock-leaf-action > span { width: 1rem; height: 1rem }
  .dumb-dock-folder li:hover > .dumb-dock-leaf-action, .dumb-dock-leaf-action:is([aria-pressed=true], :focus-visible) { opacity: 1 }
  .dumb-dock-leaf-action:focus-visible { outline: 2px solid currentColor; outline-offset: 1px }
  @media (hover: none) { .dumb-dock-leaf-action { opacity: 1 } }
  .dumb-dock-leaf-name { width: 100%; text-wrap: balance; overflow-wrap: break-word }
  .dumb-dock-tail { position: absolute; top: 100%; left: var(--dumb-dock-tail); width: 1.5rem; height: ${TAIL}px; translate: -50% 0; background: inherit; clip-path: polygon(0 0, 100% 0, 50% 100%) }
  [data-side=top] > .dumb-dock-tail { top: auto; bottom: 100%; clip-path: polygon(0 100%, 100% 100%, 50% 0) }
  :is([data-side=left], [data-side=right]) > .dumb-dock-tail { top: var(--dumb-dock-tail); left: auto; right: 100%; width: ${TAIL}px; height: 1.5rem; translate: 0 -50%; clip-path: polygon(100% 0, 100% 100%, 0 50%) }
  [data-side=right] > .dumb-dock-tail { right: auto; left: 100%; clip-path: polygon(0 0, 0 100%, 100% 50%) }
`

/** Ключ стрелки, которая ведёт от дока в папку */
const AWAY: Record<EdgeSide, string> = { bottom: 'ArrowUp', top: 'ArrowDown', left: 'ArrowRight', right: 'ArrowLeft' }

/**
 * Тело значка: растёт к мыши. Есть подпункты — щелчок открывает папку, а не ссылку.
 * CSS-якоря у папки нет: значок стоит на `transform`, а якорь его не видит, — место
 * снимается один раз, на открытии.
 */
export function DockBody(props: {
  id: string
  title: string
  side: EdgeSide
  class?: string
  /** Подпункты; нет — обычный значок */
  items?: readonly DumbDockItem[]
  /** Показать их слоями под значком */
  stack?: boolean
  shown: boolean
  /** Сюда кладётся «открыть»: о долгом нажатии знает движок */
  folders: Map<string, () => void>
  onToggle: (open: boolean) => void
  onOpen?: (item: DumbDockItem, e: MouseEvent) => void
  action: (item: DumbDockItem) => DumbDockLeafAction | undefined
  face: (props: DumbDockFaceProps) => JSX.Element
  classes: { folder: string; leaf: string }
  children: JSX.Element
}) {
  const [place, setPlace] = createSignal({ left: 0, top: 0, tail: 0 })
  /** Подпункт под указателем, пока кнопку держат: у захваченного указателя своего `:hover` нет */
  const [aimed, setAimed] = createSignal<string>()
  const items = createMemo(() => props.items ?? NO_ITEMS)
  let body: HTMLElement | undefined
  let panel: HTMLDivElement | undefined
  /** Чем нажали: пока не отпустили, указатель держит папка */
  let pressed: number | undefined
  /** Нажали при открытой папке: щелчок её закрывает, а не открывает снова */
  let wasOpen = false

  const open = () => {
    if (!body || !panel?.isConnected || props.shown) return
    panel.showPopover()
    // Отпустят кнопку — браузер счёл бы это щелчком мимо и закрыл только что открытое
    if (pressed !== undefined) panel.setPointerCapture(pressed)
    pressed = undefined
    // Плитки нужны до замера: место — по настоящему размеру папки, всё в одном кадре
    flush()
    const face = body.getBoundingClientRect()
    const dock = body.closest('.dumb-dock')?.getBoundingClientRect() ?? face
    setPlace(folderPlace(props.side, face, dock, { width: panel.offsetWidth, height: panel.offsetHeight }, { width: window.innerWidth, height: window.innerHeight }))
  }
  // Ключ у значка один на всю жизнь: ряд ключуется им же
  const id = untrack(() => props.id)
  const { folders, onToggle } = untrack(() => ({ folders: props.folders, onToggle: props.onToggle }))
  folders.set(id, open)
  onCleanup(() => {
    folders.delete(id)
    // Открытую папку убрали вместе со значком («+N» стал не нужен): браузер о закрытии уже не скажет
    queueMicrotask(() => onToggle(false))
  })

  const enter = () => panel?.querySelector<HTMLElement>('a, button')?.focus()
  /** Раньше ссылки: её переход решает роутер, а он отменённый щелчок не трогает */
  const onClick = (e: MouseEvent) => {
    const target = e.target as Element
    if (!items().length || target.closest('[data-dock-nodrag]')) return
    // С модификатором ссылка открывается в новой вкладке, как любая
    if ((e.metaKey || e.ctrlKey || e.shiftKey) && target.closest('a')) return
    e.preventDefault()
    if (!wasOpen) open()
    wasOpen = false
    // Enter на значке — сразу к первому подпункту
    if (!e.detail) enter()
  }
  const attach = refCleanup((el: HTMLElement) => {
    body = el
    el.addEventListener('click', onClick, true)
    return () => el.removeEventListener('click', onClick, true)
  })
  const release = () => { pressed = undefined }
  const leafAt = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-leaf]')

  return (
    <>
      <div
        ref={attach}
        class={['dumb-dock-body', props.class]}
        data-stack={props.stack && items().length ? '' : undefined}
        style={{ '--dumb-dock-stack': props.stack && items().length ? layersOf(items().length) : undefined }}
        onPointerDown={(e) => {
          pressed = e.pointerId
          wasOpen = props.shown
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(e) => {
          // Палец шлёт его вслед за долгим нажатием: папка уже открыта, меню поверх неё не нужно
          if (!props.shown) return
          e.preventDefault()
          e.stopPropagation()
        }}
        onKeyDown={(e) => {
          if (!items().length || e.altKey || e.key !== AWAY[props.side]) return
          e.preventDefault()
          release()
          open()
          enter()
        }}
      >
        {props.children}
      </div>
      <Show when={items().length}>
        <div
          ref={(el) => { panel = el }}
          popover="auto"
          role="dialog"
          aria-label={props.title}
          data-dock-nodrag=""
          data-dock-folder=""
          data-side={props.side}
          class={['dumb-dock-folder', props.classes.folder]}
          style={{
            left: `${place().left}px`,
            top: `${place().top}px`,
            '--dumb-dock-tail': `${place().tail}px`,
            // До дюжины — по четыре в ряд, больше — по семь: растёт вширь, а не во всю высоту окна
            '--dumb-dock-cols': Math.min(items().length, items().length > 12 ? 7 : 4),
          }}
          onContextMenu={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          onPointerMove={(e) => {
            if (panel?.hasPointerCapture(e.pointerId)) setAimed(leafAt(e)?.dataset.leaf)
          }}
          onPointerUp={(e) => {
            if (!panel?.hasPointerCapture(e.pointerId)) return
            const under = document.elementFromPoint(e.clientX, e.clientY)
            const leaf = leafAt(e)?.querySelector<HTMLElement>('a, button')
            if (leaf) leaf.click()
            else if (!panel.contains(under) && !body?.contains(under)) panel.hidePopover()
          }}
          onLostPointerCapture={() => setAimed(undefined)}
          onBeforeToggle={(e) => props.onToggle(e.newState === 'open')}
        >
          <Show when={props.shown}>
            <div class="dumb-dock-folder-title">{props.title}</div>
            <ul>
              <For each={items()} keyed={(item) => item.id}>
                {(item) => (
                  <li
                    data-leaf={item().id}
                    data-aimed={aimed() === item().id ? '' : undefined}
                    onClick={(e) => {
                      panel?.hidePopover()
                      if (!(e.target as Element).closest('.dumb-dock-leaf-action')) props.onOpen?.(item(), e)
                    }}
                  >
                    <Dynamic component={props.face} item={item()} view="icons" class="dumb-dock-leaf" aria-label={item().label}>
                      <span class={['dumb-dock-leaf-tile', props.classes.leaf, item().tone ?? 'bg-neutral text-neutral-content']} aria-hidden="true">
                        <Show when={item().image} fallback={<span class={item().icon} />}>
                          {(src) => <img src={src()} alt="" draggable="false" />}
                        </Show>
                      </span>
                      <span class="dumb-dock-leaf-name">{item().label}</span>
                    </Dynamic>
                    <Show when={props.action(item())}>
                      {(action) => (
                        <button
                          type="button"
                          class="dumb-dock-leaf-action"
                          title={action().label}
                          aria-label={`${action().label}: ${item().label}`}
                          aria-pressed={action().pressed ? 'true' : 'false'}
                          onClick={() => action().onClick()}
                        >
                          <span class={action().icon} aria-hidden="true" />
                        </button>
                      )}
                    </Show>
                  </li>
                )}
              </For>
            </ul>
            <span class="dumb-dock-tail" aria-hidden="true" />
          </Show>
        </div>
      </Show>
    </>
  )
}
