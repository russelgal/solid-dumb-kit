import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { DUMB_SIDE_ROW, DumbSidebar, DumbSidebarFace, DumbSidebarGroup, type DumbSidebarProps } from '../src'

let dispose: (() => void) | undefined
const host = document.createElement('div')
document.body.append(host)

const warn = vi.spyOn(console, 'warn')
const error = vi.spyOn(console, 'error')
beforeEach(() => {
  vi.useFakeTimers()
  warn.mockClear()
  error.mockClear()
})
afterEach(() => {
  dispose?.()
  dispose = undefined
  vi.useRealTimers()
  // Solid пишет о нарушениях реактивности в консоль: у пакета она обязана быть чистой
  expect([...warn.mock.calls, ...error.mock.calls]).toEqual([])
})

const one = <T extends Element = HTMLElement>(selector: string) => host.querySelector<T>(selector)!
const root = () => one('.dumb-side')
const state = () => [root().hasAttribute('data-rail'), root().hasAttribute('data-peek')]
const WIDE = [false, false]
const RAIL = [true, false]
const PEEK = [false, true]

const mouse = (type: 'mouseenter' | 'mouseleave') => {
  root().dispatchEvent(new MouseEvent(type))
  flush()
}
const wait = (ms: number) => {
  vi.advanceTimersByTime(ms)
  flush()
}

function mount(props: Partial<DumbSidebarProps> = {}, start = true) {
  const [rail, setRail] = createSignal(start)
  const onRail = vi.fn((next: boolean) => {
    setRail(next)
  })
  dispose = render(
    () => (
      <DumbSidebar rail={rail()} onRail={onRail} {...props}>
        <li>
          <a href="#stock" class={DUMB_SIDE_ROW}>
            <DumbSidebarFace icon="icon-box" label="Склад" badge={3} />
          </a>
        </li>
        <li>
          <a href="#orders" class={DUMB_SIDE_ROW} aria-current="page">
            <DumbSidebarFace icon="icon-cart" label="Заказы" />
          </a>
        </li>
      </DumbSidebar>
    ),
    host,
  )
  flush()
  return { onRail, setRail }
}

