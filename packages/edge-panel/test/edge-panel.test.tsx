import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { DumbEdgePanel } from '../src'

let dispose: (() => void) | undefined
const host = document.createElement('div')
document.body.append(host)
afterEach(() => {
  dispose?.()
  dispose = undefined
  vi.useRealTimers()
})
const panel = () => host.querySelector<HTMLElement>('.dumb-edge')!
const away = () => panel().hasAttribute('data-away')

describe('DumbEdgePanel', () => {
  it('спрятана, булавка закрепляет; открепили — не выдёргивается, прячется следом', () => {
    vi.useFakeTimers()
    const [pinned, setPinned] = createSignal(false)
    dispose = render(
      () => (
        <DumbEdgePanel pinned={pinned()} onPinnedChange={setPinned} aria-label="Окна">
          окна
        </DumbEdgePanel>
      ),
      host,
    )
    expect(away()).toBe(true)
    const pin = () => host.querySelector<HTMLButtonElement>('.dumb-edge-pin')!
    pin().click()
    expect([pinned(), away(), pin().getAttribute('aria-pressed')]).toEqual([true, false, 'true'])
    pin().click()
    expect([pinned(), away()]).toEqual([false, false])
    vi.advanceTimersByTime(500)
    flush()
    expect(away()).toBe(true)
  })

  it('скорость показа и ухода — порознь, меняется на ходу; не задана — решает стиль', () => {
    const [ms, setMs] = createSignal<number | undefined>()
    dispose = render(() => <DumbEdgePanel showDuration={ms()} hideDuration={0} style={{ color: 'red' }}>окна</DumbEdgePanel>, host)
    const read = (name: string) => panel().style.getPropertyValue(name)
    expect([read('--dumb-edge-show'), read('--dumb-edge-hide'), read('color')]).toEqual(['', '0ms', 'red'])
    setMs(700)
    flush()
    expect(read('--dumb-edge-show')).toBe('700ms')
    setMs(undefined)
    flush()
    expect(read('--dumb-edge-show')).toBe('')
  })

  it('без onPinnedChange булавки нет; дети функцией видят состояние', () => {
    dispose = render(() => <DumbEdgePanel side="top">{(api) => <i>{api.shown() ? 'видна' : 'спрятана'}</i>}</DumbEdgePanel>, host)
    expect(host.querySelector('.dumb-edge-pin')).toBeNull()
    expect(panel().dataset.side).toBe('top')
    expect(host.querySelector('i')!.textContent).toBe('спрятана')
  })
})
