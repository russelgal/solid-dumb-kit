// Просмотрщик: открыть картинку во весь экран, листать соседние, закрыть.
//
// Рисуется в top layer через нативный `<dialog>`, а не в своём `position: fixed`
// с `z-index: 99999`. Причина не в красоте: элемент в top layer стоит НАД всем,
// включая чужие модалки и `overflow: hidden` у предков, и получает
// блокировку фокуса и Esc от браузера даром.
//
// Листание — НЕ свой жест, а CSS scroll snap: лента слайдов шириной в экран,
// `scroll-snap-type: x mandatory`. Физику взмаха, инерцию, доводку до кадра и
// резинку на краю браузер делает сам и делает лучше — своего кода на это нет
// ни строки. Где мы сейчас, сообщает IntersectionObserver: он считает
// пересечение off-main-thread, то есть без единого замера.
//
// Свой код остаётся только на зум: масштаб и сдвиг — `transform`, layout не
// трогаем вовсе, поэтому зум идёт в кадре и на большой картинке. Пределы зума
// и границы сдвига тоже считаются арифметикой, из `naturalWidth`/`innerWidth`.

import { createEffect, createMemo, createSignal, For, onCleanup, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { injectStyle, resolveCloseSide, shouldAnimate, type CloseSideOption } from '@solid-dumb-kit/shared'

export type LightboxItem = {
  /** что показывать */
  url: string
  /** подпись под картинкой */
  title?: string
  /** мелкая версия: показывается, пока грузится большая, и в ленте кадров */
  preview?: string
}

export type DumbLightboxProps = {
  items: Array<LightboxItem>
  /** что открыто; `null` — закрыт */
  index: () => number | null
  onIndexChange: (index: number | null) => void
  /** анимировать открытие; по умолчанию да, но не при prefers-reduced-motion */
  animate?: boolean
  /** свой низ: скачать, удалить, поделиться */
  actions?: (item: LightboxItem, index: number) => JSX.Element
  /** сторона крестика; по умолчанию по платформе: macOS слева, иначе справа */
  closeSide?: CloseSideOption
  /**
   * Докуда приближать. По умолчанию — до 1:1 пикселей оригинала (дальше уже
   * мыло), но не меньше 2× и не больше 8×.
   */
  maxZoom?: number
  /** лента кадров внизу; по умолчанию показывается, когда картинок больше одной */
  strip?: boolean
  /**
   * Наведение мышью на миниатюру сразу показывает её кадр — просмотр беглым
   * взглядом, без кликов. По умолчанию включено; пальца не касается.
   */
  hoverStrip?: boolean
  class?: string
}

/** доли окна, в которые вписана картинка — те же, что в max-width/max-height */
const FIT_W = 0.92
const FIT_H = 0.8
/** сколько кадров по сторонам держим загруженными */
const AHEAD = 2

const STYLES = `
  /* Только структура и механика жеста. Всё, что видно — кнопки, значки,
     крутилка — daisyUI-классами в разметке; над тёмной сценой они идут в
     btn-neutral, чтобы читаться на любой картинке. */
  .dumb-lightbox { border: 0; padding: 0; max-width: 100vw; max-height: 100vh;
                   width: 100vw; height: 100vh; background: transparent; overflow: hidden }

  /* не плоская заливка, а виньетка: край темнее центра, и кадр сам собирает
     на себя взгляд */
  .dumb-lightbox::backdrop { background:
    radial-gradient(120% 90% at 50% 42%, rgb(12 12 14 / .88), rgb(0 0 0 / .97)) }

  /* лента кадров: листание целиком на браузере — снап, инерция, доводка.
     touch-action: pan-x оставляет пальцу горизонтальный ход и забирает у
     браузера щипок: масштаб наш. */
  .dumb-lightbox-stage { position: absolute; inset: 0; display: flex;
                         overflow-x: auto; overflow-y: hidden; cursor: grab;
                         scroll-snap-type: x mandatory; overscroll-behavior: contain;
                         scrollbar-width: none; touch-action: pan-x }
  .dumb-lightbox-stage::-webkit-scrollbar { display: none }
  .dumb-lightbox-stage[data-drag="1"] { cursor: grabbing }
  /* Пока ленту тянут мышью, снап снят. С mandatory браузер притягивает обратно
     КАЖДУЮ запись scrollLeft, и протяжка залипает на месте вместо того, чтобы
     идти за курсором. Возвращаем снап, только когда лента доехала. */
  .dumb-lightbox-stage[data-free="1"] { scroll-snap-type: none }
  /* увеличенный кадр листать нельзя: тот же жест теперь возит картинку */
  .dumb-lightbox-stage[data-zoomed="1"] { overflow: hidden; touch-action: none;
                                          scroll-snap-type: none }

  .dumb-lightbox-slide { flex: none; width: 100%; height: 100%; display: grid;
                         place-items: center; scroll-snap-align: center;
                         scroll-snap-stop: always }

  /* обе картинки — превью и большая — в одной ячейке грида, друг поверх друга */
  .dumb-lightbox-img { grid-area: 1 / 1; max-width: ${FIT_W * 100}vw; max-height: ${FIT_H * 100}vh;
                       display: block; will-change: transform;
                       user-select: none; -webkit-user-drag: none }
  .dumb-lightbox-img[data-role="preview"] { filter: blur(12px); transform: scale(1.02) }
  .dumb-lightbox[data-animate="1"] .dumb-lightbox-img { transition: transform .12s ease-out }
  .dumb-lightbox[data-drag="1"] .dumb-lightbox-img { transition: none }

  /* панели поверх картинки: подложка-градиент, чтобы подписи читались */
  .dumb-lightbox-bar { position: absolute; left: 0; right: 0 }
  .dumb-lightbox-bar[data-at="top"] { top: 0;
    background: linear-gradient(rgb(0 0 0 / .62), transparent) }
  .dumb-lightbox-bar[data-at="bottom"] { bottom: 0;
    background: linear-gradient(transparent, rgb(0 0 0 / .62)) }
  .dumb-lightbox-nav { position: absolute; top: 50%; transform: translateY(-50%) }
  .dumb-lightbox-nav[data-side="prev"] { left: 12px }
  .dumb-lightbox-nav[data-side="next"] { right: 12px }

  /* пока картинку тащат или щиплют, хром уходит с дороги: смотрят кадр, а не
     органы управления */
  .dumb-lightbox-chrome { transition: opacity .15s ease-out }
  .dumb-lightbox[data-drag="1"] .dumb-lightbox-chrome { opacity: 0; pointer-events: none }

  /* полоса миниатюр: видно, что рядом, и можно прыгнуть мимо листания */
  .dumb-lightbox-strip { position: absolute; left: 0; right: 0; bottom: 0;
                         display: flex; gap: 6px; padding: 10px 12px; overflow-x: auto;
                         scrollbar-width: none; background: rgb(0 0 0 / .55) }
  .dumb-lightbox-strip::-webkit-scrollbar { display: none }
  .dumb-lightbox-thumb { flex: none; height: 56px; border-radius: 6px; overflow: hidden;
                         opacity: .55; transition: opacity .15s ease-out }
  .dumb-lightbox-thumb[data-active="1"], .dumb-lightbox-thumb:hover { opacity: 1 }
  .dumb-lightbox-thumb img { height: 100%; width: auto; display: block; pointer-events: none }

  .dumb-lightbox-wait { grid-area: 1 / 1; display: grid; place-items: center;
                        pointer-events: none }

  .dumb-lightbox[data-animate="1"] { animation: dumb-lightbox-in .16s ease-out }
  @keyframes dumb-lightbox-in { from { opacity: 0; transform: scale(.985) } }
`

/**
 * Кадр ленты. Своё состояние загрузки у каждого: пока большая едет, на её
 * месте стоит размытое превью и крутится спиннер — иначе переход на соседний
 * кадр показывает пустоту.
 */
function Slide(props: {
  item: LightboxItem
  index: number
  active: boolean
  /** грузить ли картинку: у дальних кадров ячейка пустая, ширину она держит и так */
  load: boolean
  transform: string
  observe: (el: HTMLElement) => void
  onSize: (img: HTMLImageElement) => void
  onZoom: (ev: MouseEvent) => void
}) {
  const [ready, setReady] = createSignal(false)
  const done = (el: HTMLImageElement) => {
    props.onSize(el)
    setReady(true)
  }

  return (
    <div
      class="dumb-lightbox-slide"
      data-i={props.index}
      data-active={props.active ? '1' : undefined}
      ref={props.observe}
    >
      <Show when={props.load}>
        <Show when={!ready() && props.item.preview}>
          {(src) => (
            <img class="dumb-lightbox-img" data-role="preview" src={src()} alt="" aria-hidden="true" draggable="false" />
          )}
        </Show>

        <img
          class="dumb-lightbox-img"
          src={props.item.url}
          alt={props.item.title ?? ''}
          draggable="false"
          style={{
            transform: props.transform,
            opacity: ready() || !props.item.preview ? undefined : '0',
          }}
          // размеры оригинала нужны для предела зума; из кеша картинка
          // приезжает уже готовой, до всякого load
          ref={(el) => el.complete && el.naturalWidth && done(el)}
          onLoad={(ev) => done(ev.currentTarget)}
          onDblClick={props.onZoom}
        />

        <Show when={!ready()}>
          <div class="dumb-lightbox-wait">
            <span class="loading loading-spinner loading-lg text-white" />
          </div>
        </Show>
      </Show>
    </div>
  )
}

export function DumbLightbox(props: DumbLightboxProps) {
  injectStyle('lightbox', STYLES)

  let dialog!: HTMLDialogElement
  let stage: HTMLElement | undefined
  let strip: HTMLDivElement | undefined
  const [zoom, setZoom] = createSignal(1)
  const [pan, setPan] = createSignal({ x: 0, y: 0 })
  const [busy, setBusy] = createSignal(false)
  /** снап снят: ленту тянут мышью или доводят программно */
  const [free, setFree] = createSignal(false)
  /** размеры оригиналов по url — из них считается предел зума и границы сдвига */
  const [dims, setDims] = createSignal<Record<string, { w: number; h: number }>>({})

  const at = () => props.index()
  const item = createMemo(() => {
    const i = at()
    return i === null ? null : props.items[i] ?? null
  })

  const reset = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  const close = () => {
    reset()
    props.onIndexChange(null)
  }

  /** ширина кадра — она же экран: `<dialog>` растянут на 100vw, замера не надо */
  const frame = () => window.innerWidth

  /**
   * Пока лента едет к заданному кадру, наблюдатель молчит: иначе каждый
   * пролетающий мимо кадр объявлял бы себя открытым, дёргал `onIndexChange` и
   * разворачивал прокрутку на полпути. Конец ловим событием `scrollend`, а
   * где его нет — страховочным таймером.
   */
  /** якорь протяжки мышью: пока он есть, лентой распоряжается рука, а не код */
  let from: { x: number; y: number; sl: number; px: number; py: number } | null = null
  let dragged = false
  /** курсор гуляет по миниатюрам: кадры сменяются мгновенно, лента стоит */
  let scrub = false
  let settling: ReturnType<typeof setTimeout> | null = null
  const settle = (on: boolean) => {
    if (settling) clearTimeout(settling)
    settling = on
      ? setTimeout(() => {
          settling = null
          setFree(false)
        }, 900)
      : null
    if (!on) setFree(false)
  }
  // Только погасить таймер: запись в сигнал из onCleanup — ошибка dev с Solid 2.0.5
  // (REACTIVE_WRITE_IN_OWNED_SCOPE), да и некому читать `free` у снятого лайтбокса.
  onCleanup(() => {
    if (settling) clearTimeout(settling)
  })

  /**
   * Где мы сейчас — говорит наблюдатель, а не арифметика по scrollLeft: кадр
   * считается открытым, когда занял больше половины экрана. Так индекс
   * приходит и от взмаха пальцем, и от инерции, и от доводки снапа — от всего,
   * что делает браузер сам.
   */
  const io = new IntersectionObserver(
    (entries) => {
      if (untrack(at) === null || settling) return
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const i = Number((e.target as HTMLElement).dataset.i)
        if (i !== untrack(at)) {
          reset()
          props.onIndexChange(i)
        }
      }
    },
    { threshold: 0.55 },
  )
  onCleanup(() => io.disconnect())

  const scrollToIndex = (i: number, smooth: boolean) => {
    // рука тянет ленту — не отбирать: наблюдатель как раз шлёт индексы
    // пролетающих кадров, и код бы дрался с курсором за прокрутку
    if (!stage || from) return
    const left = i * frame()
    // scrollLeft читать можно: это не forced reflow, в отличие от размеров
    if (Math.abs(stage.scrollLeft - left) < 2) return
    settle(smooth)
    stage.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' })
  }

  const go = (delta: number) => {
    const i = at()
    if (i === null || !props.items.length) return
    // по кругу: с последней вперёд — на первую, так листают везде
    reset()
    props.onIndexChange((i + delta + props.items.length) % props.items.length)
  }

  /** размер вписанного кадра и во сколько раз оригинал крупнее показанного */
  const fit = createMemo(() => {
    const cur = item()
    const d = cur ? dims()[cur.url] : null
    if (!d) return { w: 0, h: 0, max: 1 }
    const k = Math.min(1, (window.innerWidth * FIT_W) / d.w, (window.innerHeight * FIT_H) / d.h)
    return { w: d.w * k, h: d.h * k, max: 1 / k }
  })

  /** докуда пускаем зум: явный проп либо оригинал, но в рамках от 2× до 8× */
  const limit = () => props.maxZoom ?? Math.min(8, Math.max(2, fit().max))

  /** дальше края картинки не утащить: за границей всё равно смотреть нечего */
  const hold = (p: { x: number; y: number }, z: number) => {
    const { w, h } = fit()
    const mx = Math.max(0, (w * z - window.innerWidth) / 2)
    const my = Math.max(0, (h * z - window.innerHeight) / 2)
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) }
  }

  /**
   * Зум к точке: та точка картинки, что была под курсором (или под серединой
   * щипка), под ним и остаётся. Без этого приближение уезжает в центр экрана,
   * и на большом масштабе интересное место приходится догонять руками.
   */
  const zoomTo = (z: number, focus?: { x: number; y: number }) => {
    const next = Math.min(limit(), Math.max(1, z))
    if (next === 1) {
      setPan({ x: 0, y: 0 })
      setZoom(1)
      return
    }
    const k = next / zoom()
    const vx = (focus?.x ?? window.innerWidth / 2) - window.innerWidth / 2
    const vy = (focus?.y ?? window.innerHeight / 2) - window.innerHeight / 2
    const p = pan()
    setPan(hold({ x: vx - (vx - p.x) * k, y: vy - (vy - p.y) * k }, next))
    setZoom(next)
  }

  /** сторона крестика: проп, общая настройка приложения или платформа */
  const side = () => resolveCloseSide(props.closeSide)
  const closeButton = () => (
    <button type="button" class="btn btn-sm btn-circle btn-neutral" title="закрыть (Esc)" onClick={close}>
      ✕
    </button>
  )

  // диалог открывается и закрывается императивно — сигнал только источник правды
  // watch, а не effect: в Solid 2 первая фаза эффекта выполняется НЕМЕДЛЕННО,
  // когда ref ещё не проставлен, и `dialog` тут был бы undefined. У watch
  // работа уходит во вторую фазу — после монтирования.
  createEffect(
    () => at(),
    (i) => {
      if (i === null) {
        if (dialog.open) dialog.close()
        return
      }
      if (!dialog.open) {
        dialog.showModal()
        scrollToIndex(i, false)          // открылись сразу на нужном кадре, без пробега
        return
      }
      // под курсором в ленте кадры листаются пачками — плавная прокрутка тут
      // только копила бы анимации, поэтому переключаем мгновенно
      scrollToIndex(i, !scrub && shouldAnimate(props.animate))
    },
  )

  // полоса миниатюр едет за выбранным кадром: прыгнув стрелкой, видишь, где ты.
  // Пока по ней водят мышью — стоит на месте: уезжающая из-под курсора лента
  // подсовывает не ту миниатюру, на которую целились.
  createEffect(
    () => at(),
    () => {
      if (scrub) return
      strip?.querySelector('[data-active="1"]')?.scrollIntoView({
        block: 'nearest',
        inline: 'center',
        behavior: shouldAnimate(props.animate) ? 'smooth' : 'auto',
      })
    },
  )

  function onKey(ev: KeyboardEvent) {
    if (at() === null) return
    if (ev.key === 'ArrowRight') return void (ev.preventDefault(), go(1))
    if (ev.key === 'ArrowLeft') return void (ev.preventDefault(), go(-1))
    if (ev.key === '0') return reset()
    if (ev.key === '+' || ev.key === '=') return zoomTo(zoom() * 1.25)
    if (ev.key === '-') return zoomTo(zoom() / 1.25)
    // Esc закрывает сам `<dialog>`, но нам надо ещё и сбросить состояние
  }

  // слушатель один на всё время жизни — вешаем сразу, без эффекта
  window.addEventListener('keydown', onKey)
  onCleanup(() => window.removeEventListener('keydown', onKey))

  /**
   * Колесо — зум к курсору, шагом по величине прокрутки, а не фиксированным
   * щелчком: у мыши `deltaY` под сотню, у трекпада — единицы, зато событий
   * поток. С общим коэффициентом трекпад пролетал весь диапазон одним взмахом.
   * Firefox меряет строками, Chrome — пикселями, поэтому `deltaMode` сначала
   * приводим к пикселям. Горизонтальный жест трекпада не трогаем вовсе — это
   * листание, и его ведёт снап.
   */
  function onWheel(ev: WheelEvent) {
    if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return
    ev.preventDefault()
    const perUnit = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? 400 : 1
    const d = Math.max(-120, Math.min(120, ev.deltaY * perUnit))
    zoomTo(zoom() * Math.exp(-d * 0.001), { x: ev.clientX, y: ev.clientY })
  }

  /**
   * Мышь — единственный указатель без своего листания: нативный снап ведут
   * палец и трекпад, а тянущему мышью надо двигать ленту самим. Двигаем
   * `scrollLeft` (читать и писать его дёшево, это не forced layout), а по
   * отпусканию доводим до ближайшего кадра — снап программную прокрутку не
   * подхватывает.
   *
   * Всё это на ОДНОМ `pointermove`: якорь ставится, когда кнопка зажата, и
   * пропадает, когда `buttons` обнулился. Ни `pointerup`, ни захвата
   * указателя — а захват как раз ломал закрытие: он уводил на подложку `click`
   * с отпускания, и просмотрщик схлопывался ровно тогда, когда кадр дотащили.
   */
  function onMove(ev: PointerEvent) {
    if (ev.pointerType !== 'mouse') return       // палец ведёт браузер, мешать нечем
    if (!(ev.buttons & 1)) {
      if (from && zoom() === 1) snap()
      from = null
      if (busy()) setBusy(false)
      return
    }
    if (!from) {
      settle(false)                              // ленту перехватили руками — наблюдателю снова слово
      from = { x: ev.clientX, y: ev.clientY, sl: stage?.scrollLeft ?? 0, px: pan().x, py: pan().y }
      if (zoom() === 1) setFree(true)            // снап на время протяжки снят
      setBusy(true)
      return
    }
    const dx = ev.clientX - from.x
    const dy = ev.clientY - from.y
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragged = true
    if (zoom() > 1) {
      setPan(hold({ x: from.px + dx, y: from.py + dy }, zoom()))
      return
    }
    if (stage) stage.scrollLeft = from.sl - dx
  }

  /** доводка до ближайшего кадра — то, что после пальца делает снап сам */
  const snap = () => {
    if (!stage) return
    const left = Math.round(stage.scrollLeft / frame()) * frame()
    // уже стоим ровно (щёлкнули, не потянув) — снап возвращаем сразу, ждать
    // нечего: scrollend на прокрутку в ноль пикселей браузер не пришлёт
    if (Math.abs(stage.scrollLeft - left) < 2) return settle(false)
    settle(true)
    stage.scrollTo({ left, behavior: shouldAnimate(props.animate) ? 'smooth' : 'auto' })
  }

  /**
   * Палец трогаем только ради щипка и возки увеличенного кадра — листание у
   * него нативное. `TouchEvent` несёт полный список касаний, поэтому состояние
   * жеста читается прямо из события: ни `touchend`, ни своего учёта касаний.
   */
  let pinch: { dist: number; zoom: number } | null = null
  let touch: { x: number; y: number; px: number; py: number } | null = null
  function onTouchMove(ev: TouchEvent) {
    const t = ev.touches
    if (t.length === 2) {
      touch = null
      ev.preventDefault()
      const dist = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
      const mid = { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 }
      if (!pinch) {
        pinch = { dist, zoom: zoom() }
        setBusy(true)
        return
      }
      zoomTo(pinch.zoom * (dist / pinch.dist), mid)
      return
    }
    pinch = null
    if (t.length !== 1 || zoom() === 1) {
      touch = null
      if (busy()) setBusy(false)
      return                                     // обычный кадр листает браузер
    }
    const p = t[0]
    if (!touch) {
      touch = { x: p.clientX, y: p.clientY, px: pan().x, py: pan().y }
      setBusy(true)
      return
    }
    ev.preventDefault()
    setPan(hold({ x: touch.px + (p.clientX - touch.x), y: touch.py + (p.clientY - touch.y) }, zoom()))
  }

  /** какие кадры держим загруженными: текущий и соседи, дальние — пустые ячейки */
  const loaded = (i: number) => {
    const a = at()
    if (a === null) return false
    const last = props.items.length - 1
    const d = Math.abs(i - a)
    return Math.min(d, last + 1 - d) <= AHEAD     // край ленты соседствует с началом
  }

  return (
    <dialog
      ref={dialog}
      class={['dumb-lightbox', props.class]}
      data-animate={shouldAnimate(props.animate) ? '1' : undefined}
      data-drag={busy() ? '1' : undefined}
      // Esc и клик по подложке — оба закрывают, и оба должны сбросить состояние
      onClose={() => at() !== null && close()}
      onCancel={(ev) => {
        ev.preventDefault()
        close()
      }}
    >
      <Show when={at() !== null}>
        <div
          class="dumb-lightbox-stage"
          ref={(el) => (stage = el)}
          onScrollEnd={() => settle(false)}
          data-zoomed={zoom() > 1 ? '1' : undefined}
          data-drag={busy() ? '1' : undefined}
          data-free={free() ? '1' : undefined}
          onWheel={onWheel}
          onPointerMove={onMove}
          onTouchMove={onTouchMove}
          // клик по пустому месту закрывает, по картинке — нет; после протяжки
          // клик приходит туда же, и его надо пропустить
          onClick={(ev) => {
            if (dragged) return void (dragged = false)
            if (ev.target !== ev.currentTarget && !(ev.target as HTMLElement).matches('.dumb-lightbox-slide')) return
            close()
          }}
        >
          <For each={props.items}>
            {(it, i) => (
              <Slide
                item={it}
                index={i()}
                active={i() === at()}
                load={loaded(i())}
                transform={
                  i() === at() ? `translate(${pan().x}px, ${pan().y}px) scale(${zoom()})` : 'none'
                }
                observe={(el) => io.observe(el)}
                onSize={(el) =>
                  setDims((d) =>
                    d[it.url] ? d : { ...d, [it.url]: { w: el.naturalWidth, h: el.naturalHeight } },
                  )
                }
                onZoom={(ev) => (zoom() === 1 ? zoomTo(limit(), { x: ev.clientX, y: ev.clientY }) : reset())}
              />
            )}
          </For>
        </div>

        <Show when={item()}>
          {(cur) => (
            <>
              <div
                class="dumb-lightbox-bar dumb-lightbox-chrome flex items-center gap-3 p-3 text-sm text-white"
                data-at="top"
              >
                <Show when={side() === 'left'}>{closeButton()}</Show>
                <span class="dumb-lightbox-title min-w-0 flex-1 truncate">{cur().title}</span>
                <Show when={props.items.length > 1}>
                  <span class="dumb-lightbox-count badge badge-neutral tabular-nums">
                    {(at() ?? 0) + 1} / {props.items.length}
                  </span>
                </Show>
                <Show when={zoom() !== 1}>
                  <button
                    type="button"
                    class="btn btn-sm btn-neutral tabular-nums"
                    title="вернуть исходный масштаб (0)"
                    onClick={reset}
                  >
                    {Math.round(zoom() * 100)}%
                  </button>
                </Show>
                <Show when={side() === 'right'}>{closeButton()}</Show>
              </div>

              <Show when={props.items.length > 1}>
                <button
                  type="button"
                  class="dumb-lightbox-nav dumb-lightbox-chrome btn btn-circle btn-neutral text-xl"
                  data-side="prev"
                  title="предыдущая (←)"
                  onClick={() => go(-1)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  class="dumb-lightbox-nav dumb-lightbox-chrome btn btn-circle btn-neutral text-xl"
                  data-side="next"
                  title="следующая (→)"
                  onClick={() => go(1)}
                >
                  ›
                </button>
              </Show>

              <Show when={props.actions}>
                <div
                  class="dumb-lightbox-bar dumb-lightbox-chrome flex items-center justify-center gap-3 p-3 text-sm text-white"
                  data-at="bottom"
                  // полоса миниатюр занимает то же место — поднимаем над ней
                  style={{ bottom: (props.strip ?? props.items.length > 1) ? '76px' : '0' }}
                >
                  {props.actions!(cur(), at() ?? 0)}
                </div>
              </Show>
            </>
          )}
        </Show>

        <Show when={props.strip ?? props.items.length > 1}>
          <div
            class="dumb-lightbox-strip dumb-lightbox-chrome"
            ref={strip}
            onPointerLeave={() => (scrub = false)}
          >
            <For each={props.items}>
              {(it, i) => (
                <button
                  type="button"
                  class={['dumb-lightbox-thumb', i() === at() && 'ring-2 ring-primary']}
                  data-active={i() === at() ? '1' : undefined}
                  title={it.title}
                  onPointerOver={(ev) => {
                    // палец «наводит» тем же касанием, которым нажимает, —
                    // тогда кадр сменился бы дважды; ведём только мышь
                    if (ev.pointerType !== 'mouse' || i() === at()) return
                    if (!(props.hoverStrip ?? true)) return
                    scrub = true
                    reset()
                    props.onIndexChange(i())
                  }}
                  onClick={() => {
                    scrub = false
                    reset()
                    props.onIndexChange(i())
                  }}
                >
                  <img src={it.preview ?? it.url} alt="" loading="lazy" />
                </button>
              )}
            </For>
          </div>
        </Show>
      </Show>
    </dialog>
  )
}
