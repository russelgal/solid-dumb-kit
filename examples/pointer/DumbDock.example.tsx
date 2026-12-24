// DumbDock — открытые окна, как Dock macOS.
//
// Что видно только вживую: взятый значок едет ровно под мышью, а соседи расступаются
// под него на ходу; вытащил вверх — док заранее смыкается, отпустил — окно закрылось.
// Перетащил в начало, за черту, — закрепил: значок останется и после закрытия.
import { createMemo, createSignal } from 'solid-js'
import { DumbContextMenu, type ContextMenuApi, type MenuItem } from '@solid-dumb-kit/context-menu'
import { DumbDock, type DumbDockGroup, type DumbDockItem, type DumbDockMove, type DumbDockView } from '@solid-dumb-kit/dock'
import { DumbEdgePanel, type EdgeSide } from '@solid-dumb-kit/edge-panel'
import { Code, Props, Seg, Switch } from '../_controls'
import { createUrlChoice } from '../_url'
import SNIP from './DumbDock.snippets'

type App = Pick<DumbDockItem, 'label' | 'icon' | 'tone' | 'caption' | 'hint' | 'badge' | 'fixed' | 'attention'>
const doc = (label: string, hint: string): App => ({
  label,
  hint,
  caption: label.slice(-4),
  icon: 'icon-[ph--file-text-fill]',
  tone: 'bg-neutral text-neutral-content',
})
const APPS: Record<string, App> = {
  home: { label: 'Дашборд', icon: 'icon-[ph--house-fill]', tone: 'bg-neutral text-neutral-content', fixed: true },
  mail: { label: 'Почта', icon: 'icon-[ph--envelope-fill]', tone: 'bg-primary text-primary-content', badge: 3 },
  days: { label: 'Календарь', icon: 'icon-[ph--calendar-dots-fill]', tone: 'bg-error text-error-content' },
  cart: { label: 'Заказы', icon: 'icon-[ph--shopping-cart-fill]', tone: 'bg-success text-success-content' },
  truck: { label: 'Логистика', icon: 'icon-[ph--truck-fill]', tone: 'bg-warning text-warning-content' },
  bank: { label: 'Банк', icon: 'icon-[ph--bank-fill]', tone: 'bg-secondary text-secondary-content' },
  chart: { label: 'Отчёты', icon: 'icon-[ph--chart-bar-fill]', tone: 'bg-accent text-accent-content' },
  d1: doc('Заказ 00-1284', 'Ромашка'),
  d2: doc('Счёт 00-0077', 'Вектор'),
  d3: doc('Рейс 00-0412', '24 декабря'),
}
type GroupId = 'pinned' | 'sections' | 'docs'
type State = { rows: Record<GroupId, string[]>; open: string[] }
const START: State = {
  rows: { pinned: ['home', 'mail'], sections: ['days', 'cart', 'truck', 'bank', 'chart'], docs: ['d1', 'd2', 'd3'] },
  open: ['home', 'days', 'cart', 'truck', 'bank', 'chart', 'd1', 'd2', 'd3'],
}

