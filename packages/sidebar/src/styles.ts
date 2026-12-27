// Вид бокового меню. Лежит в слое components: любой класс Tailwind у потребителя
// (`bg-base-100` на корне, `h-8` на строке) его перебивает. Порядок слоёв объявлен
// первой строкой — иначе, приехав раньше таблицы Tailwind, слой оказался бы ниже base,
// и сброс стилей победил бы меню.
//
// Состояние — атрибутами на корне (.dumb-side): data-rail — узкая рейка, data-peek —
// свёрнутое меню раскрыто на время, data-glass — стекло. Развёрнуто — ни одного из первых двух.

const tone = (name: string, percent: number) => `color-mix(in oklab, var(--color-${name}) ${percent}%, transparent)`
const white = (alpha: number) => `rgb(255 255 255 / ${alpha})`
const black = (alpha: number) => `rgb(0 0 0 / ${alpha})`
const navy = (alpha: number) => `rgb(15 40 90 / ${alpha})`
/** Светлый и тёмный вариант: решает `color-scheme` темы, который daisyUI ставит вместе с data-theme */
const duo = (light: string, dark: string) => `light-dark(${light}, ${dark})`
/** Тёмное стекло: цвет темы поверх затемнения подложки, сложенные в одну заливку */
const smoked = (share: number, alpha: number) =>
  `color-mix(in srgb, color-mix(in srgb, var(--color-base-100) ${share}%, black) ${alpha}%, transparent)`

/** Плотная пластина цветом темы: обычный вид и замена стеклу, когда его не просят или не умеют */
const DENSE = `
    --dumb-side-bg: var(--color-base-100);
    --dumb-side-peek-bg: var(--color-base-100);
    --dumb-side-line: var(--color-base-300);
    --dumb-side-filter: none;
    --dumb-side-edge: 0 0 0 1px var(--color-base-300);
    --dumb-side-shadow: 0 8px 24px -12px ${black(0.25)};
    --dumb-side-peek-shadow: 0 18px 40px -12px ${black(0.35)};
    --dumb-side-wall: none;
    --dumb-side-tint: none;
    --dumb-side-group-bg: var(--color-base-200);
    --dumb-side-layer-edge: 0 0 #0000;
    --dumb-side-active-bg: color-mix(in oklab, var(--color-primary) 14%, var(--color-base-100));
    --dumb-side-active-edge: 0 0 #0000;
    --dumb-side-text: ${tone('base-content', 92)};
    --dumb-side-text-dim: ${tone('base-content', 86)};
    --dumb-side-icon: ${tone('base-content', 72)};
`

/*
  Стекло собрано не из одной прозрачности: кромка с бликом сверху и слева и тёмной
  линией снизу и справа. Размытие — одно, на пластине: слои внутри получают только
  полупрозрачную заливку. Читаемость над пёстрым держит фильтр: contrast меньше 1
  сжимает подложку к среднему тону.
  Цветных пятен пакет не рисует: отсвет внутри пластины (--dumb-side-tint) и фон под
  ней (--dumb-side-wall) — дело темы, по умолчанию их нет.
*/
const GLASS = `
    --dumb-side-bg: ${duo(tone('base-100', 30), smoked(55, 62))};
    --dumb-side-peek-bg: ${duo(tone('base-100', 34), smoked(61, 66))};
    --dumb-side-line: ${tone('base-content', 12)};
    --dumb-side-filter: blur(5px) saturate(1.9) contrast(0.7) brightness(1.08);
    --dumb-side-edge:
      inset 1px 1px 0 ${duo(white(0.95), white(0.22))}, inset -1px -1px 0 ${duo(black(0.1), black(0.35))},
      inset 0 0 0 1px ${duo(white(0.35), white(0.05))}, 0 0 0 1px ${duo(black(0.07), black(0.4))};
    --dumb-side-shadow: 0 14px 36px -13px ${duo(navy(0.35), black(0.7))}, 0 2px 6px ${duo(navy(0.1), black(0.35))};
    --dumb-side-peek-shadow: 0 24px 56px -13px ${duo(navy(0.45), black(0.8))}, 0 4px 10px ${duo(navy(0.14), black(0.4))};
    --dumb-side-group-bg: ${duo(tone('base-100', 26), tone('base-content', 8))};
    --dumb-side-layer-edge:
      inset 0 1px 0 ${duo(white(0.9), white(0.12))}, inset 0 -1px 0 ${duo(black(0.04), black(0.2))},
      0 0 0 1px ${duo(tone('base-content', 6), white(0.04))};
    --dumb-side-active-bg: ${duo(
      `color-mix(in oklab, var(--color-primary) 22%, ${tone('base-100', 78)})`,
      `color-mix(in oklab, var(--color-primary) 38%, ${tone('base-100', 46)})`,
    )};
    --dumb-side-active-edge: inset 0 1px 0 ${duo(white(0.9), white(0.2))}, 0 1px 3px ${duo(navy(0.16), black(0.4))};
    --dumb-side-text: ${tone('base-content', 94)};
`

