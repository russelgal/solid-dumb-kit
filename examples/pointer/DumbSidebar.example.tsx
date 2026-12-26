// DumbSidebar — боковое меню «парящая пластина».
//
// Что видно только вживую: свёрнутое меню раскрывается поверх страницы и не сдвигает её,
// значки при этом стоят на месте. Пункт, взятый долгим нажатием, едет под мышью, а
// отпущенный раздел не открывает.
//
// На сцене меню стоит внутри рамки, а не у края окна: `contain-layout` делает рамку опорой
// для position: fixed. В приложении ничего такого не нужно.
import { For, createSignal } from 'solid-js'
import { DUMB_SIDE_FADE, DUMB_SIDE_ROW, DumbSidebar, DumbSidebarFace, DumbSidebarGroup, DumbSidebarItems } from '@solid-dumb-kit/sidebar'
import { Code, Props, Switch } from '../_controls'
import SNIP from './DumbSidebar.snippets'

type Leaf = { id: string; label: string; icon: string; badge?: number }
type Entry = Leaf & { children?: Leaf[] }

const MENU: Entry[] = [
  { id: 'home', label: 'Сегодня', icon: 'icon-[solar--home-2-bold]' },
  { id: 'orders', label: 'Заказы', icon: 'icon-[solar--cart-large-2-bold]', badge: 128 },
  {
    id: 'goods',
    label: 'Товары',
    icon: 'icon-[solar--box-bold]',
    children: [
      { id: 'catalog', label: 'Каталог', icon: 'icon-[solar--widget-5-bold]' },
      { id: 'prices', label: 'Цены и скидки', icon: 'icon-[solar--tag-price-bold]' },
      { id: 'stock', label: 'Остатки на складах', icon: 'icon-[solar--garage-bold]', badge: 4 },
    ],
  },
  {
    id: 'people',
    label: 'Люди',
    icon: 'icon-[solar--users-group-rounded-bold]',
    children: [
      { id: 'clients', label: 'Покупатели', icon: 'icon-[solar--user-heart-bold]' },
      { id: 'staff', label: 'Сотрудники', icon: 'icon-[solar--user-id-bold]' },
    ],
  },
  { id: 'chat', label: 'Переписка', icon: 'icon-[solar--chat-round-dots-bold]', badge: 3 },
  { id: 'reports', label: 'Отчёты', icon: 'icon-[solar--chart-2-bold]' },
]
const SETTINGS: Leaf = { id: 'settings', label: 'Настройки', icon: 'icon-[solar--settings-bold]' }
const TITLES = new Map([...MENU, ...MENU.flatMap((i) => i.children ?? []), SETTINGS].map((i) => [i.id, i.label]))
const DAYS = [
  { day: 'Понедельник', done: 34, tone: 'progress-primary' },
  { day: 'Вторник', done: 58, tone: 'progress-secondary' },
  { day: 'Среда', done: 91, tone: 'progress-success' },
  { day: 'Четверг', done: 72, tone: 'progress-warning' },
  { day: 'Пятница', done: 46, tone: 'progress-error' },
]

