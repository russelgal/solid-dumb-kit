// Dock macOS поверх DumbEdgePanel: значки растут к мыши и раздвигают соседей.
//
// Увеличение — чистая арифметика. Значок на расстоянии d от мыши вырастает в
// grow(d) раз, а стоит там, куда его сдвинула сумма ростов между ним и мышью, —
// это интеграл grow, spread(d). Точка под мышью при этом неподвижна, и значок не
// убегает из-под неё. Layout не читается: место дока снимает IntersectionObserver,
// когда мышь подошла к краю, размеры значков известны, двигает их `transform`.
//
// Мышь слушаем на всём окне, а не на доке, и считаем одну координату — вдоль дока.
// Выше курсор, ниже или за краем окна — всё равно; сбоку от дока растёт крайний
// значок. Поперёк проверяем только, что мышь в полосе у своего края: закреплённый
// док не должен шевелиться, пока работают в середине страницы.
//
// За мышью док идёт сразу, без CSS-переходов: с ними волна отстаёт от курсора, и
// растёт не тот значок, что под ним. Плавно меняется одна сила увеличения —
// поэтому плавны подход и уход, а не само слежение.
//
// Покадровое — мимо сигналов: один проход арифметики за кадр и `transform` прямо в
// те элементы, что сдвинулись. Через граф Solid каждое движение мыши перебирало бы
// привязки всех значков, хотя шевелятся ближние.
import { For, onSettled } from 'solid-js'
import { createExitPoint, type EdgePanelApi, type EdgeSide } from '@solid-dumb-kit/edge-panel'

const SIZE = 48
const GAP = 8
const PAD = 8
/** во сколько раз растёт значок под мышью */
const ZOOM = 1.9
/** докуда вдоль дока доходит увеличение, px */
const REACH = (SIZE + GAP) * 2.5
/** полоса у края окна, в которой док держит мышь, px */
export const DOCK_DEEP = 160
/** берёт раньше, чем отпускает: мышь на самой границе не дёргает док туда-сюда */
const DOCK_TAKE = 128
/** за сколько мс сила проходит две трети пути; до конца — втрое дольше */
const EASE = 110

