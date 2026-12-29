**English** · [Русский](README.ru.md)

# solid-dumb-kit

A small set of dependency-light **SolidJS** UI primitives that are easy to drop in and fully styleable — you own the markup, the kit wires the behaviour.

- **[SelectionArea](docs/SelectionArea.md)** — Finder-style rubber-band selection over a list/grid (Shift/Cmd to add). Zero-dep, no reflow.
- **[ResizableGrid](docs/ResizableGrid.md)** — resizable columns/rows panel layout, sizes persisted to `localStorage`.
- **[DumbSortable](docs/DumbSortable.md)** — zero-dep FLIP drag-reorder (vertical list **or** grid), no reflow during drag. Ships as a declarative component and a low-level `createDumbSortable` primitive.
- **[DumbTree](docs/DumbTree.md)** — sidebar tree *or* flat list with fuzzy search, sorting, persisted expand state and optional drag-reorder. Styled for Tailwind + daisyUI.
- **[DumbTable](docs/DumbTable.md)** — bring-your-own-columns table: sorting (client or server), row drag-reorder, pagination.
- **[DumbGallery](docs/DumbGallery.md)** — an image gallery: pick or drop files, look, reorder, upload. Uploads run through a queue and can be cancelled; the gallery never sees storage keys — only a signed URL from your server.
- **[DumbBoard](docs/DumbBoard.md)** — a board of sections: blocks move between sections, the sections themselves reorder and resize. Inside a section the DOM is never touched — only CSS `order` moves, and FLIP plays out the rest.
- **[DumbGrid](docs/DumbGrid.md)** — dashboard grid: blocks sized in whole columns/rows, drag and resize in grid steps, three layout modes (`flow` / `dense` / free `{x,y}`), optional visible grid, layout persisted. No element measurements during a gesture.
- **[utils](docs/utils.md)** — framework-free helpers: `ru-RU` number/date/size formatting, slugs, image extraction from a ZIP, imgproxy URLs.
- **[DumbFinder](docs/DumbFinder.md)** — a file manager over someone else's storage: folders, rubber-band selection, upload by dropping, move by dragging. Knows nothing about S3 — it talks to a `source` adapter, so anything can sit behind it.
- **[DumbTimeline](docs/DumbTimeline.md)** — a booking chart: resource rows × time columns. Nights, hours and day-long rentals on one grid; no measurements during a drag, and overlapping neighbours is impossible by construction.
- **[DumbDateRange](docs/DumbDateRange.md)** — a calendar for a day or a range, with occupancy shown before the click. Dates are strings, so timezones can't shift a night.
- **[DumbDateTimeRange](docs/DumbDateTimeRange.md)** — the same period, but with time: the strip of slots is drawn by dragging, a busy slot is hatched, and touching at the ends is not an overlap — check-out at 12:00 and check-in at 16:00 share a day, as they do in life.
- **[DumbModal](docs/DumbModal.md)** · **[DumbLightbox](docs/DumbLightbox.md)** · **[DumbContextMenu](docs/DumbContextMenu.md)** · **[DumbToast](docs/DumbToast.md)** — the top-layer family: native `<dialog>` and the Popover API with anchor positioning, so nothing fights over `z-index`.
- **[DumbCombobox](docs/DumbCombobox.md)** — a text field with a dropdown list: suggestions for free text or a strict choice, server options, keyboard, long lists; in the top layer, no forced layout.
- **[DumbEdgePanel](docs/DumbEdgePanel.md)** — a panel at the window edge, like the macOS Dock: slides out to the mouse, follows scrolling on touch screens, a pin keeps it.
- **[DumbDock](docs/DumbDock.md)** — a macOS-like Dock for open windows: groups, magnification, smooth reordering, drag out to close, pinning; as icons or labelled tiles.
- **[DumbSidebar](docs/DumbSidebar.md)** — a floating sidebar: collapses to an icon rail, expands over the page on hover and keyboard focus; groups, badges, long-press reordering, liquid glass.
- **[DumbPropsTable](docs/DumbPropsTable.md)** — a debug props table: name, type and value, functions and `undefined` included — exactly what `JSON.stringify` silently drops.
- **[DumbUserManager](docs/DumbUserManager.md)** — the admin screen: grant access, change a role, ban, set a password, revoke sessions. It has no idea what is behind it — every callback is optional, so the same screen serves an admin and a read-only viewer.
- **[Long lists](docs/Virtual.md)** — `createVirtualizer`: the list window is arithmetic over a declared row size, elements are never measured. Next to it `createRowIndex` — sorting and filtering a million rows in a worker, in chunks, cancelling stale requests.
- **[Locator](docs/Locator.md)** — alt-click an element to open its markup in your editor: a Vite plugin marks elements with their source location, a listener calls the dev server's own `/__open-in-editor`. Dev only, never in a build.
- **[Odata1C](docs/Odata1C.md)** — framework-free client for the 1C standard OData interface: Basic auth, request building, and the platform's quirks handled for you. Runs in the browser and in Node.