export const STYLES = `
@layer theme, base, components, utilities;
@layer components {
  /* Распорка: держит ширину в потоке, пластина лежит поверх неё. Размеры приходят снаружи,
     внутри живут под именами с подчёркиванием — задать их можно на любом предке */
  .dumb-side {
    --_wide: var(--dumb-side-wide, 16rem);
    --_rail: var(--dumb-side-rail, 4rem);
    --_gap: var(--dumb-side-gap, 0.5rem);
    /* Скругления — дело темы: по умолчанию берутся её токены daisyUI, без темы — запасные значения */
    --_radius: var(--dumb-side-radius, var(--radius-box, 1.25rem));
    --_row-radius: var(--dumb-side-row-radius, var(--radius-field, 0.625rem));
    --_group-radius: var(--dumb-side-group-radius, var(--radius-box, 0.75rem));
    /* Поле колонки: строка рейки — квадрат 2.5rem по её оси, поэтому значок стоит на одной
       вертикали и в рейке, и в развёрнутом меню при любой ширине рейки */
    --_pad: calc((var(--_rail) - 2.5rem) / 2);
    --_dur: 260ms;
    --_ease: cubic-bezier(0.16, 1, 0.3, 1);
    --_spring: linear(0, 0.35 12%, 0.78 26%, 1.02 40%, 1.06 52%, 1.02 70%, 1);
    ${DENSE}
    flex: none;
    width: calc(var(--_wide) + 2 * var(--_gap));
    background: var(--color-base-200);
    transition: width var(--_dur) var(--_ease);
  }
  .dumb-side:is([data-rail], [data-peek]) { width: calc(var(--_rail) + 2 * var(--_gap)) }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) and (color: light-dark(#000, #fff)) {
    .dumb-side[data-glass] { ${GLASS} }
    /* Просили меньше прозрачности или больше контраста — та же пластина, но плотная */
    @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
      .dumb-side[data-glass] {
        ${DENSE}
        --dumb-side-active-bg: ${duo(
          'color-mix(in oklab, var(--color-primary) 14%, var(--color-base-100))',
          'color-mix(in oklab, var(--color-primary) 26%, var(--color-base-100))',
        )};
      }
    }
  }
  /* Пятна под пластиной стоят в окне, как и она, хотя распорка высотой со страницу */
  .dumb-side::before {
    content: '';
    position: sticky;
    top: 0;
    display: block;
    height: 100vh;
    background: var(--dumb-side-wall);
  }

  .dumb-side-plate {
    position: fixed;
    inset: var(--_gap) auto var(--_gap) var(--_gap);
    z-index: var(--dumb-side-z, 40);
    display: flex;
    flex-direction: column;
    width: var(--_wide);
    overflow: hidden;
    border-radius: var(--_radius);
    background: var(--dumb-side-bg);
    color: var(--color-base-content);
    -webkit-backdrop-filter: var(--dumb-side-filter);
    backdrop-filter: var(--dumb-side-filter);
    box-shadow: var(--dumb-side-edge), var(--dumb-side-shadow);
    transition:
      width var(--_dur) var(--_ease),
      background-color var(--_dur) ease-out,
      box-shadow var(--_dur) ease-out;
  }
  /* Цвет внутри стекла: над заливкой, под содержимым. В rem от угла — при смене ширины стоит на месте */
  .dumb-side-plate::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--dumb-side-tint);
    pointer-events: none;
  }
  .dumb-side[data-rail] .dumb-side-plate { width: var(--_rail) }
  .dumb-side[data-peek] .dumb-side-plate {
    background: var(--dumb-side-peek-bg);
    box-shadow: var(--dumb-side-edge), var(--dumb-side-peek-shadow);
  }

  .dumb-side-top {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    height: 3rem;
    padding: 0 var(--_pad);
  }
  .dumb-side-top::after {
    content: '';
    position: absolute;
    inset: auto var(--_pad) 0;
    height: 1px;
    background: var(--dumb-side-line);
  }
  /* Кнопка не уже строки рейки: своё содержимое рядом с ней уходит под край, а не жмёт значок */
  .dumb-side-top > .dumb-side-row { flex: 1 1 0; width: auto; min-width: 2.5rem }
  /* Знак приложения: занимает строку, кнопка сворачивания при нём — значок справа, в рейке не нажимается */
  .dumb-side-brand { flex: 1 1 0; min-width: 0 }
  .dumb-side-top > .dumb-side-row.dumb-side-toggle { flex: none; width: 2.25rem; min-width: 0; justify-content: center; padding: 0 }
  .dumb-side[data-rail] .dumb-side-toggle { pointer-events: none }
  .dumb-side-extra { flex: none }
  .dumb-side[data-rail] .dumb-side-extra { pointer-events: none }

  .dumb-side-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden auto;
    scroll-behavior: smooth;
    padding: 0.5rem 0 2.5rem var(--_pad);
    /* строки у краёв уходят в прозрачность — видно, что список продолжается */
    mask-image: linear-gradient(to bottom, transparent, #000 0.5rem, #000 calc(100% - 2.5rem), transparent);
  }
  .dumb-side-scroll::-webkit-scrollbar { width: 6px }
  .dumb-side-scroll::-webkit-scrollbar-thumb { border-radius: 3px; background: transparent }
  .dumb-side-plate:is(:hover, :focus-within) .dumb-side-scroll::-webkit-scrollbar-thumb { background: ${tone('base-content', 40)} }
  .dumb-side-scroll::-webkit-scrollbar-thumb:hover { background: ${tone('base-content', 60)} }
  @supports not selector(::-webkit-scrollbar) {
    .dumb-side-scroll { scrollbar-width: thin; scrollbar-color: transparent transparent }
    .dumb-side-plate:is(:hover, :focus-within) .dumb-side-scroll { scrollbar-color: ${tone('base-content', 40)} transparent }
  }
  /* Ширина задана явно, а не «сколько останется»: полоса прокрутки в одних браузерах занимает
     место, в других нет, и сдвигала бы значки с оси */
  .dumb-side-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: calc(var(--_wide) - 2 * var(--_pad));
  }
  /* Едет только край пластины. Список меняет ширину одним шагом — при раскрытии сразу, при сворачивании
     когда край уже доехал: плавная ширина верстала бы все подписи на каждом кадре */
  .dumb-side[data-rail] .dumb-side-list { width: calc(var(--_rail) - 2 * var(--_pad)) }
  /* Верх и низ — так же: знак и подпись у него не ужимаются на ходу */
  .dumb-side-plate > :is(.dumb-side-top, .dumb-side-bottom) { box-sizing: border-box; width: var(--_wide) }
  .dumb-side[data-rail] .dumb-side-plate > :is(.dumb-side-top, .dumb-side-bottom) { width: var(--_rail) }
  .dumb-side[data-rail] :is(.dumb-side-list, .dumb-side-top, .dumb-side-bottom) { transition: width 0s var(--_dur) }

  /* Строка содержимое не режет: счётчик у значка выходит за её край. Подпись режет себя сама */
  .dumb-side-row {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
    min-width: 0;
    height: 2.25rem;
    padding: 0 10px;
    border-radius: var(--_row-radius);
    font-size: 0.875rem;
    line-height: 1.25rem;
    font-weight: 500;
    text-align: left;
    white-space: nowrap;
    color: var(--dumb-side-text);
    cursor: pointer;
    transition: background-color 0.15s, color 0.15s;
  }
  .dumb-side-row:hover { background: ${tone('base-content', 7)}; color: var(--color-base-content) }
  .dumb-side-row:active { background: ${tone('base-content', 12)} }
  .dumb-side-row:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -2px }
  /* 1em внутри — 20px: значку Iconify свой размер не нужен */
  .dumb-side-icon {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    font-size: 20px;
    line-height: 1;
    color: var(--dumb-side-icon);
    transition: color 0.15s;
  }
  .dumb-side-icon > :is(img, svg) { display: block; max-width: 100%; max-height: 100%; object-fit: contain }
  .dumb-side-row:hover .dumb-side-icon { color: ${tone('base-content', 86)} }
  .dumb-side-label { flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis }
  /* Чего в рейке нет, стоит на месте и не гаснет: открывает и прячет его край — пластины или группы.
     Прозрачность — когда край уже доехал, чтобы в рейку не торчали начала слов */
  .dumb-side-chevron { transition: rotate 0.2s var(--_ease) }
  /* Многоточие — когда раскрылись: на ходу оно мелькало бы у текущего пункта */
  .dumb-side-label { transition: text-overflow 0s var(--_dur) allow-discrete }
  .dumb-side[data-rail] .dumb-side-label { text-overflow: clip }
  .dumb-side[data-rail] :is(.dumb-side-label, .dumb-side-chevron, .dumb-side-fade) {
    opacity: 0;
    transition: opacity 0s var(--_dur);
  }
  /* Текст текущего пункта — цветом темы, а не primary: тому не хватает контраста. Акцент несут фон и значок */
  .dumb-side-row[aria-current='page'] {
    background: var(--dumb-side-active-bg);
    box-shadow: var(--dumb-side-active-edge);
    color: var(--color-base-content);
    font-weight: 600;
  }
  .dumb-side-row[aria-current='page'] .dumb-side-icon {
    color: color-mix(in oklab, var(--color-primary) 60%, var(--color-base-content));
  }
  /* Нейтральный, а не красный: это количество, не тревога. Прижат правым краем: растёт
     к значку, иначе 99+ закрывал бы начало подписи */
  .dumb-side-badge {
    position: absolute;
    top: -7px;
    right: -7px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 9999px;
    background: var(--color-base-content);
    color: var(--color-base-100);
    box-shadow: 0 0 0 1.5px var(--color-base-100);
    font-size: 10px;
    font-weight: 700;
    line-height: 16px;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  /* Раскрытая группа — на общей подложке; в рейке она сужается в капсулу вокруг значков */
  .dumb-side-group {
    width: calc(var(--_wide) - 2 * var(--_pad));
    border-radius: var(--_group-radius);
    overflow-x: clip;
    transition: background-color 0.2s, width var(--_dur) var(--_ease);
  }
  /* Едет рамка группы, а содержимое держит полную ширину до конца — рамка его режет, подписи не верстаются.
     В покое рейка не режет: счётчик вложенного пункта выходит за неё */
  .dumb-side[data-rail] .dumb-side-group {
    width: calc(var(--_rail) - 2 * var(--_pad));
    overflow-x: visible;
    transition: background-color 0.2s, width var(--_dur) var(--_ease), overflow-x 0s var(--_dur) allow-discrete;
  }
  .dumb-side-group > .dumb-side-head { width: calc(var(--_wide) - 2 * var(--_pad)) }
  .dumb-side-panel > ul { width: calc(var(--_wide) - 2 * var(--_pad) - 0.5rem) }
  .dumb-side[data-rail] .dumb-side-group > .dumb-side-head,
  .dumb-side[data-rail] .dumb-side-panel > ul { width: 100%; transition: width 0s var(--_dur) }
  /* Подсветка текущего пункта вне групп сужается так же */
  .dumb-side-list .dumb-side-row[aria-current='page'] {
    width: calc(var(--_wide) - 2 * var(--_pad));
    transition: background-color 0.15s, color 0.15s, width var(--_dur) var(--_ease);
  }
  .dumb-side[data-rail] .dumb-side-list .dumb-side-row[aria-current='page'] { width: calc(var(--_rail) - 2 * var(--_pad)) }
  .dumb-side .dumb-side-panel .dumb-side-row[aria-current='page'] { width: 100% }
  .dumb-side-group[data-open] { background: var(--dumb-side-group-bg); box-shadow: var(--dumb-side-layer-edge) }
  li:has(> .dumb-side-group[data-open]) + li > .dumb-side-group[data-open] { margin-top: 4px }
  .dumb-side-group[data-open] > .dumb-side-head { color: var(--dumb-side-text-dim) }
  .dumb-side-group[data-active]:not([data-open]) > .dumb-side-head { color: var(--color-base-content); font-weight: 600 }
  .dumb-side-group[data-active]:not([data-open]) > .dumb-side-head .dumb-side-icon {
    color: color-mix(in oklab, var(--color-primary) 60%, var(--color-base-content));
  }
  .dumb-side-chevron { flex: none; display: block; width: 1rem; height: 1rem; color: var(--dumb-side-icon) }
  .dumb-side-group[data-open] > .dumb-side-head .dumb-side-chevron { rotate: 180deg }
  /* visibility убирает закрытые ссылки из обхода Tab. minmax(0, …): иначе колонка растянется
     по самой длинной подписи и вылезет из рейки */
  .dumb-side-panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 0fr;
    padding-left: 0.5rem;
    visibility: hidden;
    transition: grid-template-rows 0.2s var(--_ease), visibility 0s 0.2s;
  }
  .dumb-side-group[data-open] > .dumb-side-panel { grid-template-rows: 1fr; visibility: visible; transition-delay: 0s }
  /* Режет только по высоте: справа остаётся поле — счётчик выходит за строку рейки. Именно overflow: clip, а не
     clip-path: тот прячет лишь рисование, и пункты закрытой группы внизу меню удлиняли его прокрутку пустотой */
  .dumb-side-panel > ul {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    min-height: 0;
    overflow-x: visible;
    overflow-y: clip;
  }

  /* Пункт, который тащат (курсор ему ставит сортировка): непрозрачный — под ним проезжают соседи */
  .dumb-side-list li[style*='grabbing'] { border-radius: var(--_group-radius); background: var(--color-base-100) }
  .dumb-side-list li[style*='grabbing'] .dumb-side-row { cursor: grabbing }
  /* Пока пункт держат, список не режет его по высоте. ⚠️ Не :has(> li[style*=…]): из-за него запись в style у
     любого узла страницы пересчитывает стиль всего документа (7 тысяч узлов — 35 мс на движение мыши) */
  .dumb-side-panel > ul:active { overflow-y: visible }

  .dumb-side-bottom { flex: none; padding: 0.5rem var(--_pad) 0.625rem; border-top: 1px solid var(--dumb-side-line) }

  /* ДОК: рейка стоит на месте. Значок под курсором подрастает, соседи — чуть; ряд не едет */
  .dumb-side[data-dock] .dumb-side-icon { transition: color 0.15s, scale 0.18s var(--_ease) }
  .dumb-side[data-dock] .dumb-side-list > [data-dumb-near] .dumb-side-icon { scale: 1.1 }
  .dumb-side[data-dock] .dumb-side-row[data-dumb-tip] > .dumb-side-icon { scale: 1.35 }
  .dumb-side[data-dock] .dumb-side-group[data-fly] > .dumb-side-head { background: ${tone('base-content', 12)} }
  .dumb-side[data-dock] .dumb-side-group[data-active] > .dumb-side-head {
    background: var(--dumb-side-active-bg);
    box-shadow: var(--dumb-side-active-edge);
  }

  /* Подпись и окошко — в верхнем слое: край рейки и её прокрутка их не режут */
  .dumb-side-row[data-dumb-tip]:not(.dumb-side-head) { anchor-name: --dumb-side-tip }
  .dumb-side-tip:popover-open, .dumb-side-panel:popover-open {
    position: fixed;
    inset: auto;
    margin: 0 0 0 0.75rem;
    border: 0;
    position-area: right span-all;
    align-self: anchor-center;
    background: var(--dumb-side-fly-bg, var(--color-base-100));
    /* Без своего цвета — как у меню: неверное значение переменной просто наследуется */
    --color-base-content: var(--dumb-side-fly-text);
    color: var(--color-base-content);
    -webkit-backdrop-filter: var(--dumb-side-fly-filter, none);
    backdrop-filter: var(--dumb-side-fly-filter, none);
    box-shadow: var(--dumb-side-fly-shadow, 0 0 0 1px ${tone('base-content', 12)}, 0 12px 32px -8px rgb(0 0 0 / 0.35));
    transform-origin: left center;
    transition: opacity 0.08s ease-out, scale 0.34s var(--_spring);
    @starting-style { opacity: 0; scale: 0.9 }
  }
  /* Сразу за соседним окошко встаёт готовым: иначе проезд вдоль рейки мигает */
  .dumb-side[data-dock] .dumb-side-panel[data-warm]:popover-open {
    transition: none;
    & li { animation: none }
  }
  .dumb-side-tip {
    position-anchor: --dumb-side-tip;
    padding: 0.375rem 0.75rem;
    border-radius: var(--_row-radius);
    font-size: 0.875rem;
    line-height: 1.25rem;
    font-weight: 500;
    white-space: nowrap;
    pointer-events: none;
  }
  /* Хвостик к своему значку — отдельным узлом верхнего слоя: окошко у края окна сдвигается, а он стоит у значка */
  .dumb-side-tail:popover-open {
    position: fixed;
    inset: auto;
    margin: 0 0 0 0.75rem;
    width: 0.75rem;
    height: 1.5rem;
    padding: 0;
    border: 0;
    position-anchor: --dumb-side-head;
    position-area: right;
    align-self: anchor-center;
    background: var(--dumb-side-fly-bg, var(--color-base-100));
    -webkit-backdrop-filter: var(--dumb-side-fly-filter, none);
    backdrop-filter: var(--dumb-side-fly-filter, none);
    clip-path: polygon(100% 0, 0 50%, 100% 100%);
    pointer-events: none;
  }
  .dumb-side-group { anchor-scope: --dumb-side-head }
  .dumb-side-head { anchor-name: --dumb-side-head }
  .dumb-side[data-dock] .dumb-side-panel {
    position-anchor: --dumb-side-head;
    margin-left: 1.5rem;
    padding: 1rem 0.875rem 0.875rem;
    border-radius: 1.75rem;
    overflow: visible;
  }
  .dumb-side-panel:popover-open { display: block; width: max-content; visibility: visible }
  /* Мостик через зазор: курсор по дороге к окошку группу не теряет */
  .dumb-side-panel:popover-open::before { content: ''; position: absolute; inset: 0 100% 0 -1.5rem }
  .dumb-side-fly-title {
    padding-bottom: 0.75rem;
    font-size: 1.0625rem;
    line-height: 1.375rem;
    font-weight: 600;
    text-align: center;
  }
  /* Папка: цветные плитки с белым значком и подписью, до четырёх в ряд */
  .dumb-side[data-dock] .dumb-side-panel > ul {
    flex-flow: row wrap;
    gap: 0.25rem 0;
    width: auto;
    max-width: 24rem;
    overflow: visible;
  }
  /* Больше дюжины — до семи в ряд. Прокрутка только здесь и с запасом по краям: пружина плиток на миг выходит за
     список, и полоса, появляясь, перекладывала бы ряды */
  .dumb-side[data-dock] .dumb-side-panel[data-wide] > ul {
    box-sizing: border-box;
    max-width: min(43.25rem, calc(100vw - 8rem));
    max-height: calc(100dvh - 6rem);
    padding: 0.5rem 0.25rem;
    overflow: hidden auto;
    scrollbar-width: thin;
  }
  .dumb-side[data-dock] .dumb-side-panel li { --_tile: var(--dumb-side-tile-1, oklch(66% 0.14 165)); flex: none; width: 6rem }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 2) { --_tile: var(--dumb-side-tile-2, oklch(65% 0.14 240)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 3) { --_tile: var(--dumb-side-tile-3, oklch(70% 0.14 65)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 4) { --_tile: var(--dumb-side-tile-4, oklch(61% 0.16 285)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 5) { --_tile: var(--dumb-side-tile-5, oklch(66% 0.11 205)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 6) { --_tile: var(--dumb-side-tile-6, oklch(65% 0.15 345)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 7) { --_tile: var(--dumb-side-tile-7, oklch(67% 0.15 140)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n) { --_tile: var(--dumb-side-tile-8, oklch(56% 0.03 250)) }
  /* Сетка сплошная: заголовки подсписков рвали бы её пустотами, порядок групп остаётся */
  .dumb-side[data-dock] .dumb-side-panel li.dumb-side-fade { display: none }
  .dumb-side[data-dock] .dumb-side-list .dumb-side-panel .dumb-side-row,
  .dumb-side[data-dock] .dumb-side-list .dumb-side-panel .dumb-side-row[aria-current='page'] {
    flex-direction: column;
    justify-content: flex-start;
    gap: 0.375rem;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0.375rem 0.25rem;
    background: none;
    color: inherit;
    box-shadow: none;
    white-space: normal;
  }
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-icon {
    width: 3.5rem;
    height: 3.5rem;
    border-radius: 1rem;
    background:
      linear-gradient(oklch(100% 0 0 / 0.28), oklch(100% 0 0 / 0.04) 48%, oklch(0% 0 0 / 0.1)),
      var(--dumb-side-tile, var(--_tile));
    box-shadow:
      inset 0 1px 0 oklch(100% 0 0 / 0.45),
      inset 0 0 0 1px oklch(100% 0 0 / 0.1),
      0 6px 14px -6px oklch(0% 0 0 / 0.45);
    color: oklch(100% 0 0);
    font-size: 1.875rem;
    transition: scale 0.34s var(--_spring), filter 0.15s;
  }
  @supports (corner-shape: squircle) {
    .dumb-side[data-dock] .dumb-side-panel .dumb-side-icon { border-radius: 1.75rem; corner-shape: squircle }
  }
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-row:hover .dumb-side-icon { scale: 1.1 }
  /* Нажатие: плитка проседает и темнеет, как на телефоне */
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-row:active .dumb-side-icon { scale: 0.92; filter: brightness(0.8) }
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-row[aria-current='page'] .dumb-side-icon {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-label {
    flex: none;
    width: 100%;
    opacity: 1;
    font-size: 0.75rem;
    line-height: 1rem;
    text-align: center;
    text-wrap: balance;
    overflow-wrap: break-word;
  }
  /* Плитки поднимаются волной слева направо */
  .dumb-side[data-dock] .dumb-side-panel:popover-open li { animation: dumb-side-pop 0.36s var(--_spring) backwards }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(4n + 2) { animation-delay: 25ms }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(4n + 3) { animation-delay: 50ms }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(4n) { animation-delay: 75ms }
  @keyframes dumb-side-pop { from { opacity: 0; scale: 0.7 } }

  @media (prefers-reduced-motion: reduce) {
    .dumb-side, .dumb-side * { transition: none !important; animation: none !important }
    .dumb-side-scroll { scroll-behavior: auto }
  }
}
`
