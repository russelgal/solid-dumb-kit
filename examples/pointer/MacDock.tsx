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
import { createMemo, createSignal, For, onSettled } from 'solid-js'
import { refCleanup } from '@solid-dumb-kit/shared'
import { createExitPoint, type EdgePanelApi, type EdgeSide } from '@solid-dumb-kit/edge-panel'

const SIZE = 48
const GAP = 8
const PAD = 8
/** во сколько раз растёт значок под мышью */
const ZOOM = 1.9
/** докуда вдоль дока доходит увеличение, px */
const REACH = (SIZE + GAP) * 2.5
/** полоса у края окна, в которой док следит за мышью, px */
export const DOCK_DEEP = 160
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
const LOOK: Record<EdgeSide, { list: string; plate: string; tile: string; button: string; label: string; out: 1 | -1 }> = {
  bottom: {
    list: 'h-16',
    plate: 'inset-y-0',
    tile: 'bottom-2',
    button: 'origin-bottom before:inset-x-0 before:top-full before:h-4',
    label: 'bottom-full left-1/2 mb-2',
    out: -1,
  },
  top: {
    list: 'h-16',
    plate: 'inset-y-0',
    tile: 'top-2',
    button: 'origin-top before:inset-x-0 before:bottom-full before:h-4',
    label: 'top-full left-1/2 mt-2',
    out: 1,
  },
  left: {
    list: 'w-16',
    plate: 'inset-x-0',
    tile: 'left-2',
    button: 'origin-left before:inset-y-0 before:right-full before:w-4',
    label: 'left-full top-1/2 ml-2',
    out: 1,
  },
  right: {
    list: 'w-16',
    plate: 'inset-x-0',
    tile: 'right-2',
    button: 'origin-right before:inset-y-0 before:left-full before:w-4',
    label: 'right-full top-1/2 mr-2',
    out: -1,
  },
}

export function MacDock(props: { side: EdgeSide; api: EdgePanelApi }) {
  const look = () => LOOK[props.side]
  const upright = () => props.side === 'left' || props.side === 'right'
  const [from, setFrom] = createSignal<number | undefined>()
  const [mouse, setMouse] = createSignal<number | undefined>()
  /** сила увеличения, 0…1: гаснет, когда мышь отходит от края */
  const [force, setForce] = createSignal(0)
  /** мышь в полосе дока: подпись показываем только тогда, а не пока значки опадают */
  const [close, setClose] = createSignal(false)
  /** мышь вдоль дока, не дальше середины крайних значков; места или мыши нет — увеличивать нечего */
  const at = createMemo(() => {
    const x = mouse()
    const start = from()
    return x === undefined || start === undefined ? undefined : Math.max(centerOf(0), Math.min(centerOf(COUNT - 1), x - start))
  })
  /** куда уехала точка дока, стоявшая в x */
  const moved = (x: number) => {
    const m = at()
    return m === undefined ? x : x + force() * spread(x - m)
  }
  /** над каким значком подпись: ближний к мыши, и когда она у самого края окна */
  const active = createMemo(() => {
    const m = at()
    return m === undefined || !close() ? -1 : Math.round((m - centerOf(0)) / (SIZE + GAP))
  })

  let list: HTMLElement | undefined
  let seen: IntersectionObserver | undefined
  const attach = refCleanup((el: HTMLElement) => {
    list = el
    return () => {
      seen?.disconnect()
      list = undefined
    }
  })
  onSettled(() => {
    let width = window.innerWidth
    let height = window.innerHeight
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let near = false
    const exit = createExitPoint()
    const depthOf = (e: { clientX: number; clientY: number }) =>
      ({ top: e.clientY, bottom: height - e.clientY, left: e.clientX, right: width - e.clientX })[props.side]
    // Сила догоняет цель покадрово; место мыши при уходе держим, пока значки не опали
    let now = 0
    let goal = 0
    let frame = 0
    let last = 0
    const step = (time: number) => {
      now += (goal - now) * (1 - Math.exp(-Math.min(50, time - last) / EASE))
      last = time
      if (Math.abs(goal - now) < 0.004) now = goal
      setForce(now)
      frame = now === goal ? 0 : requestAnimationFrame(step)
      if (!frame && !near) setMouse(undefined)
    }
    const aim = (value: number) => {
      goal = value
      if (frame || (now === goal && near)) return
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
    const away = () => {
      near = false
      setClose(false)
      aim(0)
    }
    const track = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const left = e.type === 'pointerleave'
      if (!left) exit.move(e)
      const place = left ? exit.leave(e, width, height) : e
      const depth = depthOf(place)
      if (depth >= DOCK_DEEP) {
        if (near) away()
        return
      }
      if (!near && list) {
        near = true
        seen?.disconnect()
        seen = new IntersectionObserver(([entry], self) => {
          self.disconnect()
          if (entry) setFrom(upright() ? entry.boundingClientRect.top : entry.boundingClientRect.left)
        })
        seen.observe(list)
      }
      setMouse(upright() ? place.clientY : place.clientX)
      setClose(true)
      aim(calm.matches ? 0 : 1)
    }
    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      away()
    }
    const page = document.documentElement
    page.addEventListener('pointermove', track, { passive: true })
    // за окном браузер о мыши молчит: док замирает там, где она вышла
    page.addEventListener('pointerleave', track)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      page.removeEventListener('pointermove', track)
      page.removeEventListener('pointerleave', track)
      window.removeEventListener('resize', resize)
    }
  })

  const Tile = (tile: { i: number; name: string; icon: string; tone: string; pressed?: boolean; onClick?: () => void }) => {
    const scale = () => {
      const m = at()
      return m === undefined ? 1 : 1 + force() * grow(centerOf(tile.i) - m)
    }
    const shift = () => `${moved(centerOf(tile.i)) - centerOf(tile.i)}px`
    const lift = () => `${look().out * (scale() - 1) * SIZE}px`
    return (
      <li
        class={['group absolute', look().tile]}
        style={{
          [upright() ? 'top' : 'left']: `${centerOf(tile.i) - SIZE / 2}px`,
          transform: upright() ? `translateY(${shift()})` : `translateX(${shift()})`,
        }}
      >
        <span
          class={[
            'pointer-events-none absolute z-10 rounded-field border border-base-300 bg-base-100 px-2.5 py-1 text-sm whitespace-nowrap text-base-content shadow-md transition-opacity duration-200 group-has-focus-visible:opacity-100',
            look().label,
            active() === tile.i ? 'opacity-100' : 'opacity-0',
          ]}
          style={{ transform: upright() ? `translate(${lift()}, -50%)` : `translate(-50%, ${lift()})` }}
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
    <ul ref={attach} class={['relative', look().list]} style={{ [upright() ? 'height' : 'width']: `${LENGTH}px` }}>
      {/* подложка тянется за крайними значками */}
      <li
        class={[
          'absolute rounded-2xl border border-base-300 bg-base-100/85 shadow-lg backdrop-blur',
          look().plate,
        ]}
        style={{
          [upright() ? 'top' : 'left']: `${moved(0)}px`,
          [upright() ? 'bottom' : 'right']: `${LENGTH - moved(LENGTH)}px`,
        }}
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
