**English** · [Русский](ru/DumbEdgePanel.md)

# DumbEdgePanel

A panel at the edge of the window that stays out of the way, like the macOS Dock.

```tsx
import { createSignal } from 'solid-js'
import { DumbEdgePanel } from '@solid-dumb-kit/edge-panel'

const [pinned, setPinned] = createSignal(false)

<DumbEdgePanel
  side="bottom"
  pinned={pinned()}
  onPinnedChange={setPinned}
  aria-label="Open windows"
  class="flex items-center gap-1 bg-base-100 p-2 shadow-lg"
>
  …
</DumbEdgePanel>
```

## When it shows and hides

With a mouse:

- **reached the edge** — the panel slides out after 120 ms; a quick pass doesn't count;
- **left the window through that edge** — it slides out too. When the window isn't
  full screen there is nothing to bump into, and a fast move skips the last pixels
  in a single frame;
- **went deep into the page** (further than 96 px from the edge) — it hides. There is
  no timer: while the mouse is outside the window or near the edge, the panel stays.

Without a mouse (phone, tablet) scrolling drives it, like the bars in mobile Safari:
down — it leaves, up — it comes back, and at the very top it is always there. It
starts out visible.

From the keyboard it slides out when Tab reaches it.

It doesn't hide while something inside it is open (`popover`) or while `busy()` is
true — a menu outside the panel, a drag in progress.

## Pinning

`pinned` is held by you: only you know whether to remember it in the browser or in
the user's settings. Without `onPinnedChange` there is no pin button.

A pinned panel covers the page, so reserve room for it yourself — padding equal to
its height.

## Placement and looks

The kit sets only `position` and the edge, with zero specificity (`:where`) and in the `components` layer, so any
class of yours wins. Hiding uses `transform`; `translate` stays free, so a centred
panel (`left: 50%; translate: -50%`) hides just as well.

`--dumb-edge-away` (3.5rem) is how far past the edge the panel goes, so that its
shadow doesn't stick out.

## Props

| prop | type | what it does |
| --- | --- | --- |
| `side` | `'top' \| 'bottom' \| 'left' \| 'right'` | the edge; `bottom` by default |
| `pinned` | `boolean` | always visible |
| `onPinnedChange` | `(pinned: boolean) => void` | the pin was pressed; absent — no pin |
| `busy` | `() => boolean` | don't hide even if the mouse is gone |
| `onToggle` | `(shown: boolean) => void` | an unpinned panel slid out or hid |
| `deep` | `number` | how far from the edge counts as "deep", px; 96 |
| `showDelay`, `hideDelay` | `number` | how long to wait before showing and hiding, ms; 120 and 450 |
| `showDuration`, `hideDuration` | `number` | how long sliding in and out takes, ms; 260 and 390 (leaving eases in, so the edge slides away instead of vanishing) |
| `animate` | `boolean` | `false` — no motion; unset — follows `prefers-reduced-motion` |
| `icons`, `labels` | `{ pin, unpin }` | icon classes and captions of the pin |
| `children` | `JSX.Element \| (api) => JSX.Element` | a function gets `shown`, `pinned`, `toggle` |

## The engine without Solid

`createEdgeWatch({ side, onChange, … })` returns `attach(el)`, `show()` and
`destroy()`. It never reads layout: the pointer position comes with the event and the
window size is taken once and refreshed on `resize`.

`createExitPoint()` tells where the mouse left the window: outside it the browser reports
nothing, and after a fast move the last known place may be far from the edge. Call
`move(e)` on every move; `leave(e, width, height)` on `mouseleave` returns the point on the border.