describe('DumbSidebar', () => {
  it('рейка раскрывается по наведению через паузу, уход сворачивает', () => {
    mount()
    expect(state()).toEqual(RAIL)
    mouse('mouseenter')
    wait(119)
    expect(state()).toEqual(RAIL)
    wait(1)
    expect(state()).toEqual(PEEK)
    mouse('mouseleave')
    expect(state()).toEqual(RAIL)
  })

  it('пролёт курсора мимо меню не раскрывает; развёрнутому наведение безразлично', () => {
    const { setRail } = mount()
    mouse('mouseenter')
    wait(60)
    mouse('mouseleave')
    wait(500)
    expect(state()).toEqual(RAIL)
    setRail(false)
    flush()
    mouse('mouseenter')
    wait(500)
    expect(state()).toEqual(WIDE)
  })

  it('клавиатурный фокус раскрывает, фокус от щелчка — нет; ушёл из меню — свернулось', () => {
    mount()
    const [first, second] = [...host.querySelectorAll<HTMLElement>('a')]
    const matches = vi.spyOn(first!, 'matches').mockReturnValue(false)
    const focusIn = (el: HTMLElement) => {
      el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
      flush()
    }
    const focusOut = (el: HTMLElement, to: HTMLElement | null) => {
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: to }))
      flush()
    }
    focusIn(first!)
    expect(matches).toHaveBeenCalledWith(':focus-visible')
    expect(state()).toEqual(RAIL)
    matches.mockReturnValue(true)
    focusIn(first!)
    expect(state()).toEqual(PEEK)
    focusOut(first!, second!)
    expect(state()).toEqual(PEEK)
    focusOut(second!, null)
    expect(state()).toEqual(RAIL)
  })

  it('кнопка зовёт onRail с новым состоянием, тексты и aria-expanded — по нему', () => {
    const { onRail } = mount({ labels: { pin: 'Развернуть' } }, false)
    const button = () => one<HTMLButtonElement>('.dumb-side-top button')
    const look = () => [button().getAttribute('aria-expanded'), button().title, button().textContent]
    expect(look()).toEqual(['true', 'Свернуть меню до значков', 'Свернуть меню'])
    button().click()
    flush()
    expect(onRail).toHaveBeenLastCalledWith(true)
    expect(state()).toEqual(RAIL)
    expect(look()).toEqual(['false', 'Закрепить меню развёрнутым', 'Развернуть'])
    button().click()
    flush()
    expect(onRail).toHaveBeenLastCalledWith(false)
    expect(state()).toEqual(WIDE)
  })

  it('свернули под курсором — раскрытие ждёт нового наведения', () => {
    mount({}, false)
    mouse('mouseenter')
    one<HTMLButtonElement>('.dumb-side-top button').click()
    wait(500)
    expect(state()).toEqual(RAIL)
  })

  it('состояние держит потребитель: не поменял rail — меню не свернулось', () => {
    const onRail = vi.fn()
    mount({ rail: false, onRail })
    one<HTMLButtonElement>('.dumb-side-top button').click()
    flush()
    expect(onRail).toHaveBeenCalledExactlyOnceWith(true)
    expect(state()).toEqual(WIDE)
  })

  it('знак приложения: стоит первым, кнопка сворачивания — значком с подписью для читалки', () => {
    const onRail = vi.fn()
    mount({ rail: false, onRail, brand: <a href="/">Знак</a> })
    expect(one('.dumb-side-top').firstElementChild?.className).toBe('dumb-side-brand')
    const button = one<HTMLButtonElement>('.dumb-side-top button.dumb-side-toggle')
    expect(button.getAttribute('aria-label')).toBe('Свернуть меню до значков')
    expect(button.querySelector('.dumb-side-label')).toBeNull()
    button.click()
    flush()
    expect(onRail).toHaveBeenCalledWith(true)
  })

  it('верх, низ, стекло и название — по пропсам; без onRail и top верхней строки нет', () => {
    mount({ onRail: undefined, label: 'Меню', class: 'mine', style: { '--dumb-side-wide': '18rem' } })
    expect(one('.dumb-side-top')).toBeNull()
    expect(one('.dumb-side-bottom')).toBeNull()
    expect(one('nav').getAttribute('aria-label')).toBe('Меню')
    expect(root().classList.contains('mine')).toBe(true)
    expect(root().style.getPropertyValue('--dumb-side-wide')).toBe('18rem')
    expect(root().hasAttribute('data-glass')).toBe(false)
    dispose!()
    mount({ onRail: undefined, glass: true, top: <b>верх</b>, bottom: <i>низ</i> })
    expect(one('.dumb-side-top').textContent).toBe('верх')
    expect(one('.dumb-side-bottom i').textContent).toBe('низ')
    expect(root().hasAttribute('data-glass')).toBe(true)
  })

  it('при монтировании текущий пункт прокручен в середину', () => {
    const scroll = vi.fn()
    const was = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = function (this: Element, options) {
      scroll(this.textContent, options)
    }
    mount()
    Element.prototype.scrollIntoView = was
    expect(scroll).toHaveBeenCalledExactlyOnceWith('Заказы', { block: 'center' })
  })
})

describe('DumbSidebarFace', () => {
  it('значок — классом или узлом; счётчик прячет ноль и сокращает сотни', () => {
    const [badge, setBadge] = createSignal<number | string | undefined>(3)
    const [icon, setIcon] = createSignal('icon-box')
    dispose = render(
      () => (
        <>
          <p><DumbSidebarFace icon={icon()} label="Склад" badge={badge()} /></p>
          <div><DumbSidebarFace icon={<img src="/logo.png" alt="" />} label="Озон" /></div>
        </>
      ),
      host,
    )
    expect(one('p .dumb-side-icon > span').className).toBe('icon-box')
    expect(host.querySelectorAll('div .dumb-side-icon > img')).toHaveLength(1)
    const shown = () => one('p .dumb-side-badge')?.textContent
    expect(shown()).toBe('3')
    const seen = [100, 99, 0, 'new', undefined].map((next) => {
      setBadge(next)
      flush()
      return shown()
    })
    expect(seen).toEqual(['99+', '99', undefined, 'new', undefined])
    setIcon('icon-cart')
    flush()
    expect(one('p .dumb-side-icon > span').className).toBe('icon-cart')
  })
})