const SIDES: Array<{ value: EdgeSide; label: string }> = [
  { value: 'bottom', label: 'снизу' },
  { value: 'top', label: 'сверху' },
  { value: 'left', label: 'слева' },
  { value: 'right', label: 'справа' },
]
const VIEWS: Array<{ value: DumbDockView | 'auto'; label: string }> = [
  { value: 'icons', label: 'значки' },
  { value: 'labels', label: 'плашки' },
  { value: 'auto', label: 'что поместится' },
]
const PROPS = [
  { name: 'groups', type: 'DumbDockGroup[]', about: 'Группы через черту: { id, items, sortable, accepts }.' },
  { name: 'view', type: "'icons' | 'labels' | 'auto'", def: "'icons'", about: 'Значки, плашки с названиями или плашки, пока все помещаются.' },
  { name: 'side', type: "'top' | 'bottom' | 'left' | 'right'", def: "'bottom'", about: 'У какого края стоит: куда растёт и куда вытаскивать.' },
  { name: 'active', type: 'string', about: 'Ключ открытого сейчас. Он не прячется, даже когда места мало.' },
  { name: 'onMove', type: '({ id, from, to, order }) => void', about: 'Переставили: новый порядок группы целиком. Не задан — порядок не меняется.' },
  { name: 'onClose, onUnpin', type: '(item) => void', about: 'Закрыли или открепили: крестик, средняя кнопка, Delete, вытащили из дока.' },
  { name: 'onOpen, onContextMenu', type: '(item, event) => void', about: 'Щелчок и правый щелчок.' },
  { name: 'tools, more', type: 'DumbDockTool[], (hidden) => JSX', about: 'Служебное в конце ряда и своя кнопка «ещё».' },
  { name: 'size, gap, zoom', type: 'number', def: '48, 8, 1.85', about: 'Сторона значка, промежуток и рост под мышью; у плашек рост 1.' },
  { name: 'compactPinned', type: 'boolean', def: 'false', about: 'Закреплённая плашка — один значок без названия, как вкладка браузера.' },
  { name: 'face', type: '(props) => JSX', about: 'Своя ссылка: Link роутера.' },
  { name: 'classes', type: '{ plate, body, face, … }', about: 'Свои классы вместо оформления кита, по частям.' },
]

