// DumbEdgePanel — панель у края окна, как Dock macOS.
//
// Что видно только вживую: рывок мыши ЗА край окна тоже показывает панель, и
// стоит она, пока мышь не ушла вглубь страницы, — сколько бы мышь ни пробыла
// снаружи. На телефоне её ведёт прокрутка: вниз — уходит, вверх — возвращается. Булавка закрепляет; где это помнить, решает потребитель.
import { createMemo, createSignal, For } from 'solid-js'
import { DumbEdgePanel, type EdgeSide } from '@solid-dumb-kit/edge-panel'
import { Bar, Code, Doc, Note, Props, Seg } from '../_controls'
import { createUrlChoice } from '../_url'
import { DOCK_DEEP, MacDock } from './MacDock'
import SNIP from './DumbEdgePanel.snippets'

type Choice = EdgeSide | 'all'
const SIDES: Array<{ value: Choice; label: string }> = [
  { value: 'bottom', label: 'снизу' },
  { value: 'top', label: 'сверху' },
  { value: 'left', label: 'слева' },
  { value: 'right', label: 'справа' },
  { value: 'all', label: 'со всех сторон' },
]
type View = 'panel' | 'dock'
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

/** Ползунок в миллисекундах */
function Ms(props: { label: string; max: number; value: number; onChange: (v: number) => void }) {
  return (
    <label class="inline-flex items-center gap-2">
      {props.label}
      <input
        class="range range-xs range-primary w-32"
        type="range"
        min={0}
        max={props.max}
        step={10}
        value={props.value}
        onInput={(e) => props.onChange(Number(e.currentTarget.value))}
      />
      <span class="w-16 whitespace-nowrap tabular-nums">{props.value} мс</span>
    </label>
  )
}

export default function DumbEdgePanelExample() {
  const [side, setSide] = createUrlChoice('side', SIDES)
  const [pins, setPins] = createSignal<Partial<Record<EdgeSide, boolean>>>({})
  const [view, setView] = createUrlChoice('view', VIEWS)
  const [showDuration, setShowDuration] = createSignal(700)
  const [hideDuration, setHideDuration] = createSignal(600)
  const [showDelay, setShowDelay] = createSignal(120)
  const [hideDelay, setHideDelay] = createSignal(450)
  const panels = createMemo(() => PANELS.filter((p) => side() === 'all' || p.side === side()))
  return (
    <div>
      <Bar>
        <Seg label="Край" value={side()} options={SIDES} onChange={setSide} />
        <Seg label="Вид" value={view()} options={VIEWS} onChange={setView} />
      </Bar>
      <Bar>
        <b>Скорость</b>
        <Ms label="показа" max={1500} value={showDuration()} onChange={setShowDuration} />
        <Ms label="скрытия" max={1500} value={hideDuration()} onChange={setHideDuration} />
      </Bar>
      <Bar>
        <b>Задержка</b>
        <Ms label="до показа" max={1000} value={showDelay()} onChange={setShowDelay} />
        <Ms label="до скрытия" max={2000} value={hideDelay()} onChange={setHideDelay} />
      </Bar>
      <Bar>
        <Note>Подведи мышь к краю окна или выйди за него. Уйдёшь вглубь страницы — панель спрячется. На телефоне листай: вниз — уходит, вверх — возвращается.</Note>
      </Bar>
      <For each={panels()}>
        {(panel) => {
          const upright = panel.side === 'left' || panel.side === 'right'
          return (
            <DumbEdgePanel
              side={panel.side}
              pinned={!!pins()[panel.side]}
              onPinnedChange={(on) => setPins((was) => ({ ...was, [panel.side]: on }))}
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
                  <MacDock side={panel.side} api={api} />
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

      <Doc title="Как подключить">
        <p>
          Где помнить закрепление, решает потребитель: <code>pinned</code> приходит снаружи. Закреплённая панель стоит поверх страницы —
          место под неё отводят отступом.
        </p>
      </Doc>
      <Code title="Установка" code={SNIP.install} />
      <Code title="Панель снизу" code={SNIP.basic} />
      <Code title="Со всех сторон" code={SNIP.all} />
      <Props rows={PROPS} />
    </div>
  )
}
