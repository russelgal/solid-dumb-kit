import { untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { createSelectionArea } from './solid'
import type { IntersectMode } from './selectionMath'

export type { IntersectMode }

export type SelectionAreaProps = {
  /** CSS-селектор выбираемых элементов */
  selectables: string
  /** текущее выделение (ключи элементов) — состояние держит потребитель */
  selected: () => Set<string>
  /** выделение изменилось */
  onChange: (selected: Set<string>) => void
  /** жест завершён */
  onStop?: (selected: Set<string>) => void
  /** старт запрещён — вернуть false */
  onBeforeStart?: (ev: PointerEvent) => boolean | void
  /** атрибут-ключ элемента. По умолчанию `data-key` */
  keyAttr?: string
  /** режим попадания: касание рамкой / полное покрытие / центр */
  intersect?: IntersectMode
  /** сколько px пройти до появления рамки. По умолчанию 10 */
  threshold?: number
  /** класс прямоугольника рамки (структурные стили и так инлайном) */
  areaClass?: string
  /** доп. класс контейнера */
  class?: string
  /** стили контейнера: если список прокручивается — overflow вешать сюда */
  style?: JSX.CSSProperties
  children: JSX.Element
}

/**
 * Выделение рамкой «как в Finder»: тянешь мышью — выделяется всё, чего коснулась
 * рамка. Shift/Cmd/Ctrl — добавить к выделению (повторное касание снимает).
 *
 * Без зависимостей и без reflow: позиции элементов снимаются один раз на старте
 * жеста через IntersectionObserver, дальше в кадре только арифметика.
 *
 * @example
 * ```tsx
 * const [sel, setSel] = createSignal<Set<string>>(new Set())
 *
 * <SelectionArea selectables=".card" selected={sel} onChange={setSel}
 *                style={{ 'max-height': '60vh', 'overflow-y': 'auto' }}>
 *   <For each={files()}>
 *     {(f) => <div data-key={f.id} class={['card', sel().has(f.id) && 'on']} />}
 *   </For>
 * </SelectionArea>
 * ```
 */
export function SelectionArea(props: SelectionAreaProps) {
  let containerRef!: HTMLDivElement

  // Движок заводится в теле компонента: в Solid 2.0 в ref-колбэке нельзя ни
  // onCleanup, ни новых вычислений. Контейнер он читает геттером — к жесту
  // элемент уже на месте, — а ref только цепляет движок к узлу. Настройки
  // движок берёт один раз при создании — отсюда untrack.
  const area = createSelectionArea({
    container: () => containerRef,
    selectables: untrack(() => props.selectables),
    keyAttr: untrack(() => props.keyAttr),
    intersect: () => props.intersect ?? 'touch',
    threshold: untrack(() => props.threshold),
    areaClass: untrack(() => props.areaClass),
    current: () => props.selected(),
    onBeforeStart: (ev) => props.onBeforeStart?.(ev),
    onChange: (selected) => props.onChange(selected),
    onStop: (selected) => props.onStop?.(selected),
  })
  const attach = (el: HTMLDivElement) => {
    containerRef = el
    area.attach(el)
  }

  return (
    <div ref={attach} class={props.class} style={{ position: 'relative', ...props.style }}>
      {props.children}
    </div>
  )
}
