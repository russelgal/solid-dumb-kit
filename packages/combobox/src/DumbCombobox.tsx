// Поле с выпадающим списком: подсказки к тексту или строгий выбор.
//
// Зачем, когда есть `datalist`. Его окно рисует браузер: чужой шрифт и тень, вторую
// строку показывает один Chrome, места под полем не спросить, а «ищем» и «ничего
// не нашли» сказать негде. `select` не ищет вовсе.
//
// На чём стоит:
//
// 1. TOP LAYER. Список — `popover="manual"`: не режется `overflow` предков, не
//    спорит за `z-index`, виден поверх модалки. Именно `manual`: `auto` закрыл бы
//    поповер, ВНУТРИ которого стоит поле, а закрываться по клику мимо списку не
//    надо — он живёт, пока фокус в поле.
// 2. ANCHOR POSITIONING. Место, ширину и переворот у края считает браузер. Где
//    его нет (Safari до 26) — `pin.ts`, тоже без forced layout.
// 3. ФОКУС НЕ УХОДИТ ИЗ ПОЛЯ. Стрелки двигают `aria-activedescendant`, мышь
//    фокус не отбирает.
// 4. Закрытый список не стоит ничего: ни узлов, ни поиска по вариантам.

import { createEffect, createMemo, createSignal, createUniqueId, flush, For, Show } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { injectStyle, moveIndex } from '@solid-dumb-kit/shared'
import { fold, highlightParts, matchOptions, prepare } from './match'
import { hasAnchors, pinToField } from './pin'
import { heightOf, LIST_HEIGHT, offsetsOf, toRows, WINDOW_FROM, windowOf, type Row } from './rows'

export type ComboboxOption<T = unknown> = {
  /** ключ варианта, свой у каждого */
  value: string
  /** название: его видят в списке и в поле */
  label: string
  /** вторая строка мельче: пояс, телефон, группа */
  hint?: string
  /** заголовок, под которым стоит вариант; группы идут по первому появлению */
  group?: string
  /** виден, но не выбирается; стрелки его пропускают */
  disabled?: boolean
  /** что за вариантом стоит — приезжает в `onPick` */
  item: T
}

/** Свободный текст: список только подсказывает, набранное остаётся набранным. */
export type ComboboxFreeProps<T> = {
  strict?: false
  text: () => string
  onText: (text: string) => void
  /** выбрали вариант; не задан — в `onText` приходит его название */
  onPick?: (option: ComboboxOption<T>) => void
}

/** Строгий выбор: значение — только вариант, недобранное откатывается. */
export type ComboboxStrictProps<T> = {
  strict: true
  /** `value` выбранного варианта */
  value: () => string | null | undefined
  /** `null` — поле очистили (бывает только при `clearable`) */
  onPick: (option: ComboboxOption<T> | null) => void
  /** набранное — тому, кто ищет варианты сам */
  onText?: (text: string) => void
  /** название значения, которого нет среди вариантов: ищут снаружи, а список ещё пуст */
  valueLabel?: () => string | undefined
  /** пустое поле — тоже ответ */
  clearable?: boolean
}

export type DumbComboboxProps<T = unknown> = (ComboboxFreeProps<T> | ComboboxStrictProps<T>) & {
  options: () => ReadonlyArray<ComboboxOption<T>>
  /**
   * Своё сравнение вместо поиска по словам. `false` — варианты уже подобраны
   * снаружи (их прислал сервер), компонент только показывает.
   */
  filter?: false | ((option: ComboboxOption<T>, query: string) => boolean)
  /** варианты ищутся: внизу «Ищем…», прежние остаются на экране */
  loading?: () => boolean
  loadingText?: string
  /**
   * Что сказать, когда ничего не подошло. Не задано: у свободного текста список
   * просто не показывается, у строгого выбора — «Ничего не нашли».
   */
  empty?: JSX.Element
  /**
   * Пояснение последней строкой списка. Список ложится поверх подписи под полем,
   * и сказанное в ней пропадает ровно тогда, когда нужно, — повторите её здесь.
   */
  note?: JSX.Element
  /**
   * Подпись итога у поиска снаружи; по умолчанию «Показано: 7» — не «найдено»: у
   * выборки обычно есть предел, и сколько строк за ним, компонент не знает.
   */
  found?: (count: number) => string

  id?: string
  name?: string
  type?: 'text' | 'search' | 'tel' | 'email'
  placeholder?: string
  required?: boolean
  disabled?: () => boolean
  /** подпись для диктора, когда рядом нет `<label>` */
  ariaLabel?: string
  /** классы поля; по умолчанию `input` */
  class?: string
  /** наименьшая ширина списка, css; у́же поля он не бывает. По умолчанию 16rem */
  listWidth?: string
  inputRef?: (el: HTMLInputElement) => void
}

