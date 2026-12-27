**English** · [Русский](ru/DumbSidebar.md)

# DumbSidebar

A floating sidebar: collapses to icons and expands over the page.

```tsx
import { createSignal } from 'solid-js'
import { Link } from '@tanstack/solid-router'
import { DUMB_SIDE_ROW, DumbSidebar, DumbSidebarFace, DumbSidebarGroup } from '@solid-dumb-kit/sidebar'

const [rail, setRail] = createSignal(false)
const [open, setOpen] = createSignal(true)

<div class="flex min-h-screen">
  <DumbSidebar rail={rail()} onRail={setRail} label="Sections">
    <li>
      <Link to="/orders" class={DUMB_SIDE_ROW} title="Orders">
        <DumbSidebarFace icon="icon-[solar--cart-large-2-bold]" label="Orders" badge={3} />
      </Link>
    </li>
    <li>
      <DumbSidebarGroup icon="icon-[solar--box-bold]" label="Goods" open={open()} active={inside()} onToggle={setOpen}>
        <li>…</li>
      </DumbSidebarGroup>
    </li>
  </DumbSidebar>
  <main class="min-w-0 flex-1">…</main>
</div>
```

The package knows nothing about routers, permissions or what is in the menu. Whether it is
collapsed, which groups are open and the order of items are kept and remembered by the app.

## How it behaves

- A spacer sits in the flow, the plate lies on top of it. A collapsed menu expands without
  shifting the page, and icons stay where they are.
- **Mouse**: expands after 120 ms — passing by does not count — and collapses as soon as it leaves.
- **Keyboard**: Tab focus expands it; focus left behind by a click does not.
- **The current item** is the row with `aria-current="page"`, which routers set. On mount it is
  scrolled to the middle of the list.

Without `onRail` there is no collapse button. With no `top` either, the top row disappears.

## Row

`DUMB_SIDE_ROW` is the class for your link or button, `DumbSidebarFace` is its content. `icon` is
an icon class or a ready node: `icon={<img src="/ozon.svg" alt="" />}`. No size needed: the icon
slot is 20 px and `1em` inside equals it.

Labels are not visible in the rail, so give the link a `title`.

## Reordering

`DumbSidebarItems` is a list reordered by a long press (300 ms, mouse only: a finger press
scrolls the menu).

```tsx
<DumbSidebarItems items={menu()} onMove={(from, to) => save(from, to)}>
  {(item, { press }) => (
    <Link to={item().to} class={DUMB_SIDE_ROW} draggable="false" onPointerDown={press}>
      <DumbSidebarFace icon={item().icon} label={item().label} />
    </Link>
  )}
</DumbSidebarItems>
```

- `item` is a function: rows are keyed by `id` and are not recreated on reorder.
- `press` goes on the link itself, and into `onPress` of a group. `draggable="false"` is required:
  otherwise the browser drags the link.
- `from` and `to` are positions among the shown `items`. With hidden items, mapping is up to the app.
- A list inside `DumbSidebarGroup` works the same and reorders within itself.
- The click after a drop does not open the section. Without `onMove` it is just a list.

## Your content in the rail

`DUMB_SIDE_FADE` is the "fades with the labels" class. The state is on the root as attributes:

| attribute | when |
| --- | --- |
| `data-rail` | only icons are visible |
| `data-peek` | a collapsed menu is temporarily expanded |

In Tailwind that is the `in-*` variant: `in-data-rail:hidden` hides in the rail,
`hidden in-data-rail:block` shows only there.

## Glass

`glass` replaces the solid plate with a translucent, blurred one. Light or dark is decided by the
theme's `color-scheme` — daisyUI themes have it, set it in your own. No second prop and no
re-render on theme change.

The package paints no colored blotches — that is the theme's job: `--dumb-side-tint` is the glow
inside the plate, `--dumb-side-wall` the backdrop under it (any `background`); both default to `none`.

The plate stays solid when the browser lacks `backdrop-filter` or `light-dark()`, and when the
system asks for less transparency or more contrast.

## Sizes and colors

Styles ship with the component in the `components` layer, so a Tailwind class overrides them.
The package itself needs no `@source` — there are no Tailwind classes in it.

| variable | default |
| --- | --- |
| `--dumb-side-wide` | `16rem` — expanded width |
| `--dumb-side-rail` | `4rem` — rail width |
| `--dumb-side-gap` | `0.5rem` — gap between the plate and the window edge |
| `--dumb-side-radius` | plate radius; defaults to the theme's `--radius-box` |
| `--dumb-side-row-radius` | row radius; defaults to the theme's `--radius-field` |
| `--dumb-side-group-radius` | group backing radius; defaults to the theme's `--radius-box` |
| `--dumb-side-z` | `40` |

Set them on any ancestor or in the menu's own `style`. The material — `--dumb-side-bg`,
`--dumb-side-peek-bg`, `--dumb-side-line`, `--dumb-side-text`, `--dumb-side-text-dim`,
`--dumb-side-icon`, `--dumb-side-group-bg`, `--dumb-side-active-bg` — is set on the root:
override it in the menu's `class` or `style`; your content inside can read it.

The spacer is `base-200` to match the page: if yours differs, use `class="bg-base-100"`.

## Props

`DumbSidebar`:

| prop | type | what it does |
| --- | --- | --- |
| `rail` | `boolean` | collapsed to icons |
| `onRail` | `(rail: boolean) => void` | the button was pressed; without it there is no button |
| `label` | `string` | navigation name; «Разделы» |
| `labels` | `{ collapse, pin, collapseTitle, pinTitle }` | button texts and tooltips |
| `toggleIcon` | `string` | button icon class; three lines by default |
| `hover` | `'peek' \| 'dock'` | collapsed menu under the cursor: `peek` (default) expands over the page; `dock` stays put — the icon grows, its label shows beside it, a group opens a tiled popover |
| `glass` | `boolean` | glass |
| `brand` | `JSX.Element` | app mark at the start of the top row (a link home); with it the collapse button becomes an icon on the right and fades in the rail |
| `top` | `JSX.Element` | your content right of the button, fades in the rail |
| `bottom` | `JSX.Element` | a block pinned to the bottom |
| `onContextMenu` | `(event: MouseEvent) => void` | right click anywhere on the menu: open your own context menu |
| `class`, `style` | | menu root |

`DumbSidebarFace`:

| prop | type | what it does |
| --- | --- | --- |
| `icon` | `JSX.Element` | icon class or a node |
| `label` | `JSX.Element` | label |
| `badge` | `number \| string` | counter; `0` is hidden, above 99 — "99+" |

`DumbSidebarGroup` — the same three and:

| prop | type | what it does |
| --- | --- | --- |
| `open` | `boolean` | expanded |
| `onToggle` | `(open: boolean) => void` | the header was pressed |
| `active` | `boolean` | holds the current page: a collapsed group is marked |
| `onPress` | `(event: PointerEvent) => void` | `press` from `DumbSidebarItems` |
| `title` | `string` | tooltip; `label` by default |
| `chevronIcon` | `string` | chevron class |

`DumbSidebarItems`:

| prop | type | what it does |
| --- | --- | --- |
| `items` | `readonly T[]`, `T extends { id: string }` | shown items |
| `onMove` | `(from: number, to: number) => void` | reordered; without it there is no reordering |
| `children` | `(item: () => T, row: { press }) => JSX.Element` | row content; the list renders the `<li>` |