describe('DumbSidebarGroup', () => {
  it('заголовок зовёт onToggle, раскрытость и отметка — по пропсам', () => {
    const [open, setOpen] = createSignal(false)
    const [active, setActive] = createSignal(true)
    const onToggle = vi.fn((next: boolean) => {
      setOpen(next)
    })
    const onPress = vi.fn()
    dispose = render(
      () => (
        <DumbSidebarGroup icon="icon-box" label="Товары" open={open()} active={active()} onToggle={onToggle} onPress={onPress}>
          <li>Каталог</li>
        </DumbSidebarGroup>
      ),
      host,
    )
    const group = () => one('.dumb-side-group')
    const head = () => one<HTMLButtonElement>('.dumb-side-head')
    const look = () => [head().getAttribute('aria-expanded'), group().hasAttribute('data-open'), group().hasAttribute('data-active')]
    expect(look()).toEqual(['false', false, true])
    expect(head().title).toBe('Товары')
    head().click()
    flush()
    expect(onToggle).toHaveBeenLastCalledWith(true)
    expect(look()).toEqual(['true', true, true])
    setActive(false)
    flush()
    expect(look()).toEqual(['true', true, false])
    head().click()
    flush()
    expect(onToggle).toHaveBeenLastCalledWith(false)
    one('.dumb-side-panel li').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(onPress).not.toHaveBeenCalled()
    head().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('док: рейка не раскрывается, группа показывает окошко, щелчок по пункту его закрывает', () => {
    const onToggle = vi.fn()
    const onRail = vi.fn()
    dispose = render(
      () => (
        <DumbSidebar rail hover="dock" brand={<b>Б</b>} onRail={onRail}>
          <li>
            <a href="#stock" class={DUMB_SIDE_ROW}><DumbSidebarFace icon="icon-box" label="Склад" /></a>
          </li>
          <li>
            <DumbSidebarGroup icon="icon-pan" label="Кухня" open onToggle={onToggle}>
              <li><a href="#menu" class={DUMB_SIDE_ROW}><DumbSidebarFace icon="icon-menu" label="Меню" /></a></li>
            </DumbSidebarGroup>
          </li>
        </DumbSidebar>
      ),
      host,
    )
    flush()
    const group = one('.dumb-side-group')
    const look = () => [group.hasAttribute('data-open'), group.hasAttribute('data-fly'), one('.dumb-side-head').getAttribute('aria-expanded')]
    mouse('mouseenter')
    wait(500)
    expect(state()).toEqual(RAIL)
    expect(look()).toEqual([false, false, 'false'])
    group.dispatchEvent(new MouseEvent('mouseenter'))
    wait(90)
    expect(look()).toEqual([false, true, 'true'])
    // Ушли и вернулись раньше паузы — окошко осталось
    group.dispatchEvent(new MouseEvent('mouseleave'))
    wait(100)
    group.dispatchEvent(new MouseEvent('mouseenter'))
    wait(300)
    expect(look()).toEqual([false, true, 'true'])
    one('.dumb-side-panel a').click()
    flush()
    expect(look()).toEqual([false, false, 'false'])
    expect(onToggle).not.toHaveBeenCalled()
    one('.dumb-side-bottom button').click()
    expect(onRail).toHaveBeenCalledWith(false)
  })

  it('док: подпись у значка под курсором, у группы её нет', () => {
    mount({ hover: 'dock' })
    const over = (selector: string) => one(selector).dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    over('a[href="#orders"] .dumb-side-icon')
    expect(one('.dumb-side-tip').textContent).toBe('Заказы')
    expect(one('a[href="#orders"]').hasAttribute('data-dumb-tip')).toBe(true)
    over('a[href="#stock"]')
    expect(one('.dumb-side-tip').textContent).toBe('Склад')
    expect(one('a[href="#orders"]').hasAttribute('data-dumb-tip')).toBe(false)
  })
})
