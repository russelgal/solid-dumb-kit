// DumbTable: колонки, сортировка (клиентская и серверная), пагинация, ручки драга.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render } from 'solid-js/web'
import { createSignal } from 'solid-js'
import { DumbTable, type DumbColumn } from '../src/DumbTable'
import { DumbPagination, buildPageNumbers } from '../src/DumbPagination'

type Row = { id: string; name: string; price: number }

const ROWS: Row[] = [
  { id: 'b', name: 'Бета', price: 30 },
  { id: 'a', name: 'Альфа', price: 10 },
  { id: 'c', name: 'Гамма', price: 20 },
]

const COLS: DumbColumn<Row>[] = [
  { key: 'name', label: 'Название', sortable: true },
  { key: 'price', label: 'Цена', sortable: true, align: 'right' },
  { key: 'act', label: '', stopClick: true, render: () => <button>купить</button> },
]

const disposers: Array<() => void> = []
afterEach(() => { disposers.splice(0).forEach((d) => d()) })

function mount(comp: () => any) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  disposers.push(render(comp, host))
  return host
}

const bodyTexts = (host: HTMLElement, cell = 0) =>
  Array.from(host.querySelectorAll('tbody tr')).map(
    (tr) => tr.querySelectorAll('td')[cell]?.textContent?.trim() ?? '',
  )

describe('DumbTable — колонки', () => {
  it('рисует заголовки и строки в порядке данных', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} />)
    expect(Array.from(host.querySelectorAll('th')).map((th) => th.textContent?.replace(/[▲▼⇅]/g, '').trim()))
      .toEqual(['Название', 'Цена', ''])
    expect(bodyTexts(host)).toEqual(['Бета', 'Альфа', 'Гамма'])
  })

  it('значение по умолчанию берётся по key, render перебивает', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} />)
    expect(bodyTexts(host, 1)).toEqual(['30', '10', '20'])   // без render — сырое значение
    expect(bodyTexts(host, 2)).toEqual(['купить', 'купить', 'купить'])
  })

  it('align — классом и только не «влево»; инлайн-стилей у ячеек нет, ширина — у заголовка', () => {
    const cols = [{ ...COLS[0]!, width: '12rem' }, ...COLS.slice(1)]
    const host = mount(() => <DumbTable rows={ROWS} columns={cols} rowId={(r) => r.id} />)
    const [name, price] = Array.from(host.querySelectorAll('tbody tr:first-child td')) as HTMLElement[]
    expect(price!.className).toBe('text-right')
    expect(name!.hasAttribute('class')).toBe(false)
    expect(Array.from(host.querySelectorAll('td')).some((td) => td.hasAttribute('style'))).toBe(false)
    const head = host.querySelector('th') as HTMLElement
    expect(head.style.width).toBe('12rem')
    expect(head.style.textAlign).toBe('')
  })

  it('строки получают data-key — по нему их находит SelectionArea', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} />)
    expect(Array.from(host.querySelectorAll('tbody tr')).map((tr) => tr.getAttribute('data-key')))
      .toEqual(['b', 'a', 'c'])
  })

  it('rowStyle кладёт стиль на строку (например view-transition-name)', () => {
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id}
                 rowStyle={(r) => ({ 'view-transition-name': `row-${r.id}` })} />
    ))
    const first = host.querySelector('tbody tr') as HTMLElement
    expect(first.style.getPropertyValue('view-transition-name')).toBe('row-b')
  })

  it('показывает empty, когда строк нет', () => {
    const host = mount(() => <DumbTable rows={[]} columns={COLS} empty={<p>пусто</p>} />)
    expect(host.textContent).toContain('пусто')
    expect(host.querySelector('table')).toBeNull()
  })
})

describe('DumbTable — шапка', () => {
  it('head встаёт строкой над подписями колонок, правый клик по подписям уходит наверх', () => {
    const onHeadContextMenu = vi.fn()
    const host = mount(() => (
      <DumbTable
        rows={ROWS}
        columns={COLS}
        head={<tr><th colSpan={COLS.length}>Заголовок таблицы</th></tr>}
        onHeadContextMenu={onHeadContextMenu}
      />
    ))
    const rows = host.querySelectorAll('thead tr')
    expect(rows.length).toBe(2)
    expect(rows[0].textContent).toBe('Заголовок таблицы')
    expect(rows[1].querySelectorAll('th').length).toBe(COLS.length)

    rows[0].dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))
    expect(onHeadContextMenu).not.toHaveBeenCalled()
    rows[1].dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))
    expect(onHeadContextMenu).toHaveBeenCalledTimes(1)
  })
})

