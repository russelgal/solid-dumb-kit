[English](../DumbDock.md) · **Русский**

# DumbDock

Док открытых окон, как в macOS: значками или плашками с названиями.

```tsx
import { DumbDock } from '@solid-dumb-kit/dock'

<DumbDock
  view="icons"
  active={current()}
  groups={[
    { id: 'pinned', accepts: true, items: pinned() },
    { id: 'open', items: opened() },
  ]}
  onOpen={(item) => go(item.id)}
  onClose={(item) => close(item.id)}
  onUnpin={(item) => unpin(item.id)}
  onMove={({ id, from, to, order }) => save(id, from, to, order)}
/>
```

Состояние держит приложение: док сообщает, что сделали, и ждёт новые `groups`.

## Группы

Между группами стоит черта. У группы свои правила:

- `sortable: false` — порядок задан, руками не меняется;
- `accepts` — пускает чужих: `true` — из любой группы, список — из названных.

У значка — свои:

- `fixed` — стоит намертво и не закрывается, другие его не сдвигают (Finder в macOS);
- `closable: false` — ни крестика, ни вытаскивания;
- `pinned` — закреплён: остаётся в доке и закрытым; с `compactPinned` у плашки виден один значок;
- `open` — точка под значком: запущено. Не задано — точка у `active`.

**Закрепление** — это группа с `accepts: true`: перетащили в неё, пришёл `onMove`, где
`to` — её ключ. Вытащили закреплённый — придёт `onUnpin`, а не `onClose`.

## Жесты

- **потянуть вдоль** — взятое едет под мышью, соседи расступаются;
- **вытащить из дока** (от 40 px) — закроется или открепится; док смыкается заранее,
  вернули или нажали Esc — всё останется;
- **средняя кнопка** — закрыть;
- **Alt+стрелки, Delete** — то же с клавиатуры.

## Вид

`view="icons"` — значки, растут к мыши (`zoom`), у края окна. `view="labels"` — плашки,
жесты те же. `view="auto"` — плашки, пока все помещаются, иначе значки.

Не поместилось — прячется конец самой длинной группы, за кнопкой «+N». Открытое сейчас
и `fixed` не прячутся. Свой список вместо готового — `more`.

Оформление — классы daisyUI; `classes` заменяет их по частям: `plate`, `body`, `face`,
`icon`, `name`, `label`, `close`, `badge`, `sep`, `tool`.

Прятать у края — дело [DumbEdgePanel](DumbEdgePanel.md): док кладётся в неё содержимым.
Док центрируют: он раздаётся в обе стороны.

## Пропсы

| проп | тип | что делает |
| --- | --- | --- |
| `groups` | `DumbDockGroup[]` | `{ id, label, items, sortable, accepts }` |
| `view` | `'icons' \| 'labels' \| 'auto'` | вид; по умолчанию `icons` |
| `side` | `'top' \| 'bottom' \| 'left' \| 'right'` | край; по умолчанию `bottom` |
| `active` | `string` | ключ открытого сейчас |
| `onOpen`, `onContextMenu` | `(item, event) => void` | щелчок и правый щелчок |
| `onClose`, `onUnpin` | `(item) => void` | закрыли, открепили |
| `onMove` | `({ id, from, to, order }) => void` | переставили; `order` — новый порядок группы `to` |
| `onDrag` | `(id \| null) => void` | взяли или отпустили |
| `tools` | `DumbDockTool[]` | служебное в конце ряда |
| `more` | `false \| (hidden) => JSX.Element` | своя кнопка непоместившегося |
| `size`, `gap`, `zoom` | `number` | 48, 8 и 1.85 (у плашек рост 1) |
| `compactPinned` | `boolean` | закреплённая плашка — один значок без названия |
| `room` | `number` | сколько места у дока, px; по умолчанию — окно без полей |
| `still` | `boolean` | не увеличивать: рядом открыто меню |
| `animate` | `boolean` | `false` — без движения; не задан — по `prefers-reduced-motion` |
| `closeSide` | `'left' \| 'right' \| 'auto'` | сторона крестика |
| `face` | `(props) => JSX.Element` | своя ссылка: `Link` роутера |
| `classes`, `labels` | объект | классы и подписи по частям |

## Почему не дёргается

Один проход за кадр пишет `transform` мимо сигналов. Layout не читается: место дока
снимает IntersectionObserver, длины плашек — ResizeObserver, остальное — арифметика.
`createDockEngine` работает и без Solid.
