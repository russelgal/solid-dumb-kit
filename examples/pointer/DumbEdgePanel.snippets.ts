// Сниппеты доки к примеру DumbEdgePanel: только строки и ни одного импорта —
// подсветку считает сборка (playground/snippets.ts).
export default {
  install: 'bun add @solid-dumb-kit/edge-panel',

  basic: [
    "import { createSignal } from 'solid-js'",
    "import { DumbEdgePanel } from '@solid-dumb-kit/edge-panel'",
    '',
    'const [pinned, setPinned] = createSignal(false)',
    '',
    '<DumbEdgePanel',
    '  side="bottom"',
    '  pinned={pinned()}',
    '  onPinnedChange={setPinned}',
    '  aria-label="Открытые окна"',
    '  class="flex items-center gap-1 bg-base-100 p-2 shadow-lg"',
    '>',
    '  …',
    '</DumbEdgePanel>',
  ].join('\n'),
}