describe('DumbTable — клиентская сортировка', () => {
  it('текстовая колонка начинает с asc, второй клик разворачивает', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} />)
    const nameTh = host.querySelectorAll('th')[0] as HTMLElement

    nameTh.click()
    expect(bodyTexts(host)).toEqual(['Альфа', 'Бета', 'Гамма'])

    nameTh.click()
    expect(bodyTexts(host)).toEqual(['Гамма', 'Бета', 'Альфа'])
  })

  it('числовая колонка по умолчанию начинает с desc', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} />)
    ;(host.querySelectorAll('th')[1] as HTMLElement).click()
    expect(bodyTexts(host)).toEqual(['Бета', 'Гамма', 'Альфа'])   // 30, 20, 10
  })

  it('sortDescFirst={false} заставляет числовую колонку начинать с asc', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} sortDescFirst={false} />)
    ;(host.querySelectorAll('th')[1] as HTMLElement).click()
    expect(bodyTexts(host)).toEqual(['Альфа', 'Гамма', 'Бета'])   // 10, 20, 30
  })

  it('третий клик сбрасывает сортировку к исходному порядку', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} />)
    const nameTh = host.querySelectorAll('th')[0] as HTMLElement

    nameTh.click()                                                 // asc
    expect(bodyTexts(host)).toEqual(['Альфа', 'Бета', 'Гамма'])
    nameTh.click()                                                 // desc
    expect(bodyTexts(host)).toEqual(['Гамма', 'Бета', 'Альфа'])
    nameTh.click()                                                 // сброс
    expect(bodyTexts(host)).toEqual(['Бета', 'Альфа', 'Гамма'])     // исходный порядок данных
    expect(host.querySelectorAll('th')[0].textContent).toContain('⇅')
  })

  it('noSortRemoval оставляет только asc ⇄ desc', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} noSortRemoval />)
    const nameTh = host.querySelectorAll('th')[0] as HTMLElement
    nameTh.click(); nameTh.click(); nameTh.click()
    expect(bodyTexts(host)).toEqual(['Альфа', 'Бета', 'Гамма'])     // снова asc, а не сброс
  })

  it('несортируемая колонка не реагирует на клик', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} />)
    ;(host.querySelectorAll('th')[2] as HTMLElement).click()
    expect(bodyTexts(host)).toEqual(['Бета', 'Альфа', 'Гамма'])
  })
})

describe('DumbTable — серверная сортировка', () => {
  it('onSort получает ключ и направление, порядок строк не трогается', () => {
    const onSort = vi.fn()
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} sort="name" order="asc" onSort={onSort} />
    ))

    // клик по уже активной колонке разворачивает направление
    ;(host.querySelectorAll('th')[0] as HTMLElement).click()
    expect(onSort).toHaveBeenCalledWith('name', 'desc')
    // сервер сам вернёт данные — таблица оставляет порядок как есть
    expect(bodyTexts(host)).toEqual(['Бета', 'Альфа', 'Гамма'])
  })

  it('третий клик отдаёт (null, null) — сервер возвращает порядок по умолчанию', () => {
    const onSort = vi.fn()
    const [sort, setSort] = createSignal<string | undefined>('name')
    const [order, setOrder] = createSignal<'asc' | 'desc'>('asc')
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id}
                 sort={sort()} order={order()}
                 onSort={(k, o) => { onSort(k, o); setSort(k ?? undefined); if (o) setOrder(o) }} />
    ))
    const nameTh = () => host.querySelectorAll('th')[0] as HTMLElement

    nameTh().click()                       // asc → desc
    expect(onSort).toHaveBeenLastCalledWith('name', 'desc')
    nameTh().click()                       // desc → сброс
    expect(onSort).toHaveBeenLastCalledWith(null, null)
  })

  it('клик по другой колонке переключает сортировку на неё', () => {
    const onSort = vi.fn()
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} sort="name" order="asc"
                 onSort={onSort} sortDescFirst={false} />
    ))
    ;(host.querySelectorAll('th')[1] as HTMLElement).click()
    expect(onSort).toHaveBeenCalledWith('price', 'asc')
  })

  it('внешнее состояние сортировки отражается стрелкой', () => {
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} sort="price" order="desc" onSort={() => {}} />
    ))
    expect(host.querySelectorAll('th')[1].textContent).toContain('▼')
  })
})

