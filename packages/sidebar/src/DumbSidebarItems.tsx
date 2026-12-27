// Список пунктов с перестановкой долгим нажатием: верхний уровень или содержимое группы.
//
// Каждый список переставляется сам в себе. Строки ключуются по id: перестановка их не
// пересоздаёт, и группы не теряют раскрытость.
import { For, untrack, useContext } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { createDumbSortable } from '@solid-dumb-kit/sortable'
import { DockContext, InGroupContext } from './dock'

/** Удержание, после которого пункт можно тащить; короче — обычный щелчок */
const DRAG_PRESS_MS = 300
/** Сдвиг, после которого отпускание — бросок, а не медленный щелчок, px */
const DRAG_MIN_PX = 4

export type DumbSidebarRowApi = {
  /** начало перестановки: `onPointerDown={press}` своей ссылке или кнопке, `onPress={press}` группе */
  press: (event: PointerEvent) => void
}

export type DumbSidebarItemsProps<T extends { id: string }> = {
  /** показанные пункты по порядку */
  items: readonly T[]
  /** переставили: места среди `items`; не задан — перестановки нет */
  onMove?: (from: number, to: number) => void
  /** содержимое строки; `item` — функция, как у `<For keyed>` со своим ключом */
  children: (item: () => T, row: DumbSidebarRowApi) => JSX.Element
}

export function DumbSidebarItems<T extends { id: string }>(props: DumbSidebarItemsProps<T>): JSX.Element {
  const dock = useContext(DockContext)
  const inGroup = useContext(InGroupContext)
  const sortable = createDumbSortable({
    order: () => untrack(() => props.items.map((i) => i.id)),
    disabled: () => untrack(() => !props.onMove || (inGroup && dock?.on() === true)),
    mousePressDelay: DRAG_PRESS_MS,
    onEnd: (from, to) => props.onMove?.(from, to),
  })
  return (
    <For each={props.items} keyed={(i) => i.id}>
      {(item) => {
        // Ключ строки: у неё он не меняется, поэтому читается один раз
        const id = untrack(() => item().id)
        const start = sortable.pressHandle(id)
        // Пальцем не тащим: там нажатие прокручивает меню
        const press = (event: PointerEvent) => {
          if (event.pointerType !== 'touch') start(event)
        }
        return (
          <li ref={sortable.row(id)} data-dumb-side-move={props.onMove ? '' : undefined}>
            {props.children(item, { press })}
          </li>
        )
      }}
    </For>
  )
}

/**
 * Бросок пункта не открывает раздел. Щелчок после удержания со сдвигом гасится на пути вниз,
 * до обработчиков ссылок и кнопок, — поэтому свой слушатель с capture, а не onClick
 */
export function swallowDropClick(el: HTMLElement) {
  let from: { x: number; y: number; at: number } | null = null
  el.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY, at: e.timeStamp } }, { capture: true })
  el.addEventListener(
    'click',
    (e) => {
      const start = from
      from = null
      // detail 0 — нажатие с клавиатуры
      if (!start || !e.detail || e.timeStamp - start.at < DRAG_PRESS_MS) return
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < DRAG_MIN_PX) return
      if (!(e.target as Element).closest('[data-dumb-side-move]')) return
      e.preventDefault()
      e.stopPropagation()
    },
    { capture: true },
  )
}