/** сколько вариантов перешагивает PageUp / PageDown */
const PAGE = 8

const STYLES = `
  /* Только место и прокрутка — вид даёт daisyUI (menu) в разметке. */
  .dumb-combo { position: fixed; inset: auto; margin: 0; padding: 0; overflow: hidden;
                max-height: ${LIST_HEIGHT}px }
  .dumb-combo:popover-open { display: flex; flex-direction: column }
  /* список короче прокрутки не тянет за собой страницу */
  .dumb-combo-scroll { min-height: 0; overflow-y: auto; overscroll-behavior: contain }

  @supports (position-area: bottom span-right) and (width: anchor-size(width)) {
    /* Ширина от содержимого не зависит: иначе список менял бы её на каждую букву */
    .dumb-combo { position-area: bottom span-right; margin-block: 4px;
                  width: max(anchor-size(width), var(--dumb-combo-w, 16rem));
                  max-width: calc(100vw - 1rem);
                  position-visibility: anchors-visible;
                  position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline,
                                          --dumb-combo-below, --dumb-combo-above }
  }
  /* Целиком не встаёт ни снизу, ни сверху (низкий экран) — ужимаемся по месту */
  @position-try --dumb-combo-below { position-area: bottom span-right;
                                     max-height: calc(100% - 8px); min-height: 120px }
  @position-try --dumb-combo-above { position-area: top span-right;
                                     max-height: calc(100% - 8px); min-height: 120px }
`

const NONE: ReadonlyArray<never> = []

function Highlighted(props: { text: string; query: string }) {
  const parts = createMemo(() => highlightParts(props.text, props.query))
  return (
    <For each={parts()} keyed={false}>
      {(part) => (
        <Show when={part().hit} fallback={part().text}>
          <mark class="bg-primary/25 rounded-xs text-inherit">{part().text}</mark>
        </Show>
      )}
    </For>
  )
}