describe('DumbTable — перетаскивание строк', () => {
  it('без onReorder ручек нет', () => {
    const host = mount(() => <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} />)
    expect(host.querySelectorAll('[data-drag-handle]').length).toBe(0)
  })

  it('с onReorder ручка есть у каждой строки', () => {
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} onReorder={() => {}} />
    ))
    expect(host.querySelectorAll('[data-drag-handle]').length).toBe(3)
  })

  it('handle={false} — колонки с ручкой нет, тянется вся строка', () => {
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} onReorder={() => {}} handle={false} />
    ))
    expect(host.querySelectorAll('[data-drag-handle]').length).toBe(0)
    // и лишней колонки в шапке тоже нет
    expect(host.querySelectorAll('thead th').length).toBe(COLS.length)
    expect((host.querySelector('tbody tr') as HTMLElement).style.cursor).toBe('grab')
  })

  it('с ручкой в шапке появляется дополнительная колонка', () => {
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} onReorder={() => {}} />
    ))
    expect(host.querySelectorAll('thead th').length).toBe(COLS.length + 1)
  })

  it('пока активна сортировка, ручка выключена', () => {
    const [sort, setSort] = createSignal<string | undefined>(undefined)
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} onReorder={() => {}}
                 sort={sort()} order="asc" onSort={(k) => setSort(k)} />
    ))
    // курсор задаётся классом Tailwind, а не инлайновым стилем: оформление в
    // ките — daisyUI, свои style остались только под геометрию
    const handle = () => host.querySelector('[data-drag-handle]') as HTMLElement
    expect(handle().className).toContain('cursor-grab')

    // th[0] — колонка ручки, заголовки колонок сдвинуты на единицу
    ;(host.querySelectorAll('th')[1] as HTMLElement).click()   // включили сортировку
    expect(handle().className).toContain('cursor-not-allowed')
  })

  // Старт драга приходит из JSX (`onPointerDown`), а его Solid делегирует одним
  // слушателем на документ. Значит на строках не должно висеть ни одного
  // своего `pointerdown` — иначе на тысяче строк их тысяча.
  it('строки не носят своих слушателей', () => {
    const spy = vi.spyOn(HTMLTableRowElement.prototype, 'addEventListener')
    mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} onReorder={() => {}} />
    ))

    const own = spy.mock.calls.filter(([type]) => type === 'pointerdown')
    expect(own).toHaveLength(0)
    spy.mockRestore()
  })

  it('жест при этом начинается: нажатие на ручке поднимает слежение за указателем', () => {
    const host = mount(() => (
      <DumbTable rows={ROWS} columns={COLS} rowId={(r) => r.id} onReorder={() => {}} />
    ))
    const handle = host.querySelector('[data-drag-handle]') as HTMLElement

    // движок на старте вешает pointermove/pointerup на window — по ним и видно,
    // что жест пошёл (сам перенос считает IntersectionObserver, его в happy-dom нет)
    const spy = vi.spyOn(window, 'addEventListener')
    handle.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 31 }))

    expect(spy).toHaveBeenCalledWith('pointermove', expect.any(Function))
    spy.mockRestore()
  })
})

describe('DumbPagination', () => {
  it('схлопывает длинные диапазоны в «…»', () => {
    expect(buildPageNumbers(1, 5)).toEqual([1, 2, 3, 4, 5])
    const long = buildPageNumbers(20, 42)
    expect(long[0]).toBe(1)
    expect(long[long.length - 1]).toBe(42)
    expect(long).toContain('…')
    expect(long).toContain(20)
  })

  it('листает и не уходит за границы', () => {
    const [page, setPage] = createSignal(1)
    const host = mount(() => (
      <DumbPagination page={page()} total={100} pageSize={10} onPageChange={setPage} />
    ))
    const prev = host.querySelector('button') as HTMLButtonElement
    expect(prev.disabled).toBe(true)      // на первой странице «назад» выключен

    const btn3 = Array.from(host.querySelectorAll('button')).find((b) => b.textContent === '3')!
    btn3.click()
    expect(page()).toBe(3)
  })

  it('с href — ссылки: обычный клик идёт в onPageChange, с Ctrl — браузеру', () => {
    const [page, setPage] = createSignal(1)
    const host = mount(() => (
      <DumbPagination page={page()} total={100} pageSize={10} onPageChange={setPage} href={(p) => `/list?page=${p}`} />
    ))
    expect(host.querySelector('button')).toBeNull()
    const links = Array.from(host.querySelectorAll('a'))
    expect(links.find((a) => a.textContent === '3')!.getAttribute('href')).toBe('/list?page=3')
    expect(links.find((a) => a.textContent === '1')!.getAttribute('aria-current')).toBe('page')
    // «назад» на первой странице — не ссылка
    expect(links.some((a) => a.textContent === '«')).toBe(false)

    const plain = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    links.find((a) => a.textContent === '3')!.dispatchEvent(plain)
    expect(plain.defaultPrevented).toBe(true)
    expect(page()).toBe(3)

    const withCtrl = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true })
    Array.from(host.querySelectorAll('a')).find((a) => a.textContent === '5')!.dispatchEvent(withCtrl)
    expect(withCtrl.defaultPrevented).toBe(false)
    expect(page()).toBe(3)
  })
})
