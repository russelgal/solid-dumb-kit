// Сниппеты доки к примеру DumbDock: только строки и ни одного импорта —
// подсветку считает сборка (playground/snippets.ts).
export default {
  install: 'bun add @solid-dumb-kit/dock',

  basic: [
    "import { DumbDock } from '@solid-dumb-kit/dock'",
    '',
    '<DumbDock',
    '  view="icons"            // значки, "labels" — плашки, "auto" — что влезет',
    '  active={current()}',
    '  groups={[',
    "    { id: 'pinned', accepts: true, items: pinned() },",
    "    { id: 'open', items: opened() },",
    '  ]}',
    '  onOpen={(item) => go(item.id)}',
    '  onClose={(item) => close(item.id)}',
    '  onUnpin={(item) => unpin(item.id)}',
    '  onMove={({ id, from, to, order }) => save(id, from, to, order)}',
    '/>',
  ].join('\n'),

  edge: [
    '// прячется у края и выезжает к мыши',
    '<DumbEdgePanel side="bottom" class="mx-auto my-2 w-fit" deep={192} busy={() => !!held()}>',
    '  <DumbDock groups={groups()} onDrag={setHeld} … />',
    '</DumbEdgePanel>',
  ].join('\n'),

  link: [
    '// ссылка своего роутера вместо обычной',
    'const Face = (p: DumbDockFaceProps) => (',
    '  <Link to={p.item.href} class={p.class} aria-label={p[\'aria-label\']} draggable="false">',
    '    {p.children}',
    '  </Link>',
    ')',
    '',
    '<DumbDock face={Face} … />',
  ].join('\n'),
}
