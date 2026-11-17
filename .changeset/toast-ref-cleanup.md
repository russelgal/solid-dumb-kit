---
"@solid-dumb-kit/toast": patch
"@solid-dumb-kit/props-table": patch
---

`DumbToaster`: ref плашки в стопке больше не зовёт `onCleanup` из колбэка —
на Solid 2.0.0 это `CLEANUP_IN_FORBIDDEN_SCOPE`, и первая же плашка роняла
реактивность. Наблюдатель высоты снимается через `refCleanup`.

`props-table` пересобран: его `dist/index.js` несёт рендер `@solidjs/web`
внутри, и там была копия rc.4.
