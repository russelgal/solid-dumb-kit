**English** · [Русский](ru/DumbCombobox.md)

# DumbCombobox

A text field with a dropdown list: suggestions for free text, or a strict choice.

```tsx
import { DumbCombobox } from '@solid-dumb-kit/combobox'
```

## Why not `<datalist>`

The browser draws the `<datalist>` window: its own font and shadow, a second
line only in Chrome, no way to ask for space below the field, and nowhere to say
"searching" or "nothing found". `<select>` doesn't search at all.

## What the platform gives, what had to be added

From the platform:

- the list is `popover="manual"`, so it lives in the **top layer**: not clipped by
  an ancestor's `overflow`, no `z-index` auction, visible above a modal. `manual`,
  because `auto` would close a popover the field itself stands in;
- **CSS anchor positioning** — the browser picks the place, the width and the
  flip near a screen edge. Without it (Safari before 26) a fallback places the
  list with an `IntersectionObserver` and follows page scroll and resize.

Added here:

- search, ranking and highlighting of what was typed;
- keyboard control with **focus staying in the field**; the mouse doesn't take it
  either;
- groups, disabled options, a second line;
- "searching" and "nothing found" states;
- a window for long lists.

A closed list costs nothing: no nodes and no search over the options. Nothing is
animated and nothing forces a layout. A field wrapped in daisyUI `label.input`
(icon, unit) gets the list under the whole wrapper.

## Free text and strict choice

By default the list only suggests: what was typed stays typed.

```tsx
<DumbCombobox
  placeholder="City"
  options={() => cities}
  text={town}
  onText={setTown}
  onPick={(option) => setZone(option.item.zone)}
/>
```

Without `onPick`, picking an option passes its `label` to `onText`. With
`onPick` set, `onText` is not called on a pick — put the text there yourself if
you need it.

With `strict` the value is only an option:

```tsx
<DumbCombobox
  strict
  clearable
  options={() => staff}
  value={person}
  onPick={(option) => setPerson(option?.value ?? null)}
/>
```

The list opens on the current value with all options in place. Once you type,
Enter takes the first match. Leaving the field: a label typed in full counts as a
pick, an empty field means `onPick(null)` with `clearable`, anything else rolls
back.

The field holds the visible text, so with `name` the form submits the `label`,
not the `value`.

## Options

```ts
type ComboboxOption<T> = {
  value: string // key, unique per option
  label: string // seen in the list and in the field
  hint?: string // smaller second line: zone, phone
  group?: string // heading; groups go in order of first appearance
  disabled?: boolean // visible but not selectable; arrows skip it
  item: T // what stands behind the option — arrives in onPick
}
```

Options without a group go first.

## Search

By default every typed word must be found in `label` or `hint`, in any order,
ignoring case and treating «ё» as «е». Names that start with the typed text come
first, then matches at word starts, then matches inside a word. When the field
already holds a ready option and nothing was typed, the whole list is shown.

`filter={(option, query) => …}` is your own comparison. The same search is
exported as `matchOptions(options, query)`, and highlighting as
`highlightParts(text, query)`.

## Options from the server

`filter={false}` — the options are already selected outside, the component only
shows them.

```tsx
<DumbCombobox
  filter={false}
  options={found}
  loading={loading}
  empty={address().trim().length < 2 ? undefined : 'Address not found'}
  text={address}
  onText={(text) => {
    setAddress(text)
    search(text)
  }}
/>
```

While a new request is in flight and `options` is empty, the previous options
stay on screen with "Ищем…" below them. When `loading` is passed, a result line
stays under the list all the time ("Показано: 7"), so the list doesn't jump by
its height on every letter; change it with `found`. `note` takes its place.

In `strict` mode the value may be missing from the current options: the field
keeps the label it has already seen, and `valueLabel` supplies one that it
hasn't.

## Props

| prop | type | what it does |
| --- | --- | --- |
| `options` | `() => ComboboxOption<T>[]` | the options; required |
| `strict` | `true` | the value is only an option |
| `text` | `() => string` | free text: the field's content |
| `onText` | `(text) => void` | free text: what was typed; required. With `strict` — optional, for whoever searches outside |
| `value` | `() => string \| null \| undefined` | `strict`: `value` of the chosen option |
| `onPick` | `(option) => void` | an option was picked. With `strict` — required, `null` means cleared |
| `clearable` | `boolean` | `strict`: an empty field is an answer too |
| `valueLabel` | `() => string \| undefined` | `strict`: label of a value that is not among the options |
| `filter` | `false \| (option, query) => boolean` | own comparison; `false` — show as is |
| `loading` | `() => boolean` | options are being searched |
| `loadingText` | `string` | defaults to "Ищем…" |
| `empty` | `JSX.Element` | what to say when nothing matched. Not set: free text shows no list, `strict` says "Ничего не нашли" |
| `note` | `JSX.Element` | a note as the last line of the list; the list covers the caption under the field, so repeat it here |
| `found` | `(count) => string` | the result line when `loading` is passed; defaults to "Показано: N" |
| `class` | `string` | classes of the field; defaults to `input` |
| `listWidth` | `string` | minimum list width, CSS; never narrower than the field. Defaults to `16rem` |
| `id`, `name`, `placeholder`, `required` | | passed to the `<input>` |
| `type` | `'text' \| 'search' \| 'tel' \| 'email'` | defaults to `text` |
| `disabled` | `() => boolean` | the field is disabled, the list doesn't open |
| `ariaLabel` | `string` | a name for screen readers when there is no `<label>` |
| `inputRef` | `(el) => void` | the `<input>` itself |

The built-in texts are Russian; replace them with `loadingText`, `empty` and
`found`.

## Keyboard

The list opens on a press on the field, on typing and on ↑ ↓.

| key | what it does |
| --- | --- |
| ↑ ↓ | walk the list, skipping disabled options; open a closed one |
| PageUp, PageDown | 8 options at a time |
| Home, End | first and last — once an option is highlighted; before that, and with Shift, they move the caret |
| Enter | pick the highlighted option. Free text with nothing highlighted — the list closes and Enter submits the form; `strict` — an open list never lets Enter through |
| Esc | closes only the list: a modal around the field stays, typed free text stays, `strict` rolls back |

While an IME is composing a character, keys are not intercepted.

## Long lists

Up to 120 rows (options plus group headings) are all rendered, and rows grow with
their content — a long address wraps. Above that only the visible window is
rendered, row heights are fixed and long labels are cut with an ellipsis. The
list is at most 320px high.

## When NOT to use it

- A handful of fixed options and nothing to search — a plain `<select>`, or
  daisyUI `join` / tabs.
- Picking several values — it holds exactly one.
- Actions rather than a value — that is a menu:
  [`DumbContextMenu`](DumbContextMenu.md).