/** прибавка роста и её сумма на пути d — для полной силы */
const grow = (d: number) => (Math.abs(d) >= REACH ? 0 : ((ZOOM - 1) * (1 + Math.cos((Math.PI * d) / REACH))) / 2)
const spread = (d: number) => {
  const near = Math.max(-REACH, Math.min(REACH, d))
  return ((ZOOM - 1) * (near + (REACH / Math.PI) * Math.sin((Math.PI * near) / REACH))) / 2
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
const COUNT = APPS.length + 1
const LENGTH = PAD * 2 + COUNT * (SIZE + GAP) - GAP
const centerOf = (i: number) => PAD + i * (SIZE + GAP) + SIZE / 2

/** Что у каждого края своё: где стоит значок, откуда растёт, куда смотрит подпись.
 *  `before:` тянет кнопку до края окна: мышь, упёртая в край, попадает по значку */
const LOOK: Record<EdgeSide, { list: string; tile: string; button: string; label: string; out: 1 | -1 }> = {
  bottom: {
    list: 'h-16',
    tile: 'bottom-2',
    button: 'origin-bottom before:inset-x-0 before:top-full before:h-4',
    label: 'bottom-full left-1/2 mb-2',
    out: -1,
  },
  top: {
    list: 'h-16',
    tile: 'top-2',
    button: 'origin-top before:inset-x-0 before:bottom-full before:h-4',
    label: 'top-full left-1/2 mt-2',
    out: 1,
  },
  left: {
    list: 'w-16',
    tile: 'left-2',
    button: 'origin-left before:inset-y-0 before:right-full before:w-4',
    label: 'left-full top-1/2 ml-2',
    out: 1,
  },
  right: {
    list: 'w-16',
    tile: 'right-2',
    button: 'origin-right before:inset-y-0 before:left-full before:w-4',
    label: 'right-full top-1/2 mr-2',
    out: -1,
  },
}

export function MacDock(props: { side: EdgeSide; api: EdgePanelApi }) {
  const look = () => LOOK[props.side]
  const upright = () => props.side === 'left' || props.side === 'right'

  /** разметка списка: первой — подложка, дальше значки по порядку */
  let list: HTMLElement | undefined
  onSettled(() => {
    let width = window.innerWidth
    let height = window.innerHeight
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const exit = createExitPoint()
    let seen: IntersectionObserver | undefined
    /** начало дока в окне; пока не снято — увеличивать нечего */
    let from: number | undefined
    let near = false
    /** сила увеличения, 0…1: гаснет, когда мышь отходит от края */
    let now = 0
    let goal = 0
    let frame = 0
    let last = 0
    /** где мышь на самом деле и насколько волна от неё отстала: в работе — ноль */
    let real = 0
    let lag = 0
    /** мышь за окном: браузер о ней молчит, вернуться может где угодно */
    let gone = false
    let shown: Element | null | undefined

    /** что уже записано: значки вдали от мыши стоят, трогать их незачем */
    const written = new WeakMap<Element, string>()
    const write = (el: Element | null | undefined, value: string) => {
      if (!el || (written.get(el) ?? '') === value) return
      written.set(el, value)
      ;(el as HTMLElement).style.transform = value
    }
    const paint = () => {
      if (!list) return
      const [plate, ...tiles] = list.children
      const axis = upright() ? 'translateY' : 'translateX'
      const across = upright() ? 'translateX' : 'translateY'
      // мышь вдоль дока, не дальше середины крайних значков
      const at = from === undefined ? undefined : Math.max(centerOf(0), Math.min(centerOf(COUNT - 1), real + lag - from))
      const force = at === undefined ? 0 : now
      const shift = (x: number) => force * spread(x - (at ?? 0))
      tiles.forEach((tile, i) => {
        const up = force * grow(centerOf(i) - (at ?? 0))
        write(tile, force ? `${axis}(${shift(centerOf(i)).toFixed(2)}px)` : '')
        write(tile.lastElementChild, up ? `scale(${(1 + up).toFixed(4)})` : '')
        write(tile.firstElementChild, up ? `${across}(${(look().out * up * SIZE).toFixed(2)}px)` : '')
      })
      // подложка тянется за крайними значками
      const edges = `${shift(0).toFixed(2)}px ${(-shift(LENGTH)).toFixed(2)}px`
      if (plate && (written.get(plate) ?? '') !== edges) {
        written.set(plate, edges)
        ;(plate as HTMLElement).style[upright() ? 'insetBlock' : 'insetInline'] = edges
      }
      // подпись — над ближним значком и только пока мышь рядом, а не пока значки опадают
      const label = !near || at === undefined ? null : tiles[Math.round((at - centerOf(0)) / (SIZE + GAP))]?.firstElementChild
      if (label !== shown) {
        shown?.removeAttribute('data-shown')
        label?.setAttribute('data-shown', '')
        shown = label
      }
    }
    const step = (time: number) => {
      // время кадра бывает раньше момента, когда мышь вошла: без нуля первый кадр шёл бы назад
      const rest = Math.exp(-Math.max(0, Math.min(50, time - last)) / EASE)
      last = time
      now = goal + (now - goal) * rest
      if (Math.abs(goal - now) < 0.004) now = goal
      lag = Math.abs(lag) < 0.5 ? 0 : lag * rest
      paint()
      frame = now === goal && !lag ? 0 : requestAnimationFrame(step)
    }
    /** событий мыши за кадр сколько угодно, проход — один */
    const draw = () => {
      goal = near && !calm.matches ? 1 : 0
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
    const locate = () => {
      seen?.disconnect()
      if (!list) return
      seen = new IntersectionObserver(([entry], self) => {
        self.disconnect()
        if (!entry) return
        from = upright() ? entry.boundingClientRect.top : entry.boundingClientRect.left
        draw()
      })
      seen.observe(list)
    }
    const depthOf = (e: { clientX: number; clientY: number }) =>
      ({ top: e.clientY, bottom: height - e.clientY, left: e.clientX, right: width - e.clientX })[props.side]
    const track = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const left = e.type === 'pointerleave'
      if (!left) exit.move(e)
      const place = left ? exit.leave(e, width, height) : e
      const inside = depthOf(place) < (near ? DOCK_DEEP : DOCK_TAKE)
      if (inside && !near) locate()
      if (inside) {
        const spot = upright() ? place.clientY : place.clientX
        // вернулась в другом месте, а значки ещё выросшие — волна доезжает, а не прыгает
        if ((gone || !near) && now > 0) lag += real - spot
        real = spot
      }
      gone = left
      if (!inside && !near) return
      near = inside
      draw()
    }
    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      near = false
      draw()
    }
    const page = document.documentElement
    page.addEventListener('pointermove', track, { passive: true })
    // за окном браузер о мыши молчит: док замирает там, где она вышла
    page.addEventListener('pointerleave', track)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      seen?.disconnect()
      page.removeEventListener('pointermove', track)
      page.removeEventListener('pointerleave', track)
      window.removeEventListener('resize', resize)
    }
  })

  const Tile = (tile: { i: number; name: string; icon: string; tone: string; pressed?: boolean; onClick?: () => void }) => (
    <li
      class={['group absolute', look().tile]}
      style={{ [upright() ? 'top' : 'left']: `${centerOf(tile.i) - SIZE / 2}px` }}
    >
      <span
        class={[
          'pointer-events-none absolute z-10 rounded-field border border-base-300 bg-base-100 px-2.5 py-1 text-sm whitespace-nowrap text-base-content shadow-md opacity-0 transition-opacity duration-200 group-has-focus-visible:opacity-100 data-shown:opacity-100',
          look().label,
          // не `transform`: им подпись поднимается вместе со значком
          upright() ? '-translate-y-1/2' : '-translate-x-1/2',
        ]}
        aria-hidden="true"
      >
        {tile.name}
      </span>
      <button
        type="button"
        class={[
          'relative grid size-12 cursor-pointer place-items-center rounded-xl bg-linear-to-b from-white/25 to-black/10 shadow-md before:absolute focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-base-content',
          look().button,
          tile.tone,
        ]}
        aria-label={tile.name}
        aria-pressed={tile.pressed === undefined ? undefined : tile.pressed ? 'true' : 'false'}
        onClick={() => tile.onClick?.()}
      >
        <span class={['size-8', tile.icon]} aria-hidden="true" />
      </button>
    </li>
  )

  return (
    <ul ref={(el) => (list = el)} class={['relative', look().list]} style={{ [upright() ? 'height' : 'width']: `${LENGTH}px` }}>
      {/* подложка тянется за крайними значками */}
      <li
        class="absolute inset-0 rounded-2xl border border-base-300 bg-base-100/85 shadow-lg backdrop-blur"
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
