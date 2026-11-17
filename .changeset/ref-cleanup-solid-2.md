---
"@solid-dumb-kit/shared": minor
"@solid-dumb-kit/sortable": patch
"@solid-dumb-kit/sortable-dnd": patch
"@solid-dumb-kit/grid": patch
"@solid-dumb-kit/grid-dnd": patch
"@solid-dumb-kit/selection": patch
"@solid-dumb-kit/board": patch
"@solid-dumb-kit/context-menu": patch
"@solid-dumb-kit/timeline": patch
"@solid-dumb-kit/toast": patch
---

Кит работает на Solid 2.0.0. Там `onCleanup` внутри ref-колбэка бросает
`CLEANUP_IN_FORBIDDEN_SCOPE` и роняет реактивность всего экрана — падали
`DumbTable` с перетаскиванием, шахматка, доска, меню, тосты.

`ownedRef` из `shared` снят, вместо него `refCleanup(attach)`: фабрика ref
регистрирует уборку в своём скоупе, а `attach(el)` возвращает отписку —
`ref={refCleanup((el) => engine.attach(el))}`. Все обёртки движков и
компоненты переведены; `SelectionArea` заводит движок в теле компонента, а не
в ref.
