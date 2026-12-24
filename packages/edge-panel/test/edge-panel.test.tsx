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

  it('без onPinnedChange булавки нет; дети функцией видят состояние', () => {
    dispose = render(() => <DumbEdgePanel side="top">{(api) => <i>{api.shown() ? 'видна' : 'спрятана'}</i>}</DumbEdgePanel>, host)
    expect(host.querySelector('.dumb-edge-pin')).toBeNull()
    expect(panel().dataset.side).toBe('top')
    expect(host.querySelector('i')!.textContent).toBe('спрятана')
  })
})
