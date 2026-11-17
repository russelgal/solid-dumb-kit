---
"@solid-dumb-kit/context-menu": patch
---

Разделитель меню — просто пустой `li`: daisyUI 5 рисует пустой `li` внутри
`menu` линией в 1px сам (`.menu :where(li:empty)`), а класс `divider` поверх
него задавал высоту 1rem — выходила серая плашка вместо черты (wizard,
07.11.2026).
