/*
  Уборка колбэк-ref под Solid 2.0: onCleanup внутри ref бросает, поэтому
  отписку регистрирует фабрика (refCleanup), а ref её только запоминает.
  Регрессия на утечку, найденную зондом по витрине: отписки движков из solid.ts
  при размонтировании не срабатывали.
*/
import { describe, it, expect } from 'vitest'
import { flush } from 'solid-js'
import { render } from '@solidjs/web'
import { refCleanup } from '../src/refCleanup'

const mount = (ui: () => unknown) => {
  const host = document.createElement('div')
  document.body.append(host)
  const dispose = render(ui as () => Element, host)
  flush()
  return () => { dispose(); flush(); host.remove() }
}

describe('refCleanup — уборка колбэк-ref', () => {
  it('отписка приходит при размонтировании, а не раньше', () => {
    let cleaned = false
    let attached: HTMLElement | undefined
    const un = mount(() => {
      const hold = refCleanup((el: HTMLElement) => {
        attached = el
        return () => { cleaned = true }
      })
      return <div ref={hold} />
    })
    expect(attached).toBeInstanceOf(HTMLElement)
    expect(cleaned).toBe(false)
    un()
    expect(cleaned).toBe(true)
  })

  it('фабрика в JSX: у каждой строки своя отписка', () => {
    let cleanups = 0
    const un = mount(() => {
      const bind = () => refCleanup((_el: HTMLElement) => () => { cleanups += 1 })
      return <ul><li ref={bind()} /><li ref={bind()} /></ul>
    })
    un()
    expect(cleanups).toBe(2)
  })

  it('без отписки — просто колбэк', () => {
    let seen = 0
    const un = mount(() => <div ref={refCleanup(() => { seen += 1 })} />)
    expect(seen).toBe(1)
    un()
  })
})
