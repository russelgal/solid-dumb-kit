// DumbEdgePanel — панель у края окна, как Dock macOS.
//
// Что видно только вживую: рывок мыши ЗА край окна тоже показывает панель, и
// стоит она, пока мышь не ушла вглубь страницы, — сколько бы мышь ни пробыла
// снаружи. На телефоне её ведёт прокрутка: вниз — уходит, вверх — возвращается. Булавка закрепляет; где это помнить, решает потребитель.
import { createMemo, createSignal, For } from 'solid-js'
import { DumbDock, type DumbDockGroup } from '@solid-dumb-kit/dock'
import { DumbEdgePanel, type EdgeSide } from '@solid-dumb-kit/edge-panel'
import { Code, Props, Seg } from '../_controls'
import { createUrlChoice } from '../_url'
import { EdgeStage, EdgeTiming, type Choice, type View } from './EdgeStage'
import SNIP from './DumbEdgePanel.snippets'

const SIDES: Array<{ value: Choice }> = [{ value: 'bottom' }, { value: 'top' }, { value: 'left' }, { value: 'right' }, { value: 'all' }]
const VIEWS: Array<{ value: View; label: string }> = [
  { value: 'panel', label: 'панель' },
  { value: 'dock', label: 'Dock macOS' },
]
const PROPS = [
  { name: 'side', type: "'top' | 'bottom' | 'left' | 'right'", def: "'bottom'", about: 'У какого края стоит.' },
  { name: 'pinned', type: 'boolean', def: 'false', about: 'Закреплена — видна всегда.' },
  { name: 'onPinnedChange', type: '(pinned: boolean) => void', about: 'Нажали булавку. Не задан — булавки нет.' },
  { name: 'busy', type: '() => boolean', about: 'Не прятать, даже если мышь ушла: открыто меню вне панели, тащат плашку.' },
  { name: 'deep', type: 'number', def: '96', about: 'Дальше скольких px от края мышь считается ушедшей вглубь.' },
  { name: 'showDelay, hideDelay', type: 'number', def: '120, 450', about: 'Сколько ждать до показа и до ухода, мс.' },
  { name: 'showDuration, hideDuration', type: 'number', def: '260, 260', about: 'Скорость: за сколько выезжает и уезжает, мс.' },
  { name: 'icons, labels', type: '{ pin, unpin }', about: 'Классы значков и подписи булавки.' },
]
/** Полоса, в которой док держит мышь: выросший значок с подписью выше обычной панели */
const DOCK_DEEP = 192
const APPS: DumbDockGroup[] = [
  {
    id: 'apps',
    items: [
      { id: 'files', label: 'Файлы', icon: 'icon-[ph--folder-fill]', tone: 'bg-info text-info-content' },
      { id: 'mail', label: 'Почта', icon: 'icon-[ph--envelope-fill]', tone: 'bg-primary text-primary-content' },
      { id: 'days', label: 'Календарь', icon: 'icon-[ph--calendar-dots-fill]', tone: 'bg-error text-error-content' },
      { id: 'cart', label: 'Заказы', icon: 'icon-[ph--shopping-cart-fill]', tone: 'bg-success text-success-content' },
      { id: 'bank', label: 'Банк', icon: 'icon-[ph--bank-fill]', tone: 'bg-secondary text-secondary-content' },
      { id: 'setup', label: 'Настройки', icon: 'icon-[ph--gear-fill]', tone: 'bg-neutral text-neutral-content' },
    ],
  },
]
/** У каждого края своя панель: содержимое, место и булавка — порознь */
const PANELS: Array<{ side: EdgeSide; label: string; items: Array<{ name: string; icon?: string }> }> = [
  { side: 'top', label: 'Разделы', items: [{ name: 'Магазин' }, { name: 'Склад' }, { name: 'Логистика' }, { name: 'Деньги' }] },
  { side: 'bottom', label: 'Открытые окна', items: [{ name: 'Заказы' }, { name: 'Закупки' }, { name: 'Банк' }, { name: 'Рейс 12' }] },
  {
    side: 'left',
    label: 'Инструменты',
    items: [
      { name: 'Выбрать', icon: 'icon-[ph--cursor]' },
      { name: 'Рисовать', icon: 'icon-[ph--pencil-simple]' },
      { name: 'Текст', icon: 'icon-[ph--text-t]' },
      { name: 'Картинка', icon: 'icon-[ph--image]' },
    ],
  },
  { side: 'right', label: 'Свойства', items: [{ name: 'Цвет' }, { name: 'Размер' }, { name: 'Слои' }, { name: 'История' }] },
]

