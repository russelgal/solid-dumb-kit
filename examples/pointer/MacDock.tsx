// Dock macOS поверх DumbEdgePanel: значки растут к мыши и раздвигают соседей.
//
// Увеличение — чистая арифметика. Значок на расстоянии d от мыши вырастает в
// grow(d) раз, а стоит там, куда его сдвинула сумма ростов между ним и мышью, —
// это интеграл grow, spread(d). Точка под мышью при этом неподвижна, и значок не
// убегает из-под неё. Layout не читается: место дока снимает IntersectionObserver,
// когда мышь вошла, размеры значков известны, двигает их `transform`.
import { createMemo, createSignal, For } from 'solid-js'
import type { EdgePanelApi } from '@solid-dumb-kit/edge-panel'

const SIZE = 48
const GAP = 8
const PAD = 8
/** во сколько раз растёт значок под мышью */
const ZOOM = 1.9
/** докуда от мыши доходит увеличение, px */
const REACH = (SIZE + GAP) * 2.5

const grow = (d: number) => (Math.abs(d) >= REACH ? 1 : 1 + ((ZOOM - 1) * (1 + Math.cos((Math.PI * d) / REACH))) / 2)
const spread = (d: number) => {
  const near = Math.max(-REACH, Math.min(REACH, d))
  return d + ((ZOOM - 1) * (near + (REACH / Math.PI) * Math.sin((Math.PI * near) / REACH))) / 2
}

const APPS = [
  { name: 'Файлы', icon: 'icon-[ph--folder-fill]', tone: 'bg-info text-info-content' },
  { name: 'Почта', icon: 'icon-[ph--envelope-fill]', tone: 'bg-primary text-primary-content' },
  { name: 'Календарь', icon: 'icon-[ph--calendar-dots-fill]', tone: 'bg-error text-error-content' },
  { name: 'Заказы', icon: 'icon-[ph--shopping-cart-fill]', tone: 'bg-success text-success-content' },
  { name: 'Логистика', icon: 'icon-[ph--truck-fill]', tone: 'bg-warning text-warning-content' },
  { name: 'Банк', icon: 'icon-[ph--bank-fill]', tone: 'bg-secondary text-secondary-content' },
  { name: 'Отчёты', icon: 'icon-[ph--chart-bar-fill]', tone: 'bg-accent text-accent-content' },
  { name: 'Настройки', icon: 'icon-[ph--gear-fill]', tone: 'bg-neutral text-neutral-content' },
]
/** значки и булавка последней */
const WIDTH = PAD * 2 + (APPS.length + 1) * (SIZE + GAP) - GAP
const centerOf = (i: number) => PAD + i * (SIZE + GAP) + SIZE / 2

export function MacDock(props: { api: EdgePanelApi }) {
  const [left, setLeft] = createSignal<number | undefined>()
  const [mouse, setMouse] = createSignal<number | undefined>()
  /** мышь от левого края дока; пока место не снято или мыши нет — увеличивать нечего */
  const at = createMemo(() => {
    const x = mouse()
    const from = left()
    return x === undefined || from === undefined ? undefined : x - from
  })
  /** куда уехала точка дока, стоявшая в x */
  const moved = (x: number) => {
    const m = at()
    return m === undefined ? x : m + spread(x - m)
  }
  const track = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && !matchMedia('(prefers-reduced-motion: reduce)').matches) setMouse(e.clientX)
  }
  const enter = (e: PointerEvent & { currentTarget: HTMLElement }) => {
    const seen = new IntersectionObserver(([entry]) => {
      seen.disconnect()
      if (entry) setLeft(entry.boundingClientRect.left)
    })
    seen.observe(e.currentTarget)
    track(e)
  }

  const Tile = (tile: { i: number; name: string; icon: string; tone: string; pressed?: boolean; onClick?: () => void }) => {
    const scale = () => {
      const m = at()
      return m === undefined ? 1 : grow(centerOf(tile.i) - m)
    }
    return (
      <li
        class="group absolute bottom-2 transition-transform duration-100 ease-out"
        style={{ left: `${centerOf(tile.i) - SIZE / 2}px`, transform: `translateX(${moved(centerOf(tile.i)) - centerOf(tile.i)}px)` }}
      >
        <span
          class="pointer-events-none absolute bottom-full left-1/2 mb-2 rounded-field border border-base-300 bg-base-100 px-2.5 py-1 text-sm whitespace-nowrap text-base-content opacity-0 shadow-md group-hover:opacity-100 group-has-focus-visible:opacity-100"
          style={{ transform: `translate(-50%, ${-(scale() - 1) * SIZE}px)` }}
          aria-hidden="true"
        >
          {tile.name}
        </span>
        <button
          type="button"
          class={[
            'grid size-12 origin-bottom cursor-pointer place-items-center rounded-xl shadow transition-transform duration-100 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-base-content',
            tile.tone,
          ]}
          style={{ transform: `scale(${scale()})` }}
          aria-label={tile.name}
          aria-pressed={tile.pressed === undefined ? undefined : tile.pressed ? 'true' : 'false'}
          onClick={() => tile.onClick?.()}
        >
          <span class={['size-8', tile.icon]} aria-hidden="true" />
        </button>
      </li>
    )
  }

  return (
    <ul
      class="relative h-16"
      style={{ width: `${WIDTH}px` }}
      onPointerEnter={enter}
      onPointerMove={track}
      onPointerLeave={() => setMouse(undefined)}
    >
      {/* подложка тянется за крайними значками */}
      <li
        class="absolute inset-y-0 rounded-2xl border border-base-300 bg-base-100/85 shadow-lg backdrop-blur transition-[left,right] duration-100 ease-out"
        style={{ left: `${moved(0)}px`, right: `${WIDTH - moved(WIDTH)}px` }}
        aria-hidden="true"
      />
      <For each={APPS}>{(app, i) => <Tile i={i()} name={app.name} icon={app.icon} tone={app.tone} />}</For>
      <Tile
        i={APPS.length}
        name={props.api.pinned() ? 'Открепить' : 'Закрепить'}
        icon={props.api.pinned() ? 'icon-[ph--push-pin-slash]' : 'icon-[ph--push-pin]'}
        tone="bg-base-300 text-base-content"
        pressed={props.api.pinned()}
        onClick={props.api.toggle}
      />
    </ul>
  )
}
