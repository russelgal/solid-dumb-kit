// DumbCombobox в DOM: клавиатура, выбор, оба режима данных и значения.
//
// happy-dom не знает Popover API и раскладки — компонент зовёт `showPopover?.()`,
// а место списка проверяется в браузере, не здесь.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { DumbCombobox, type ComboboxOption, type DumbComboboxProps } from '../src'

const CITIES: Array<ComboboxOption<number>> = [
  { value: 'ufa', label: 'Уфа', hint: 'Екатеринбург', item: 1 },
  { value: 'omsk', label: 'Омск', item: 2, disabled: true },
  { value: 'orel', label: 'Орёл', item: 3 },
  { value: 'samara', label: 'Самара', item: 4 },
]

let host: HTMLDivElement
let dispose: (() => void) | undefined
let warn: ReturnType<typeof vi.spyOn>
let error: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  warn = vi.spyOn(console, 'warn')
  error = vi.spyOn(console, 'error')
})
afterEach(() => {
  dispose?.()
  dispose = undefined
  host.remove()
  // предупреждение Solid (чтение мимо графа, запись в скоупе) — провал
  expect(warn).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

function mount(props: DumbComboboxProps<number>) {
  host = document.createElement('div')
  document.body.appendChild(host)
  dispose = render(() => <DumbCombobox<number> {...props} />, host)
  return host.querySelector('input')!
}
const items = () => [...host.querySelectorAll<HTMLElement>('[role=option]')]
const labels = () => items().map((li) => li.querySelector('span span span')!.textContent)
const active = () => {
  const id = host.querySelector('input')!.getAttribute('aria-activedescendant')
  return id ? document.getElementById(id)!.querySelector('span span span')!.textContent : null
}
const status = () => host.querySelector('[role=status]')?.textContent
const press = (key: string, more: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more })
  host.querySelector('input')!.dispatchEvent(event)
  flush() // Esc и blur до document не доходят, а vitest.setup флашит там
  return event
}
const leave = () => {
  host.querySelector('input')!.dispatchEvent(new FocusEvent('blur'))
  flush()
}
const type = (text: string) => {
  const input = host.querySelector('input')!
  input.value = text
  input.dispatchEvent(new InputEvent('input', { bubbles: true }))
}
const down = (el: Element) => {
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

function free(more: Partial<DumbComboboxProps<number>> = {}, start = '') {
  const [text, setText] = createSignal(start)
  const onPick = vi.fn((o: ComboboxOption<number>) => { setText(o.label) })
  const input = mount({ options: () => CITIES, text, onText: (t: string) => { setText(t) }, onPick, ...more } as DumbComboboxProps<number>)
  return { input, text, onPick }
}
function strict(more: Partial<DumbComboboxProps<number>> = {}, start: string | null = 'ufa') {
  const [value, setValue] = createSignal<string | null>(start)
  const onPick = vi.fn((o: ComboboxOption<number> | null) => { setValue(o?.value ?? null) })
  const input = mount({ strict: true, options: () => CITIES, value, onPick, ...more } as DumbComboboxProps<number>)
  return { input, value, onPick }
}

describe('свободный текст', () => {
  it('закрытый — без узлов списка; набрали — подходящие с подсветкой', () => {
    const { input } = free()
    expect(input.getAttribute('role')).toBe('combobox')
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(host.querySelector('[role=listbox]')).toBeNull()

    type('ор')
    expect(labels()).toEqual(['Орёл'])
    expect(host.querySelector('mark')!.textContent).toBe('Ор')
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(input.getAttribute('aria-controls')).toBe(host.querySelector('[role=listbox]')!.id)
  })

  it('стрелки ходят мимо недоступного, текст поля не трогают; Enter выбирает', () => {
    const { input, onPick } = free()
    press('ArrowDown')
    expect(active()).toBeNull()
    press('ArrowDown')
    expect(active()).toBe('Уфа')
    press('ArrowDown')
    expect(active()).toBe('Орёл')
    press('ArrowUp')
    expect(active()).toBe('Уфа')
    press('End')
    expect(active()).toBe('Самара')
    press('Home')
    expect(active()).toBe('Уфа')
    expect(input.value).toBe('')

    expect(press('Enter').defaultPrevented).toBe(true)
    expect(onPick).toHaveBeenCalledWith(CITIES[0])
    expect(input.value).toBe('Уфа')
    expect(host.querySelector('[role=listbox]')).toBeNull()
  })

  it('Enter без выбранного варианта отдаётся форме, Home — каретке', () => {
    const { onPick } = free()
    type('а')
    expect(press('Home').defaultPrevented).toBe(false)
    expect(press('Enter').defaultPrevented).toBe(false)
    expect(onPick).not.toHaveBeenCalled()
    expect(host.querySelector('[role=listbox]')).toBeNull()
  })

  it('Esc закрывает только список и оставляет набранное', () => {
    const { input } = free()
    const outside = vi.fn()
    window.addEventListener('keydown', outside)
    type('са')
    press('ArrowDown')
    expect(press('Escape').defaultPrevented).toBe(true)
    expect(outside).toHaveBeenCalledTimes(1) // только ArrowDown
    expect(input.value).toBe('са')
    expect(host.querySelector('[role=listbox]')).toBeNull()
    // второй Esc — уже не наш
    expect(press('Escape').defaultPrevented).toBe(false)
    window.removeEventListener('keydown', outside)
  })

  it('мышь: фокус не уходит, клик выбирает и наружу не всплывает', () => {
    const { onPick } = free()
    const row = vi.fn()
    down(host.querySelector('input')!)
    expect(items()).toHaveLength(4)
    expect(down(items()[3]).defaultPrevented).toBe(true)
    document.body.onclick = row
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    items()[1].dispatchEvent(click)
    expect(onPick).not.toHaveBeenCalled() // недоступный
    expect(click.defaultPrevented).toBe(true) // подпись <label> поле не нажмёт
    items()[3].click()
    expect(onPick).toHaveBeenCalledWith(CITIES[3])
    document.body.onclick = null
  })

  it('без onPick выбор приходит текстом; готовое значение не сужает список', () => {
    const { text } = free({ onPick: undefined })
    type('сам')
    items()[0].click()
    expect(text()).toBe('Самара')
    down(host.querySelector('input')!)
    expect(items()).toHaveLength(4)
  })

  it('ничего не подошло: без `empty` списка нет, с ним — сказано словами', () => {
    free()
    type('ъъ')
    expect(host.querySelector('[role=listbox]')).toBeNull()
    dispose!()
    host.remove()
    free({ empty: 'Пусто' })
    type('ъъ')
    expect(status()).toBe('Пусто')
  })

  it('ушли из поля — список закрыт, набранное на месте', () => {
    const { input } = free()
    type('ор')
    leave()
    expect(host.querySelector('[role=listbox]')).toBeNull()
    expect(input.value).toBe('ор')
  })

  it('своё сравнение', () => {
    free({ filter: (o, q) => o.label.endsWith(q) })
    type('а')
    expect(labels()).toEqual(['Уфа', 'Самара'])
  })

  it('посреди набора иероглифа клавиши не наши', () => {
    free()
    type('с')
    expect(press('ArrowDown', { isComposing: true }).defaultPrevented).toBe(false)
  })
})

describe('строгий выбор', () => {
  it('открыт на нынешнем значении, весь список на месте', () => {
    const { input } = strict()
    expect(input.value).toBe('Уфа')
    press('ArrowDown')
    expect(items()).toHaveLength(4)
    expect(active()).toBe('Уфа')
    expect(items()[0].getAttribute('aria-selected')).toBe('true')
  })
  it('набрали — первый подходящий под Enter', () => {
    const { input, value } = strict()
    type('са')
    expect(active()).toBe('Самара')
    press('Enter')
    expect(value()).toBe('samara')
    expect(input.value).toBe('Самара')
  })
  it('недобранное откатывается: Esc и уход из поля', () => {
    const { input, onPick } = strict()
    type('са')
    press('Escape')
    expect(input.value).toBe('Уфа')
    type('са')
    leave()
    expect(input.value).toBe('Уфа')
    expect(onPick).not.toHaveBeenCalled()
  })
  it('название набрано целиком — это выбор; пустое поле — только при clearable', () => {
    const { input, value } = strict({ clearable: true })
    type('орел')
    leave()
    expect(value()).toBe('orel')
    type('')
    leave()
    expect(value()).toBeNull()
  })
  it('без clearable пустое поле возвращает значение', () => {
    const { input, value } = strict()
    type('')
    leave()
    expect(value()).toBe('ufa')
    expect(input.value).toBe('Уфа')
  })
  it('ничего не подошло — сказано без просьбы, Enter форму не шлёт', () => {
    const { input } = strict()
    type('ъъ')
    expect(status()).toBe('Ничего не нашли')
    expect(press('Enter').defaultPrevented).toBe(true)
    expect(input.value).toBe('Уфа')
  })
})

describe('варианты снаружи', () => {
  it('ищем — прежние на экране; ответ меняет их разом', async () => {
    const [found, setFound] = createSignal<Array<ComboboxOption<number>>>([])
    const [loading, setLoading] = createSignal(false)
    free({ filter: false, options: found, loading, empty: 'Нет таких' })

    setLoading(true)
    type('уф')
    expect(status()).toBe('Ищем…')
    expect(items()).toHaveLength(0)

    setFound([CITIES[0]])
    setLoading(false)
    await settle()
    expect(labels()).toEqual(['Уфа'])
    expect(status()).toBe('Показано: 1')
    const was = items()[0]

    // новая буква: выборка опустела, пока запрос в пути
    setFound([])
    setLoading(true)
    type('уфа')
    await settle()
    expect(labels()).toEqual(['Уфа'])
    expect(status()).toBe('Ищем…')
    expect(items()[0]).toBe(was) // узел тот же, а не нарисованный заново

    setLoading(false)
    await settle()
    expect(items()).toHaveLength(0)
    expect(status()).toBe('Нет таких')
  })
  it('стрелка держится за вариант, когда ответ его передвинул', async () => {
    const [found, setFound] = createSignal([CITIES[0], CITIES[3]])
    free({ filter: false, options: found })
    type('а')
    press('ArrowDown')
    press('ArrowDown')
    expect(active()).toBe('Самара')
    setFound([CITIES[3], CITIES[0]])
    await settle()
    expect(active()).toBe('Самара')
  })
  it('строгий выбор помнит название, которого среди вариантов уже нет', async () => {
    const [found, setFound] = createSignal([CITIES[2]])
    const { input } = strict({ filter: false, options: found }, 'orel')
    expect(input.value).toBe('Орёл')
    setFound([])
    await settle()
    expect(input.value).toBe('Орёл')
  })
})

describe('слова вокруг вариантов', () => {
  it('пояснение стоит под вариантами и не держит пустой список открытым', () => {
    free({ note: 'Своё тоже можно' })
    type('уф')
    expect(status()).toBe('Своё тоже можно')
    type('ъъ')
    expect(host.querySelector('[role=status]')).toBeNull()
  })
  it('нашлось по второй строке — подсвечена она', () => {
    free()
    type('екат')
    expect(labels()).toEqual(['Уфа'])
    expect(host.querySelector('mark')!.textContent).toBe('Екат')
  })
})

describe('группы и длинный список', () => {
  it('заголовок группы — не вариант, номера сквозные', () => {
    free({ options: () => [{ ...CITIES[0], group: 'Города' }, { ...CITIES[3], group: 'Города' }] })
    press('ArrowDown')
    expect(host.querySelector('.menu-title')!.textContent).toBe('Города')
    expect(items().map((li) => li.getAttribute('aria-posinset'))).toEqual(['1', '2'])
    expect(items()[0].getAttribute('aria-setsize')).toBe('2')
  })
  it('из пяти тысяч нарисованы десятки; End доводит до последнего', () => {
    const many = Array.from({ length: 5000 }, (_, i) => ({ value: `v${i}`, label: `Номер ${i}`, item: i }))
    free({ options: () => many })
    press('ArrowDown')
    expect(items().length).toBeLessThan(40)
    press('ArrowDown')
    press('End')
    expect(active()).toBe('Номер 4999')
    expect(items().length).toBeLessThan(40)
  })
})