export default function DumbDockExample() {
  const [side, setSide] = createUrlChoice('side', SIDES)
  const [view, setView] = createUrlChoice('view', VIEWS)
  const [state, setState] = createSignal(START)
  const [active, setActive] = createSignal('cart')
  const [held, setHeld] = createSignal<string | null>(null)
  const [pinned, setPinned] = createSignal(true)
  const [compact, setCompact] = createSignal(false)

  const item = (id: string, group: GroupId): DumbDockItem => ({
    id,
    ...APPS[id]!,
    open: state().open.includes(id),
    pinned: group === 'pinned',
  })
  const groups = createMemo((): DumbDockGroup[] => [
    { id: 'pinned', label: 'Закреплённые', accepts: true, items: state().rows.pinned.map((id) => item(id, 'pinned')) },
    { id: 'sections', label: 'Разделы', items: state().rows.sections.map((id) => item(id, 'sections')) },
    { id: 'docs', label: 'Документы', items: state().rows.docs.map((id) => item(id, 'docs')) },
  ])

  const without = (rows: State['rows'], id: string): State['rows'] => ({
    pinned: rows.pinned.filter((x) => x !== id),
    sections: rows.sections.filter((x) => x !== id),
    docs: rows.docs.filter((x) => x !== id),
  })
  const home = (id: string): GroupId => (id.startsWith('d') && id.length === 2 ? 'docs' : 'sections')
  const open = (id: string) => {
    setState((s) => (s.open.includes(id) ? s : { ...s, open: [...s.open, id] }))
    setActive(id)
  }
  const move = (m: DumbDockMove) => { setState((s) => ({ ...s, rows: { ...without(s.rows, m.id), [m.to]: m.order } })) }
  /** Закрыли: закреплённый остаётся на месте без точки */
  const close = (id: string) => {
    setState((s) => ({ rows: s.rows.pinned.includes(id) ? s.rows : without(s.rows, id), open: s.open.filter((x) => x !== id) }))
    if (active() === id) setActive('home')
  }
  const pin = (id: string) => { setState((s) => ({ ...s, rows: { ...without(s.rows, id), pinned: [...s.rows.pinned, id] } })) }
  const unpin = (id: string) => {
    setState((s) => {
      const rows = without(s.rows, id)
      return { ...s, rows: s.open.includes(id) ? { ...rows, [home(id)]: [...rows[home(id)], id] } : rows }
    })
  }

  let menu: ContextMenuApi | undefined
  const [target, setTarget] = createSignal<DumbDockItem | null>(null)
  const actions = (): MenuItem[] => {
    const i = target()
    if (!i) return []
    if (i.fixed) return [{ label: 'Открыть', run: () => open(i.id) }]
    return [
      i.pinned ? { label: 'Открепить', run: () => unpin(i.id) } : { label: 'Закрепить', run: () => pin(i.id) },
      { label: 'Закрыть', disabled: !i.open, run: () => close(i.id) },
    ]
  }

  const upright = () => side() === 'left' || side() === 'right'
  return (
    <div class="mx-auto max-w-7xl px-4 py-6 lg:px-8">
      <h2 class="text-3xl font-semibold tracking-tight text-balance">Док открытых окон</h2>
      <p class="mt-2 max-w-[65ch] text-base text-pretty">
        Таскай значки: соседи расступаются на ходу. Перетащи в начало, за черту, — закрепишь. Вытащи из дока — закроешь.
        «Дашборд» стоит намертво, разделы и документы живут порознь.
      </p>
      <div class="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
        <Seg label={<span class="mr-2 text-base font-semibold">Вид</span>} value={view()} options={VIEWS} onChange={setView} />
        <Seg label={<span class="mr-2 text-base font-semibold">Край</span>} value={side()} options={SIDES} onChange={setSide} />
        <Switch checked={compact()} onChange={(on) => { setCompact(on) }}>закреплённые плашки без названий</Switch>
        <button type="button" class="btn btn-sm" onClick={() => { setState(START) }}>
          Вернуть закрытое
        </button>
      </div>
      <p class="mt-8 text-base">
        Открыто: <b>{APPS[active()]?.label}</b>
      </p>

      <DumbEdgePanel
        side={side()}
        pinned={pinned()}
        busy={() => !!held()}
        deep={192}
        class={upright() ? 'mx-2 my-auto h-fit' : 'mx-auto my-2 w-fit'}
      >
        <DumbDock
          groups={groups()}
          view={view()}
          side={side()}
          size={view() === 'icons' ? 48 : 36}
          gap={view() === 'icons' ? 8 : 6}
          compactPinned={compact()}
          active={active()}
          aria-label="Открытые окна"
          onOpen={(i) => open(i.id)}
          onClose={(i) => close(i.id)}
          onUnpin={(i) => unpin(i.id)}
          onMove={move}
          onDrag={(id) => { setHeld(id) }}
          onContextMenu={(i, e) => {
            setTarget(i)
            menu?.open(e)
          }}
          tools={[
            {
              id: 'pin',
              label: pinned() ? 'Скрывать док' : 'Не скрывать док',
              icon: pinned() ? 'icon-[ph--push-pin-slash]' : 'icon-[ph--push-pin]',
              pressed: pinned(),
              onClick: () => setPinned(!pinned()),
            },
          ]}
        />
      </DumbEdgePanel>
      <DumbContextMenu ref={(api) => (menu = api)} items={actions} />

      <section class="mt-12">
        <h3 class="text-xl font-semibold">Как подключить</h3>
        <p class="mt-1 max-w-[70ch] text-pretty">
          Что открыто и что закреплено, помнит приложение: док сообщает о перестановке и ждёт новые <code>groups</code>.
        </p>
        <div class="mt-4 grid items-start gap-x-6 lg:grid-cols-2">
          <div>
            <Code title="Установка" code={SNIP.install} />
            <Code title="Группы и закрепление" code={SNIP.basic} />
          </div>
          <div>
            <Code title="Прятать у края" code={SNIP.edge} />
            <Code title="Ссылка своего роутера" code={SNIP.link} />
          </div>
        </div>
      </section>
      <section class="mt-12 pb-32">
        <h3 class="text-xl font-semibold">Свойства</h3>
        <div class="[&>div]:max-w-none">
          <Props rows={PROPS} />
        </div>
      </section>
    </div>
  )
}