**🔗 Live demo:** https://solid-dumb-kit.vercel.app/ · runnable source in [`examples/`](examples/).

Version `0.x` targets **SolidJS 2** (`peerDependencies: solid-js >=2.0.0-rc.0`, `@solidjs/web`). The first line is not supported and the kit is not going back to it: the second line's API is called directly, with no compat layer. The gesture engines stay framework-agnostic regardless — `sortableCore`, `selectionCore` and `gridCore` run without Solid at all.

**📓 Changelog:** [CHANGELOG.md](CHANGELOG.md)

**🤖 For agents:** [the kit's MCP server](mcp/README.md) — packages, props, examples and the repo's rules without reading the sources; zero dependencies. Speaks stdio (next to a working copy) and HTTP: `claude mcp add --transport http solid-dumb-kit https://solid-dumb-kit.vercel.app/mcp` — one URL, no clone.

**🧠 Claude Code skills:** [`skills/`](skills) — `solid-dumb-kit` (components, props and examples from a command, no MCP needed) and `solid-2` (Solid 2 by the cheatsheet shipped in the package). Written in Russian. A hook comes with them: Solid 2 components can be edited only after the cheatsheet has been read, and Solid 1 leftovers are reported right after the edit. Install in Claude Code: `/plugin install solid-dumb-kit --marketplace russelgal/solid-dumb-kit`; if you edit the kit itself, link them from a clone: `ln -s "$PWD"/skills/* ~/.claude/skills/`.

**🧭 Write-ups:** [What turned out to be true](docs/Findings.md) — verified claims, with how they were verified · [Global DnD](docs/GlobalDnd.md) — dragging between unlike things (a proposal, not implemented)

## Install

The kit ships as one package per component, each with its own version and its own tag. Install only what you need: `@solid-dumb-kit/finder` won't drag `valibot` into a project that just wants a sortable list, and the table and DnD packages have no runtime deps at all — they run on bare browser events.

**Not on npm yet** — packages install straight from GitHub, as a subdirectory of the repo:

```bash
pnpm add "github:russelgal/solid-dumb-kit#path:/packages/table"
# peer dep:
pnpm add solid-js
```

The `#path:/packages/<name>` tail is all you need — it picks the package. Pinning a version is optional: pnpm records the resolved commit in the lockfile, so installs stay reproducible. A prebuilt `dist/` is committed, so nothing needs building on your side.

The consumer side needs **pnpm**: npm and bun can't install a subdirectory of a git repo (bun 1.4 turns `#path:` into a ref and gets a 404). The kit itself is developed on bun — that's the repo's own business and doesn't affect your project.

Packages update **one at a time** — that's the whole point of the split:

```bash
pnpm up @solid-dumb-kit/table
```

Want a hard pin, add a tag; they're short, named after the folder:

```bash
pnpm add "github:russelgal/solid-dumb-kit#table@0.5.0&path:/packages/table"
```

Links between packages are compiled into the build rather than declared as dependencies: `workspace:` specifiers don't resolve over a git install. The cost is 0.1–5 KB gzip per package, and it buys the ability to install them separately.

Packages split by **how the gesture is driven**. That's the one division that matters here: pointer events and native drag-and-drop are two separate implementations, and half the components exist in both.

**Pointer** — works with a finger, we work out the drop zone ourselves:

| package | what's inside | pulls in |
| --- | --- | --- |
| `@solid-dumb-kit/sortable` | `DumbSortable`, `createSortableGroup` — list, grid, dragging between columns | — |
| `@solid-dumb-kit/selection` | `SelectionArea` — marquee selection | — |
| `@solid-dumb-kit/grid` | `DumbGrid` — dashboard grid, nesting, transfer between grids | `valibot` |
| `@solid-dumb-kit/resizable-grid` | `ResizableGrid` — resizable panels | `valibot` |

**Native DnD** — the browser picks the zone, no touch support:

| package | what's inside | pulls in |
| --- | --- | --- |
| `@solid-dumb-kit/sortable-dnd` | `DumbSortableDnd` — list and tile grid | — |
| `@solid-dumb-kit/grid-dnd` | `DumbGridDnd` — grid, two boards, transfer between them | — |
| `@solid-dumb-kit/gallery` | `DumbGallery` — images: picking, order, queued uploads | — |
| `@solid-dumb-kit/board` | `DumbBoard` — sections with blocks, moves between them, section resize | — |

**Data and utilities** — the gesture isn't the point:

| package | what's inside | pulls in |
| --- | --- | --- |
| `@solid-dumb-kit/table` | `DumbTable`, `DumbPagination` | — |
| `@solid-dumb-kit/tree` | `DumbTree` — tree and flat list | — |
| `@solid-dumb-kit/timeline` | `DumbTimeline` — booking chart: nights, hours, day rentals | `temporal-polyfill` |
| `@solid-dumb-kit/date-range` | `DumbDateRange`, `DumbDateTimeRange`, `DumbTimeSelect` — day, period, period with time | — |
| `@solid-dumb-kit/combobox` | `DumbCombobox` — a text field with a dropdown list: free text or strict choice | — |
| `@solid-dumb-kit/modal` | `DumbModal` — native `<dialog>` in the top layer | — |
| `@solid-dumb-kit/lightbox` | `DumbLightbox` — full-screen image viewer | — |
| `@solid-dumb-kit/context-menu` | `DumbContextMenu`, `DumbPopover` — right click and cards at a point | — |
| `@solid-dumb-kit/toast` | `DumbToaster`, `toast` — messages and questions | — |
| `@solid-dumb-kit/edge-panel` | `DumbEdgePanel` — a panel at the window edge, like the macOS Dock | — |
| `@solid-dumb-kit/dock` | `DumbDock` — a macOS-like Dock: groups, reordering, pinning, drag out to close | — |
| `@solid-dumb-kit/sidebar` | `DumbSidebar` — a floating sidebar: icon rail, groups, reordering, glass | — |
| `@solid-dumb-kit/finder` | `DumbFinder` — files in a store: folders, selection, upload, move | — |
| `@solid-dumb-kit/user-manager` | `DumbUserManager` — access for staff: roles, bans, passwords, sessions | — |
| `@solid-dumb-kit/props-table` | `DumbPropsTable` — a props table straight from the type | — |
| `@solid-dumb-kit/odata-1c` | 1C OData client — no Solid needed | — |
| `@solid-dumb-kit/locator` | alt-click an element to open its markup in your editor — a Vite plugin plus a listener, dev only | `@babel/parser` |
| `@solid-dumb-kit/utils` | format, slug, zip, imgproxy | `fflate`, `slug` |

**Foundation** — everything else stands on it, installs itself as a dependency:

| package | what's inside | pulls in |
| --- | --- | --- |
| `@solid-dumb-kit/shared` | FLIP, autoscroll, viewport, gesture rules | — |

## Quick start

```tsx
import { SelectionArea, ResizableGrid, DumbSortable } from 'solid-dumb-kit'
```

Runnable examples (one per component) live in [`examples/`](examples/).

## Exports

| Export | Kind | Doc |
| --- | --- | --- |
| `SelectionArea` / `SelectionAreaProps` / `IntersectMode` | component | [docs/SelectionArea.md](docs/SelectionArea.md) |
| `ResizableGrid` / `ResizableGridProps` / `GridPanel` | component | [docs/ResizableGrid.md](docs/ResizableGrid.md) |
| `DumbSortable` / `DumbSortableProps` | component | [docs/DumbSortable.md](docs/DumbSortable.md) |
| `createSelectionArea` / `SelectionCoreOptions` | primitive | [docs/SelectionArea.md](docs/SelectionArea.md) |
| `createDumbSortable` / `DumbSortableHandle` / `DumbSortableOptions` | primitive | [docs/DumbSortable.md#createdumbsortable-primitive](docs/DumbSortable.md#createdumbsortable-primitive) |
| `DumbTree` / `DumbTreeProps` / `DumbTreeNode` / `DumbTreeIcons` / `DumbTreeLabels` | component | [docs/DumbTree.md](docs/DumbTree.md) |
| `DumbTable` / `DumbTableProps` / `DumbColumn` | component | [docs/DumbTable.md](docs/DumbTable.md) |
| `DumbPagination` / `DumbPaginationProps` / `buildPageNumbers` | component | [docs/DumbTable.md#dumbpagination](docs/DumbTable.md#dumbpagination) |
| `DumbGrid` / `DumbGridProps` / `DumbGridItem` / `DumbGridLayout` / `mergeLayout` | component | [docs/DumbGrid.md](docs/DumbGrid.md) |
| `createDumbGrid` / `DumbGridHandle` / `createGridEngine` / `DumbGridOptions` / `DumbGridBlock` | primitive | [docs/DumbGrid.md#createdumbgrid-primitive](docs/DumbGrid.md#createdumbgrid-primitive) |
| `packFlow` / `cellRect` / `colWidth` / `spanSize` / `rowCount` / `insertIndex` / `moveDeltas` / `snapSpan` | grid maths | [docs/DumbGrid.md#engine-without-a-framework](docs/DumbGrid.md#engine-without-a-framework) |
| `Rub0` / `Rub2` / `Rub4` / `Rub0R` / `RubR2` / `fmtNum` / `fmtPrice` | formatting | [docs/utils.md#fmt--numbers-dates-sizes](docs/utils.md#fmt--numbers-dates-sizes) |
| `fmtDate` / `fmtDateTime` / `fmtDateTimeShort` / `fmtTime` / `fmtDateMonth` / `timeAgo` / `fmtSize` | formatting | [docs/utils.md#dates](docs/utils.md#dates) |
| `genSlug` | util | [docs/utils.md#genslug--url-slugs](docs/utils.md#genslug--url-slugs) |
| `extractImagesFromZip` | util | [docs/utils.md#extractimagesfromzip--images-out-of-a-zip](docs/utils.md#extractimagesfromzip--images-out-of-a-zip) |
| `imgproxyUrl` / `configureImgproxy` / `ImgproxyOps` / `ImgproxyConfig` | util | [docs/utils.md#imgproxyurl--imgproxy-url-builder](docs/utils.md#imgproxyurl--imgproxy-url-builder) |
| `DumbPropsTable` / `DumbPropsTableProps` / `dumpProps` / `describe` / `DumpRow` | component | [docs/DumbPropsTable.md](docs/DumbPropsTable.md) |
| `DumbUserManager` / `DumbUserManagerProps` / `UserRow` / `RoleOption` / `UserManagerLabels` / `suggestPassword` | component | [docs/DumbUserManager.md](docs/DumbUserManager.md) |
| `createVirtualizer` / `scrollOffsetFor` / `VirtualOptions` / `VirtualRange` / `MAX_SCROLL_HEIGHT` | primitive | [docs/Virtual.md](docs/Virtual.md) |
| `createRowIndex` / `RowIndexOptions` / `RowIndexResult` / `RowColumn` / `RowQuery` | primitive | [docs/Virtual.md#createrowindex--sorting-and-filtering-off-the-main-thread](docs/Virtual.md#createrowindex--sorting-and-filtering-off-the-main-thread) |
| `OdataClient` / `createOdataClient` / `OdataClientOptions` / `OdataListResponse` | client | [docs/Odata1C.md](docs/Odata1C.md) |
| `OdataError` / `odataString` / `toBase64` | client | [docs/Odata1C.md#helpers](docs/Odata1C.md#helpers) |
| `createLocator` / `locator` / `markLocations` / `LocatorOptions` / `LocatorPluginOptions` | tool | [docs/Locator.md](docs/Locator.md) |

## CSS

- **SelectionArea** draws its rubber band inline — nothing to import.
- **ResizableGrid** injects its handle styles at runtime — no import needed.
- **DumbSortable** uses inline transforms only — no CSS needed.
- **DumbTable** inlines structural styles only — colours, borders and hovers come from your `tableClass`/`headClass`/`rowClass`.
- **DumbTree** is the exception: it renders Tailwind + daisyUI class names, so it expects those in your app. Icons are passed in as class names (the kit bundles no icon set).

## Dependencies

`solid-js` and `@solidjs/web` (Solid 2) are the only peers. Runtime deps are small and scoped: `valibot` (ResizableGrid, DumbGrid — layout validation), `temporal-polyfill` (DumbTimeline), `slug` (`genSlug`), and `fflate` — the latter behind a dynamic `import()`, so it loads only when a ZIP is actually unpacked. `Odata1C` adds nothing at all — it is plain `fetch`.

## License

MIT
