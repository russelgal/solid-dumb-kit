// Колбэк-ref, которому нужна уборка.
//
// В Solid 2.0 ref-колбэк — не место для жизненного цикла: `onCleanup` внутри
// него бросает (CLEANUP_IN_FORBIDDEN_SCOPE), мемо и эффекты — тоже
// (PRIMITIVE_IN_EFFECT_CALLBACK). Уборку регистрирует ФАБРИКА, которая отдаёт
// ref, — тело компонента или `bind(id)`, вычисленный в JSX (выражение
// `ref={…}` Solid считает в скоупе разметки, до входа в колбэк).
//
// `refCleanup(attach)` так и делает: `onCleanup` — сейчас, в скоупе вызова;
// `attach(el)` — когда элемент создан, его отписка запоминается и зовётся при
// размонтировании или перед следующим элементом того же ref.

import { onCleanup } from 'solid-js'

export function refCleanup<T>(attach: (el: T) => (() => void) | void): (el: T) => void {
  let release: (() => void) | void
  onCleanup(() => release?.())
  return (el) => {
    release?.()
    release = attach(el)
  }
}
