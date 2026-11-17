---
'@solid-dumb-kit/context-menu': minor
---

`ref` отдаёт `{ open(ev), close() }` — меню открывается из своего `onContextMenu`,
а не слушает окно с отбором по `target`.
