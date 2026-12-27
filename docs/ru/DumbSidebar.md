[English](../DumbSidebar.md) · **Русский**

# DumbSidebar

Боковое меню — парящая пластина: сворачивается до значков, раскрывается поверх страницы.

```tsx
import { createSignal } from 'solid-js'
import { Link } from '@tanstack/solid-router'
import { DUMB_SIDE_ROW, DumbSidebar, DumbSidebarFace, DumbSidebarGroup } from '@solid-dumb-kit/sidebar'

const [rail, setRail] = createSignal(false)
const [open, setOpen] = createSignal(true)

<div class="flex min-h-screen">
  <DumbSidebar rail={rail()} onRail={setRail} label="Разделы">
    <li>
      <Link to="/orders" class={DUMB_SIDE_ROW} title="Заказы">
        <DumbSidebarFace icon="icon-[solar--cart-large-2-bold]" label="Заказы" badge={3} />
      </Link>
    </li>
    <li>
      <DumbSidebarGroup icon="icon-[solar--box-bold]" label="Товары" open={open()} active={inside()} onToggle={setOpen}>
        <li>…</li>
      </DumbSidebarGroup>
    </li>
  </DumbSidebar>
  <main class="min-w-0 flex-1">…</main>
</div>
```

Про роутер, права и состав меню пакет не знает. Свёрнуто ли меню, какие группы раскрыты и
в каком порядке пункты — держит и помнит приложение.

## Как себя ведёт

- В потоке стоит распорка, пластина лежит поверх неё. Свёрнутое меню раскрывается, не
  сдвигая страницу, а значки не двигаются с места.
- **Мышь**: раскрывает через 120 мс — пролёт мимо не в счёт, — сворачивает сразу, как ушла.
- **Клавиатура**: раскрывает фокус по Tab; фокус, оставшийся после щелчка, — нет.
- **Текущий пункт** — строка с `aria-current="page"`, его ставит роутер. При монтировании
  она прокручивается в середину списка.

Без `onRail` кнопки «Свернуть меню» нет. Верхняя строка исчезает, если нет и `top`.

## Строка

`DUMB_SIDE_ROW` — класс вашей ссылки или кнопки, `DumbSidebarFace` — её содержимое. `icon` —
класс значка или готовый узел: `icon={<img src="/ozon.svg" alt="" />}`. Размер задавать не
нужно: место значка — 20 px, `1em` внутри равен ему.

Подписи в рейке не видно, поэтому дайте ссылке `title`.

## Перестановка

`DumbSidebarItems` — список, который переставляют долгим нажатием (300 мс, только мышью:
пальцем нажатие прокручивает меню).

```tsx
<DumbSidebarItems items={menu()} onMove={(from, to) => save(from, to)}>
  {(item, { press }) => (
    <Link to={item().to} class={DUMB_SIDE_ROW} draggable="false" onPointerDown={press}>
      <DumbSidebarFace icon={item().icon} label={item().label} />
    </Link>
  )}
</DumbSidebarItems>
```

- `item` — функция: строка ключуется по `id` и при перестановке не пересоздаётся.
- `press` вешается на саму ссылку, а у группы — в `onPress`. `draggable="false"` обязателен:
  иначе браузер потащит ссылку сам.
- `from` и `to` — места среди показанных `items`. Есть скрытые пункты — пересчёт за приложением.
- Список внутри `DumbSidebarGroup` — такой же, переставляется сам в себе.
- Щелчок после броска раздел не открывает. Без `onMove` это просто список.

## Своё содержимое в рейке

`DUMB_SIDE_FADE` — класс «гаснет вместе с подписями». Состояние стоит атрибутами на корне:

| атрибут | когда |
| --- | --- |
| `data-rail` | видны одни значки |
| `data-peek` | свёрнутое меню раскрыто на время |

В Tailwind это вариант `in-*`: `in-data-rail:hidden` прячет в рейке, `hidden in-data-rail:block` —
показывает только в ней.

## Стекло

`glass` заменяет плотную пластину полупрозрачной с размытием. Светлое оно или тёмное, решает
`color-scheme` темы — у тем daisyUI он есть, своей теме его надо задать. Второго пропа и
перерисовки при смене темы не нужно.

