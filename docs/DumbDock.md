**English** · [Русский](ru/DumbDock.md)

# DumbDock

A macOS-like Dock for open windows: icons or labelled tiles.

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

The app owns the state: the dock reports what happened and waits for new `groups`.

## Groups

Groups are separated by a line. Each group has its own rules:

- `sortable: false` — the order is given and cannot be changed by hand;
- `accepts` — takes items from other groups: `true` for any, a list for the named ones.

So does each item:

- `fixed` — never moves or closes and is never pushed aside (Finder in macOS);
- `closable: false` — no cross, cannot be dragged out;
- `pinned` — stays in the dock when closed; with `compactPinned` its tile shrinks to the icon;
- `items` — sub-items: the icon becomes a [folder](#folder);
- `image` — a picture instead of the icon class: an app logo;
- `open` — the dot under the icon: running. When not set, the dot marks `active`.

**Pinning** is a group with `accepts: true`: dropping an item there calls `onMove` with
that group in `to`. Dragging a pinned item out calls `onUnpin`, not `onClose`.

## Gestures

- **drag along** — the item follows the pointer, neighbours make room;
- **drag out of the dock** (40 px or more) — closes or unpins; the dock closes the gap in
  advance, moving back or pressing Esc keeps everything;
- **middle click** — close;
- **Alt+arrows, Delete** — the same from the keyboard.

## Folder

An item with `items` is a folder, as in the macOS Dock. It opens on click, long press or the
arrow pointing away from the dock; without releasing you can move to a sub-item and let go
there. Cmd/Ctrl + click opens the item's own link in a new tab. Sub-items are rendered by
the same `face`; clicks on them arrive in `onOpen`.

A stack shows under the icon: counting the tile itself, as many sheets as there are
sub-items (at most five layers behind it, one for a single sub-item); the exact number is
in the label. The layers take their colour from the `--dumb-dock-tone` CSS variable on the
tile. A custom `face` should pass `aria-haspopup` and `aria-expanded` to its link.

`more="folder"` shows the overflow as a folder too. `onFolder` tells that a folder is open,
so the panel around must not hide.

`leafAction` puts a button in the corner of a sub-item: for example, to pin it to the dock as a group of its own.

## Look

`view="icons"` — icons that grow towards the pointer (`zoom`) at the window edge.
`view="labels"` — labelled tiles with the same gestures. `view="auto"` — tiles while they
all fit, icons otherwise.

With `minSize` the icons first shrink down to it — all at once, as in macOS.

What does not fit is taken from the end of the longest group and hidden behind “+N”. The
active and `fixed` items always stay. Use `more` to render your own list.

Styling is daisyUI classes; `classes` replaces them part by part: `plate`, `body`, `face`,
`icon`, `name`, `label`, `close`, `badge`, `sep`, `tool`, `folder` (the folder), `leaf` (a tile in it).

Hiding at the edge is the job of [DumbEdgePanel](DumbEdgePanel.md): put the dock inside it.
Keep the dock centred: it grows both ways.

## Props

| prop | type | what it does |
| --- | --- | --- |
| `groups` | `DumbDockGroup[]` | `{ id, label, items, sortable, accepts }` |
| `view` | `'icons' \| 'labels' \| 'auto'` | the look; `icons` by default |
| `side` | `'top' \| 'bottom' \| 'left' \| 'right'` | the edge; `bottom` by default |
| `active` | `string` | key of the current item |
| `onOpen`, `onContextMenu` | `(item, event) => void` | click and right click |
| `onClose`, `onUnpin` | `(item) => void` | closed, unpinned |
| `onMove` | `({ id, from, to, order }) => void` | moved; `order` is the new order of group `to` |
| `onDrag` | `(id \| null) => void` | picked up or released |
| `tools` | `DumbDockTool[]` | service tiles at the end |
| `onLongPress` | `(item, event) => boolean \| void` | the icon is held; `true` takes the press over |
| `leafAction` | `(item) => { icon, label, pressed, onClick } \| undefined` | a button on a folder sub-item |
| `onFolder` | `(id \| null) => void` | a folder opened or closed |
| `more` | `false \| 'folder' \| (hidden) => JSX.Element` | the overflow: hide, a folder, your own button |
| `minSize` | `number` | how small the icons may shrink when they do not fit, px |
| `size`, `gap`, `zoom` | `number` | 48, 8 and 1.85 (tiles do not grow) |
| `compactPinned` | `boolean` | a pinned tile shows only its icon |
| `room` | `number \| (screen) => number` | space for the dock, px, or computed from the window side; the window minus margins by default |
| `still` | `boolean \| 'hold'` | a menu is open nearby: no magnification, or freeze as is |
| `animate` | `boolean` | `false` — no motion; follows `prefers-reduced-motion` when not set |
| `closeSide` | `'left' \| 'right' \| 'auto'` | side of the cross |
| `face` | `(props) => JSX.Element` | your router's `Link` |
| `classes`, `labels` | object | classes and captions, part by part |

## Why it does not stutter

One pass per frame writes `transform`, bypassing signals. Layout is never read: an
IntersectionObserver reports where the dock is, a ResizeObserver reports tile lengths, the
rest is arithmetic. `createDockEngine` works without Solid.
