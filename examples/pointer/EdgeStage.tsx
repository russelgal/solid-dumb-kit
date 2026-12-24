// Схема окна к примеру DumbEdgePanel: край выбирают кликом по нему, а маленькая
// панель на схеме ходит вместе с настоящей — с той же скоростью.
import { For, Show } from 'solid-js'
import type { EdgeSide } from '@solid-dumb-kit/edge-panel'

export type Choice = EdgeSide | 'all'
export type View = 'panel' | 'dock'

const ZONES: Array<{ side: EdgeSide; label: string; zone: string; panel: string; away: string }> = [
  {
    side: 'top',
    label: 'сверху',
    zone: 'inset-x-[18%] top-0 h-[26%] items-end justify-center rounded-b-box pb-2',
    panel: 'inset-x-0 top-1.5 mx-auto w-fit',
    away: 'translateY(-200%)',
  },
  {
    side: 'bottom',
    label: 'снизу',
    zone: 'inset-x-[18%] bottom-0 h-[26%] items-start justify-center rounded-t-box pt-2',
    panel: 'inset-x-0 bottom-1.5 mx-auto w-fit',
    away: 'translateY(200%)',
  },
  {
    side: 'left',
    label: 'слева',
    zone: 'inset-y-[18%] left-0 w-[18%] items-center justify-end rounded-r-box pr-2',
    panel: 'inset-y-0 left-1.5 my-auto h-fit flex-col',
    away: 'translateX(-200%)',
  },
  {
    side: 'right',
    label: 'справа',
    zone: 'inset-y-[18%] right-0 w-[18%] items-center justify-start rounded-l-box pl-2',
    panel: 'inset-y-0 right-1.5 my-auto h-fit flex-col',
    away: 'translateX(200%)',
  },
]
const TONES = ['bg-info', 'bg-primary', 'bg-error', 'bg-success', 'bg-warning']

export function EdgeStage(props: {
  side: Choice
  view: View
  /** на экране ли настоящая панель у этого края */
  shown: (side: EdgeSide) => boolean
  showDuration: number
  hideDuration: number
  onPick: (side: Choice) => void
}) {
  const on = (side: EdgeSide) => props.side === 'all' || props.side === side
  return (
    <div role="group" aria-label="Край окна" class="relative aspect-16/10 w-full overflow-hidden rounded-box border-2 border-base-content/25 bg-base-100">
      <For each={ZONES}>
        {(z) => (
          <>
            <button
              type="button"
              class={[
                'absolute flex cursor-pointer text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary',
                z.zone,
                on(z.side) ? 'bg-primary/15 text-base-content' : 'bg-base-content/6 hover:bg-base-content/12',
              ]}
              aria-pressed={on(z.side) ? 'true' : 'false'}
              onClick={() => props.onPick(z.side)}
            >
              {z.label}
            </button>
            <Show when={on(z.side)}>
              <span
                class={['pointer-events-none absolute flex gap-1 rounded-md bg-base-100 p-1.5 shadow-md', z.panel]}
                style={{
                  transform: props.shown(z.side) ? 'none' : z.away,
                  transition: `transform ${props.shown(z.side) ? props.showDuration : props.hideDuration}ms cubic-bezier(.16, 1, .3, 1)`,
                }}
                aria-hidden="true"
              >
                <For each={TONES}>{(tone) => <span class={['size-4 rounded-sm', props.view === 'dock' ? tone : 'bg-base-content/45']} />}</For>
              </span>
            </Show>
          </>
        )}
      </For>
      <button
        type="button"
        class={[
          'btn btn-sm absolute inset-0 m-auto w-fit',
          { 'btn-primary': props.side === 'all' },
        ]}
        aria-pressed={props.side === 'all' ? 'true' : 'false'}
        onClick={() => props.onPick('all')}
      >
        со всех сторон
      </button>
    </div>
  )
}

/** Одно движение панели во времени: сколько ждёт и сколько едет. Полосы обоих движений — в одном масштабе. */
export function EdgeTiming(props: {
  title: string
  wait: { label: string; value: number; max: number; onChange: (v: number) => void }
  move: { label: string; value: number; max: number; onChange: (v: number) => void }
  /** сколько мс во всю ширину полосы */
  scale: number
}) {
  const part = (ms: number) => ({ width: `${(ms / props.scale) * 100}%` })
  return (
    <section>
      <div class="mb-2 flex items-baseline justify-between gap-4">
        <h3 class="text-base font-semibold">{props.title}</h3>
        <span class="tabular-nums">{props.wait.value + props.move.value} мс</span>
      </div>
      <div class="mb-3 flex h-2.5 overflow-hidden rounded-full bg-base-200" aria-hidden="true">
        <span class="bg-base-content/40" style={part(props.wait.value)} />
        <span class="bg-primary" style={part(props.move.value)} />
      </div>
      <div class="grid grid-cols-2 gap-x-6">
        <Ms {...props.wait} dot="bg-base-content/40" />
        <Ms {...props.move} dot="bg-primary" />
      </div>
    </section>
  )
}

function Ms(props: { label: string; dot: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <label class="block text-sm">
      <span class="mb-1.5 flex items-center gap-2">
        <span class={['size-2 rounded-full', props.dot]} aria-hidden="true" />
        <span class="flex-1">{props.label}</span>
        <span class="tabular-nums">{props.value} мс</span>
      </span>
      <input
        class="range range-xs range-primary w-full"
        type="range"
        min={0}
        max={props.max}
        step={10}
        value={props.value}
        onInput={(e) => props.onChange(Number(e.currentTarget.value))}
      />
    </label>
  )
}