const moved = <T,>(list: readonly T[], from: number, to: number) => {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

const PROPS = [
  { name: 'rail', type: 'boolean', def: 'false', about: 'Меню свёрнуто до значков. Помнит его приложение.' },
  { name: 'onRail', type: '(rail) => void', about: 'Нажали «Свернуть» или «Закрепить». Не задан — кнопки нет.' },
  { name: 'glass', type: 'boolean', def: 'false', about: 'Стекло вместо плотной пластины; светлое или тёмное — по color-scheme темы.' },
  { name: 'top, bottom', type: 'JSX.Element', about: 'Своё справа от кнопки и блок, прижатый к низу.' },
  { name: 'label', type: 'string', def: "'Разделы'", about: 'Название навигации для программ чтения с экрана.' },
  { name: 'labels, toggleIcon', type: '{ collapse, pin, collapseTitle, pinTitle }, string', about: 'Тексты и класс значка кнопки.' },
  { name: 'DumbSidebarFace', type: '{ icon, label, badge }', about: 'Лицо строки. icon — класс или узел; ноль в badge не виден, больше 99 — «99+».' },
  { name: 'DumbSidebarGroup', type: '{ icon, label, badge, open, active, onToggle, onPress }', about: 'Группа: раскрытость и отметку держит приложение.' },
  { name: 'DumbSidebarItems', type: '{ items, onMove, children: (item, { press }) => JSX }', about: 'Список с перестановкой долгим нажатием. Без onMove — просто список.' },
]

export default function DumbSidebarExample() {
  const [rail, setRail] = createSignal(false)
  const [glass, setGlass] = createSignal(true)
  const [menu, setMenu] = createSignal(MENU)
  const [current, setCurrent] = createSignal('stock')
  const [open, setOpen] = createSignal<Record<string, boolean>>({ goods: true })

  const moveInside = (group: string) => (from: number, to: number) => {
    setMenu((was) => was.map((i) => (i.id === group ? { ...i, children: moved(i.children ?? [], from, to) } : i)))
  }
  /** В приложении здесь ссылка роутера: aria-current="page" он ставит сам */
  const Row = (p: { leaf: Leaf; onPress?: (e: PointerEvent) => void }) => (
    <button
      type="button"
      class={DUMB_SIDE_ROW}
      title={p.leaf.label}
      draggable="false"
      aria-current={current() === p.leaf.id ? 'page' : undefined}
      onClick={() => setCurrent(p.leaf.id)}
      onPointerDown={(e) => p.onPress?.(e)}
    >
      <DumbSidebarFace icon={p.leaf.icon} label={p.leaf.label} badge={p.leaf.badge} />
    </button>
  )

  return (
    <div class="mx-auto max-w-7xl px-4 py-6 lg:px-8">
      <h2 class="text-3xl font-semibold tracking-tight text-balance">Боковое меню</h2>
      <p class="mt-2 max-w-[65ch] text-base text-pretty">
        Сверни меню и наведи на значки: оно раскроется поверх страницы. Подержи пункт — и тащи на новое место, группу — за
        заголовок. То же раскрытие работает по Tab.
      </p>
      <div class="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
        <Switch checked={rail()} onChange={(on) => { setRail(on) }}>свёрнуто</Switch>
        <Switch checked={glass()} onChange={(on) => { setGlass(on) }}>стекло</Switch>
        <button type="button" class="btn btn-sm" onClick={() => { setMenu(MENU) }}>
          Вернуть порядок
        </button>
      </div>

      <div class="mt-6 flex h-[38rem] overflow-hidden rounded-box border border-base-300 bg-base-200 contain-layout">
        <DumbSidebar
          rail={rail()}
          onRail={setRail}
          glass={glass()}
          label="Разделы примера"
          bottom={
            <>
              <Row leaf={SETTINGS} />
              <p class="px-2.5 pt-1 font-mono text-xs whitespace-nowrap">
                v1.4<span class={DUMB_SIDE_FADE}> · 27 декабря</span>
              </p>
            </>
          }
        >
          <DumbSidebarItems items={menu()} onMove={(from, to) => { setMenu((was) => moved(was, from, to)) }}>
            {(item, { press }) =>
              item().children ? (
                <DumbSidebarGroup
                  icon={item().icon}
                  label={item().label}
                  open={!!open()[item().id]}
                  active={item().children!.some((c) => c.id === current())}
                  onToggle={(next) => { setOpen((was) => ({ ...was, [item().id]: next })) }}
                  onPress={press}
                >
                  <DumbSidebarItems items={item().children!} onMove={(from, to) => moveInside(item().id)(from, to)}>
                    {(child, row) => <Row leaf={child()} onPress={row.press} />}
                  </DumbSidebarItems>
                </DumbSidebarGroup>
              ) : (
                <Row leaf={item()} onPress={press} />
              )
            }
          </DumbSidebarItems>
        </DumbSidebar>

        <div class="min-w-0 flex-1 p-6 pl-4">
          <h3 class="text-2xl font-semibold">{TITLES.get(current())}</h3>
          <div class="card mt-4 bg-base-100">
            <div class="card-body">
              <h4 class="card-title">Собрано за неделю</h4>
              <table class="table">
                <tbody>
                  <For each={DAYS}>
                    {(row) => (
                      <tr>
                        <td class="w-36">{row.day}</td>
                        <td>
                          <progress class={['progress', row.tone]} value={row.done} max="100" />
                        </td>
                        <td class="w-16 text-right tabular-nums">{row.done}%</td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <section class="mt-12">
        <h3 class="text-xl font-semibold">Как подключить</h3>
        <p class="mt-1 max-w-[70ch] text-pretty">
          Ссылку рисует приложение своим роутером, меню даёт ей класс строки и лицо. Порядок, раскрытые группы и то, свёрнуто
          ли меню, помнит приложение.
        </p>
        <div class="mt-4 grid items-start gap-x-6 lg:grid-cols-2">
          <div>
            <Code title="Установка" code={SNIP.install} />
            <Code title="Меню и группа" code={SNIP.basic} />
          </div>
          <div>
            <Code title="Перестановка" code={SNIP.move} />
            <Code title="Своё содержимое в рейке" code={SNIP.rail} />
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