Цветных пятен пакет не рисует — это дело темы: отсвет внутри пластины задаёт `--dumb-side-tint`,
фон под ней — `--dumb-side-wall` (любой `background`), по умолчанию оба `none`.

Плотной пластина останется, если браузер не умеет `backdrop-filter` или `light-dark()`, и
когда система просит меньше прозрачности или больше контраста.

## Размеры и цвета

Стили приезжают вместе с компонентом, в слое `components`: класс Tailwind их перебивает.
Для самого пакета `@source` не нужен — классов Tailwind в нём нет.

| переменная | по умолчанию |
| --- | --- |
| `--dumb-side-wide` | `16rem` — ширина развёрнутого |
| `--dumb-side-rail` | `4rem` — ширина рейки |
| `--dumb-side-gap` | `0.5rem` — отступ пластины от края окна |
| `--dumb-side-radius` | скругление пластины; по умолчанию `--radius-box` темы |
| `--dumb-side-row-radius` | скругление строки; по умолчанию `--radius-field` темы |
| `--dumb-side-group-radius` | скругление подложки группы; по умолчанию `--radius-box` темы |
| `--dumb-side-z` | `40` |

Их можно задать на любом предке или в `style` самого меню. Материал — `--dumb-side-bg`,
`--dumb-side-peek-bg`, `--dumb-side-line`, `--dumb-side-text`, `--dumb-side-text-dim`,
`--dumb-side-icon`, `--dumb-side-group-bg`, `--dumb-side-active-bg` — задан на корне:
переопределяется в `class` или `style` меню, а внутри него доступен своему содержимому.

Фон распорки — `base-200`, под цвет страницы: другой у страницы — `class="bg-base-100"`.

## Пропсы

`DumbSidebar`:

| проп | тип | что делает |
| --- | --- | --- |
| `rail` | `boolean` | свёрнуто до значков |
| `onRail` | `(rail: boolean) => void` | нажали кнопку; не задан — кнопки нет |
| `label` | `string` | название навигации; «Разделы» |
| `labels` | `{ collapse, pin, collapseTitle, pinTitle }` | подписи и подсказки кнопки |
| `toggleIcon` | `string` | класс значка кнопки; не задан — три линии |
| `hover` | `'peek' \| 'dock'` | свёрнутое меню под курсором: `peek` (по умолчанию) раскрывается поверх страницы; `dock` стоит на месте — значок подрастает, сбоку подпись, группа открывает окошко с плитками и хвостиком к значку |
| `glass` | `boolean` | стекло |
| `brand` | `JSX.Element` | знак приложения в начале верхней строки (ссылка на главную); кнопка сворачивания при нём — значок справа, в рейке гаснет |
| `top` | `JSX.Element` | своё справа от кнопки, в рейке гаснет |
| `bottom` | `JSX.Element` | блок, прижатый к низу |
| `onContextMenu` | `(event: MouseEvent) => void` | правый клик где угодно по меню: открыть своё контекстное |
| `class`, `style` | | корень меню |

`DumbSidebarFace`:

| проп | тип | что делает |
| --- | --- | --- |
| `icon` | `JSX.Element` | класс значка или узел |
| `label` | `JSX.Element` | подпись |
| `badge` | `number \| string` | счётчик; `0` не виден, больше 99 — «99+» |

`DumbSidebarGroup` — те же три и:

| проп | тип | что делает |
| --- | --- | --- |
| `open` | `boolean` | раскрыта |
| `onToggle` | `(open: boolean) => void` | нажали заголовок |
| `active` | `boolean` | внутри текущая страница: свёрнутая группа отмечена |
| `onPress` | `(event: PointerEvent) => void` | `press` из `DumbSidebarItems` |
| `title` | `string` | подсказка; не задана — `label` |
| `chevronIcon` | `string` | класс шеврона |

`DumbSidebarItems`:

| проп | тип | что делает |
| --- | --- | --- |
| `items` | `readonly T[]`, `T extends { id: string }` | показанные пункты |
| `onMove` | `(from: number, to: number) => void` | переставили; не задан — перестановки нет |
| `children` | `(item: () => T, row: { press }) => JSX.Element` | содержимое строки, `<li>` ставит список |