export default function DumbEdgePanelExample() {
  const [side, setSide] = createUrlChoice('side', SIDES)
  const [pins, setPins] = createSignal<Partial<Record<EdgeSide, boolean>>>({})
  const [view, setView] = createUrlChoice('view', VIEWS)
  const [showDuration, setShowDuration] = createSignal(700)
  const [hideDuration, setHideDuration] = createSignal(600)
  const [showDelay, setShowDelay] = createSignal(120)
  const [hideDelay, setHideDelay] = createSignal(450)
  /** какие панели выехали: схема окна ходит вместе с настоящими. Без мыши они начинают видимыми */
  const [out, setOut] = createSignal<Partial<Record<EdgeSide, boolean>>>({})
  const touch = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches
  const shown = (at: EdgeSide) => !!pins()[at] || (out()[at] ?? touch)
  const pick = (next: string) => {
    setOut({})
    setSide(next)
  }
  const scale = createMemo(() => Math.max(1200, showDelay() + showDuration(), hideDelay() + hideDuration()))
  const panels = createMemo(() => PANELS.filter((p) => side() === 'all' || p.side === side()))
  return (
    <div class="mx-auto max-w-7xl px-4 py-6 lg:px-8">
      <h2 class="text-3xl font-semibold tracking-tight text-balance">Панель у края окна</h2>
      <p class="mt-2 max-w-[65ch] text-base text-pretty [@media(hover:none)]:hidden">
        Подведи мышь к краю окна или выйди за него — панель выедет. Уйдёшь вглубь страницы — спрячется. Булавка закрепляет.
      </p>
      <p class="mt-2 hidden max-w-[65ch] text-base text-pretty [@media(hover:none)]:block">
        Листай вниз — панель уйдёт, вверх — вернётся. Булавка закрепляет.
      </p>

      <div class="mt-8 grid items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <EdgeStage side={side()} view={view()} shown={shown} showDuration={showDuration()} hideDuration={hideDuration()} onPick={pick} />
        <div class="flex flex-col gap-8">
          <Seg label={<span class="mr-2 text-base font-semibold">Вид</span>} value={view()} options={VIEWS} onChange={setView} />
          <EdgeTiming
            title="Показ"
            scale={scale()}
            wait={{ label: 'ждёт у края', value: showDelay(), max: 1000, onChange: setShowDelay }}
            move={{ label: 'выезжает', value: showDuration(), max: 1500, onChange: setShowDuration }}
          />
          <EdgeTiming
            title="Скрытие"
            scale={scale()}
            wait={{ label: 'ждёт возврата', value: hideDelay(), max: 2000, onChange: setHideDelay }}
            move={{ label: 'уезжает', value: hideDuration(), max: 1500, onChange: setHideDuration }}
          />
        </div>
      </div>

      <For each={panels()}>
        {(panel) => {
          const upright = panel.side === 'left' || panel.side === 'right'
          return (
            <DumbEdgePanel
              side={panel.side}
              pinned={!!pins()[panel.side]}
              onPinnedChange={(on) => setPins((was) => ({ ...was, [panel.side]: on }))}
              onToggle={(on) => setOut((was) => ({ ...was, [panel.side]: on }))}
              showDuration={showDuration()}
              hideDuration={hideDuration()}
              showDelay={showDelay()}
              hideDelay={hideDelay()}
              role="navigation"
              aria-label={panel.label}
              icons={{ pin: 'icon-[ph--push-pin]', unpin: 'icon-[ph--push-pin-slash]' }}
              // выросший значок с подписью выше обычной панели
              deep={view() === 'dock' ? DOCK_DEEP : undefined}
              // по содержимому и посередине края: у четырёх панелей разом углы остаются свободны
              class={[
                upright ? 'mx-2 my-auto h-fit' : 'mx-auto my-2 w-fit',
                view() === 'dock'
                  ? // булавка у дока своя — последним значком
                    '[&>.dumb-edge-pin]:hidden'
                  : ['flex items-center justify-center gap-1 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg', { 'flex-col': upright }],
              ]}
            >
              {(api) =>
                view() === 'dock' ? (
                  <DumbDock
                    side={panel.side}
                    groups={APPS}
                    aria-label={panel.label}
                    tools={[
                      {
                        id: 'pin',
                        label: api.pinned() ? 'Открепить' : 'Закрепить',
                        icon: api.pinned() ? 'icon-[ph--push-pin-slash]' : 'icon-[ph--push-pin]',
                        pressed: api.pinned(),
                        onClick: api.toggle,
                      },
                    ]}
                  />
                ) : (
                  <For each={panel.items}>
                    {(item) => (
                      <button type="button" class={['btn btn-ghost btn-sm', { 'btn-square': !!item.icon }]} title={item.name} aria-label={item.name}>
                        {item.icon ? <span class={['size-5', item.icon]} aria-hidden="true" /> : item.name}
                      </button>
                    )}
                  </For>
                )
              }
            </DumbEdgePanel>
          )
        }}
      </For>

      <section class="mt-16">
        <h3 class="text-xl font-semibold">Как подключить</h3>
        <p class="mt-1 max-w-[70ch] text-pretty">
          Где помнить закрепление, решаешь ты: <code>pinned</code> приходит снаружи. Закреплённая панель стоит поверх страницы, место под
          неё отведи отступом.
        </p>
        <div class="mt-4 grid items-start gap-x-6 lg:grid-cols-2">
          <div>
            <Code title="Установка" code={SNIP.install} />
            <Code title="Панель снизу" code={SNIP.basic} />
          </div>
          <Code title="Со всех сторон" code={SNIP.all} />
        </div>
      </section>
      <section class="mt-12 pb-24">
        <h3 class="text-xl font-semibold">Свойства</h3>
        <div class="[&>div]:max-w-none">
          <Props rows={PROPS} />
        </div>
      </section>
    </div>
  )
}