export function DumbCombobox<T = unknown>(props: DumbComboboxProps<T>) {
  injectStyle('combobox', STYLES)

  const uid = createUniqueId()
  const listId = `dumb-combo-${uid}`
  const optionId = (index: number) => `${listId}-${index}`

  let field!: HTMLInputElement
  let panel: HTMLDivElement | undefined

  /** список просят показать; покажется, если есть что */
  const [wanted, setWanted] = createSignal(false)
  /** в поле печатали после последнего выбора */
  const [edited, setEdited] = createSignal(false)
  /** недобранное в строгом выборе; у свободного текста набранное хранит потребитель */
  const [draft, setDraft] = createSignal('')
  /** на каком варианте стоят стрелки — ключом: свежий ответ сервера его не сбивает */
  const [activeKey, setActiveKey] = createSignal<string | null>(null)
  const [scrollTop, setScrollTop] = createSignal(0)

  /* ── что в поле ─────────────────────────────────────────────────────────── */

  /** выбранное в строгом режиме; название помнится, когда варианты сменились */
  const chosen = createMemo<{ value: string; label: string } | undefined>((prev) => {
    if (!props.strict) return undefined
    const value = props.value()
    if (value === null || value === undefined) return undefined
    const option = props.options().find((o) => o.value === value)
    if (option) return { value, label: option.label }
    const label = props.valueLabel?.()
    if (label !== undefined) return { value, label }
    return prev?.value === value ? prev : undefined
  })

  const text = () =>
    props.strict ? (edited() ? draft() : (chosen()?.label ?? '')) : props.text()

  /**
   * По чему искать. Открыли, не печатая, а в поле уже готовый вариант — показываем
   * всё: искать по нему нечего, нашёлся бы он один.
   */
  const query = createMemo(() => {
    if (!wanted()) return ''
    const typed = text()
    if (edited()) return typed
    return props.strict || props.options().some((o) => o.label === typed) ? '' : typed
  })

  /* ── что в списке ───────────────────────────────────────────────────────── */

  const loading = () => props.loading?.() ?? false

  /** Новый запрос ушёл, ответа нет — на экране остаются прежние варианты. */
  const source = createMemo<ReadonlyArray<ComboboxOption<T>>>((prev) => {
    if (!wanted()) return NONE
    const options = props.options()
    return !options.length && prev?.length && loading() ? prev : options
  })
  const prepared = createMemo(() => (props.filter === undefined ? prepare(source()) : NONE))
  const matched = createMemo(() => {
    const filter = props.filter
    if (filter === false) return source()
    if (filter) return query() ? source().filter((option) => filter(option, query())) : source()
    return matchOptions(source(), query(), prepared())
  })

  const rows = createMemo<ReadonlyArray<Row<T>>>(() => toRows(matched()))
  /** варианты в том порядке, в каком стоят на экране */
  const options = createMemo(() =>
    rows().flatMap((row) => (row.kind === 'option' ? [row.option] : [])),
  )

  /** длинный список рисуется окном; короткий — целиком */
  const offsets = createMemo(() => (rows().length > WINDOW_FROM ? offsetsOf(rows()) : null))
  const view = createMemo(() => {
    const sums = offsets()
    return sums ? windowOf(sums, scrollTop()) : { start: 0, end: rows().length, before: 0, after: 0 }
  })
  const visible = createMemo(() => rows().slice(view().start, view().end))

  const empty = () => props.empty ?? (props.strict ? 'Ничего не нашли' : undefined)
  const status = () => {
    if (loading()) return props.loadingText ?? 'Ищем…'
    const count = options().length
    if (!count) return empty()
    if (props.note !== undefined) return props.note
    // У поиска снаружи строка итога стоит всегда: появлялась бы она только на
    // время запроса — список прыгал бы на её высоту с каждой буквой.
    if (!props.loading) return undefined
    return props.found ? props.found(count) : `Показано: ${count}`
  }
  const open = createMemo(
    () => wanted() && !props.disabled?.() && (options().length > 0 || status() !== undefined),
  )

  const activeIndex = createMemo(() => {
    if (!open()) return -1
    const list = options()
    const key = activeKey()
    const at = key === null ? -1 : list.findIndex((o) => o.value === key)
    if (at >= 0 || !props.strict) return at
    // В строгом выборе Enter обязан что-то выбрать: набрали — первый
    // подходящий, просто открыли — нынешнее значение.
    if (edited() && query().trim()) return list.findIndex((o) => !o.disabled)
    return list.findIndex((o) => o.value === chosen()?.value)
  })

  /* ── показ ──────────────────────────────────────────────────────────────── */

  createEffect(
    () => open(),
    (now) => {
      if (!now || !panel) return
      // Поле в обёртке daisyUI (`label.input` со значком или единицей) —
      // список встаёт под всю обёртку, а не под голый input внутри.
      const box = field.closest<HTMLElement>('.input') ?? field
      const name = `--${listId}`
      box.style.setProperty('anchor-name', name)
      panel.style.setProperty('position-anchor', name)
      panel.showPopover?.()
      if (!hasAnchors()) return pinToField(box, panel)
    },
  )

  /** Подвести вариант под глаза; `flush` — чтобы строка уже стояла в окне. */
  const reveal = (index: number) => {
    if (index < 0) return
    const sums = offsets()
    if (sums) {
      const row = rows().findIndex((r) => r.kind === 'option' && r.index === index)
      if (row < view().start || row >= view().end) {
        setScrollTop(sums[row])
        flush()
      }
    }
    document.getElementById(optionId(index))?.scrollIntoView?.({ block: 'nearest' })
  }

  const show = () => {
    setActiveKey(null)
    setScrollTop(0)
    setWanted(true)
    flush()
    reveal(activeIndex())
  }

  const hide = () => {
    setWanted(false)
    setEdited(false)
    setActiveKey(null)
  }

  /* ── действия ───────────────────────────────────────────────────────────── */

  const pick = (option: ComboboxOption<T>) => {
    if (option.disabled) return
    hide()
    if (props.strict || props.onPick) props.onPick!(option)
    else props.onText(option.label)
  }

  const type = (value: string) => {
    setDraft(value)
    setEdited(true)
    setActiveKey(null)
    setWanted(true)
    // Новый набор читают сверху. Трогаем прокрутку, только если она была: запись
    // в `scrollTop` заставляет браузер пересчитать раскладку.
    if (scrollTop() > 0) {
      setScrollTop(0)
      if (panel) panel.firstElementChild!.scrollTop = 0
    }
    props.onText?.(value)
  }

  /** Ушли из поля: в строгом выборе набранное целиком — это выбор, остальное откатывается. */
  const leave = () => {
    const typed = fold(draft()).trim()
    const settle = props.strict && edited()
    const exact = settle && typed ? props.options().find((o) => !o.disabled && fold(o.label) === typed) : undefined
    hide()
    if (!props.strict || !settle) return
    if (exact) props.onPick(exact)
    else if (!typed && props.clearable) props.onPick(null)
  }

  const walk = (key: string) => {
    const list = options()
    let to = moveIndex(key, { from: activeIndex(), count: list.length, page: PAGE })
    if (to === null) return
    const step = key === 'ArrowUp' || key === 'PageUp' || key === 'End' ? -1 : 1
    while (list[to]?.disabled) to += step
    if (!list[to]) return
    setActiveKey(list[to].value)
    flush()
    reveal(to)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter и стрелки посреди иероглифа принадлежат раскладке, а не списку
    if (event.isComposing) return
    const active = activeIndex()

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault()
        if (open()) walk(event.key)
        else show()
        return
      case 'PageDown':
      case 'PageUp':
        if (!open()) return
        event.preventDefault()
        walk(event.key)
        return
      case 'Home':
      case 'End':
        // пока по списку не ходят, это клавиши каретки в тексте
        if (!open() || active < 0 || event.shiftKey) return
        event.preventDefault()
        walk(event.key)
        return
      case 'Enter': {
        if (!open()) return
        const option = options()[active]
        // свободный текст без выбранного варианта — Enter отправляет форму
        if (option || props.strict) event.preventDefault()
        if (option) pick(option)
        else hide()
        return
      }
      case 'Escape':
        if (!open()) return
        // только список: модалка вокруг поля остаётся, `type=search` не стирается
        event.preventDefault()
        event.stopPropagation()
        hide()
        return
    }
  }

  return (
    <>
      <input
        ref={(el) => {
          field = el
          props.inputRef?.(el)
        }}
        id={props.id}
        name={props.name}
        type={props.type ?? 'text'}
        class={props.class ?? 'input'}
        placeholder={props.placeholder}
        required={props.required}
        disabled={props.disabled?.() ?? false}
        autocomplete="off"
        role="combobox"
        aria-label={props.ariaLabel}
        aria-autocomplete="list"
        aria-expanded={open() ? 'true' : 'false'}
        aria-controls={open() ? listId : undefined}
        aria-activedescendant={activeIndex() >= 0 ? optionId(activeIndex()) : undefined}
        value={text()}
        onInput={(event) => type(event.currentTarget.value)}
        onKeyDown={onKeyDown}
        // нажатие, а не клик: щелчок по подписи `<label>` шлёт полю свой клик, и
        // список открывался бы от чтения подписи
        onMouseDown={() => {
          if (!open()) show()
        }}
        onBlur={leave}
      />
      <Show when={open()}>
        <div
          ref={(el) => {
            panel = el
          }}
          popover="manual"
          // Второй ряд классов гасит чужое наследство: обёртка `input` не
          // переносит строк, ячейка таблицы жмёт вправо, `fieldset` мельчит.
          class="dumb-combo rounded-box bg-base-100 text-base-content border-base-300 border shadow-lg cursor-default text-left text-sm font-normal whitespace-normal"
          style={props.listWidth ? { '--dumb-combo-w': props.listWidth } : undefined}
          // фокус остаётся в поле — и от варианта, и от полосы прокрутки
          onMouseDown={(event) => event.preventDefault()}
          // Список стоит внутри чужой разметки: `<label>` вернул бы клик полю, а
          // строка таблицы приняла бы его за свой.
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
        >
          <div
            class={['dumb-combo-scroll', !options().length && 'hidden']}
            onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
          >
            <ul id={listId} role="listbox" class="menu w-full flex-nowrap p-1">
              <Show when={view().before > 0}>
                <li role="presentation" aria-hidden="true" style={{ height: `${view().before}px` }} />
              </Show>
              <For each={visible()} keyed={(row) => row.key}>
                {(row) => <ListRow row={row()} />}
              </For>
              <Show when={view().after > 0}>
                <li role="presentation" aria-hidden="true" style={{ height: `${view().after}px` }} />
              </Show>
            </ul>
          </div>
          <div
            role="status"
            class={[
              'shrink-0 px-4 py-2 text-xs',
              status() === undefined && 'hidden',
              options().length > 0 && 'border-base-300 border-t',
            ]}
          >
            {status()}
          </div>
        </div>
      </Show>
    </>
  )

  function ListRow(own: { row: Row<T> }) {
    /** заявленная высота — только в окне: короткий список растёт по содержимому */
    const fixed = () => (offsets() ? { height: `${heightOf(own.row)}px` } : undefined)
    return (
      <Show
        when={own.row.kind === 'option' ? own.row : undefined}
        fallback={
          <li role="presentation" class="menu-title text-base-content min-h-8 justify-center px-3 py-1 text-xs" style={fixed()}>
            {own.row.kind === 'group' ? own.row.title : undefined}
          </li>
        }
      >
        {(row) => {
          const option = () => row().option
          const active = () => activeIndex() === row().index
          return (
            <li
              id={optionId(row().index)}
              role="option"
              aria-selected={(props.strict ? option().value === chosen()?.value : active()) ? 'true' : 'false'}
              aria-disabled={option().disabled ? 'true' : undefined}
              aria-setsize={options().length}
              aria-posinset={row().index + 1}
              // заголовок группы подъезжает вместе с первым её вариантом
              class={row().first ? 'scroll-mt-8' : undefined}
              style={fixed()}
              onClick={() => pick(option())}
            >
              <span
                class={[
                  'flex grow items-center gap-2 py-1.5',
                  option().hint ? 'min-h-12' : 'min-h-10',
                  // не menu-active: он красит в neutral, а у тёмных тем это почти цвет
                  // самого списка — строка под стрелками терялась
                  active() && 'bg-base-content/20',
                  option().disabled && 'opacity-50',
                ]}
              >
                <span class="flex min-w-0 grow flex-col">
                  <span class={offsets() ? 'truncate' : 'break-words'}>
                    <Highlighted text={option().label} query={query()} />
                  </span>
                  <Show when={option().hint}>
                    <span class={['text-xs opacity-85', offsets() && 'truncate']}>
                      <Highlighted text={option().hint!} query={query()} />
                    </span>
                  </Show>
                </span>
                <Show when={props.strict && option().value === chosen()?.value}>
                  <svg class="size-[1em] shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M3.5 8.5l3 3 6-7" />
                  </svg>
                </Show>
              </span>
            </li>
          )
        }}
      </Show>
    )
  }
}
