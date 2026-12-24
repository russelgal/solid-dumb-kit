// DumbEdgePanel — панель у края окна, как Dock macOS.
//
// Что видно только вживую: рывок мыши ЗА край окна тоже показывает панель, и
// стоит она, пока мышь не ушла вглубь страницы, — сколько бы мышь ни пробыла
// снаружи. На телефоне её ведёт прокрутка: вниз — уходит, вверх — возвращается. Булавка закрепляет; где это помнить, решает потребитель.
import { createSignal, For } from 'solid-js'
import { DumbEdgePanel, type EdgeSide } from '@solid-dumb-kit/edge-panel'
import { Bar, Code, Doc, Note, Props, Seg } from '../_controls'
import SNIP from './DumbEdgePanel.snippets'

const SIDES: Array<{ value: EdgeSide; label: string }> = [
  { value: 'bottom', label: 'снизу' },
  { value: 'top', label: 'сверху' },
  { value: 'left', label: 'слева' },
  { value: 'right', label: 'справа' },
]
const PROPS = [
  { name: 'side', type: "'top' | 'bottom' | 'left' | 'right'", def: "'bottom'", about: 'У какого края стоит.' },
  { name: 'pinned', type: 'boolean', def: 'false', about: 'Закреплена — видна всегда.' },
  { name: 'onPinnedChange', type: '(pinned: boolean) => void', about: 'Нажали булавку. Не задан — булавки нет.' },
  { name: 'busy', type: '() => boolean', about: 'Не прятать, даже если мышь ушла: открыто меню вне панели, тащат плашку.' },
  { name: 'deep', type: 'number', def: '96', about: 'Дальше скольких px от края мышь считается ушедшей вглубь.' },
  { name: 'showDelay, hideDelay', type: 'number', def: '120, 450', about: 'Задержки показа и ухода, мс.' },
  { name: 'icons, labels', type: '{ pin, unpin }', about: 'Классы значков и подписи булавки.' },
]
const WINDOWS = ['Заказы', 'Закупки', 'Банк', 'Рейс 12']

export default function DumbEdgePanelExample() {
  const [side, setSide] = createSignal<EdgeSide>('bottom')
  const [pinned, setPinned] = createSignal(false)
  const upright = () => side() === 'left' || side() === 'right'
  return (
    <div>
      <Bar>
        <Seg label="Край" value={side()} options={SIDES} onChange={(v) => setSide(v as EdgeSide)} />
        <Note>Подведи мышь к краю окна или выйди за него. Уйдёшь вглубь страницы — панель спрячется. На телефоне листай: вниз — уходит, вверх — возвращается.</Note>
      </Bar>
      <DumbEdgePanel
        side={side()}
        pinned={pinned()}
        onPinnedChange={setPinned}
        role="navigation"
        aria-label="Открытые окна"
        icons={{ pin: 'icon-[ph--push-pin]', unpin: 'icon-[ph--push-pin-slash]' }}
        class={['m-2 flex items-center justify-center gap-1 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg', { 'flex-col': upright() }]}
      >
        <For each={WINDOWS}>{(name) => <button type="button" class="btn btn-ghost btn-sm">{name}</button>}</For>
      </DumbEdgePanel>

      <Doc title="Как подключить">
        <p>
          Где помнить закрепление, решает потребитель: <code>pinned</code> приходит снаружи. Закреплённая панель стоит поверх страницы —
          место под неё отводят отступом.
        </p>
      </Doc>
      <Code title="Установка" code={SNIP.install} />
      <Code title="Панель снизу" code={SNIP.basic} />
      <Props rows={PROPS} />
    </div>
  )
}
