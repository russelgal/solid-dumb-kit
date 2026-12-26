// Сниппеты доки к примеру DumbSidebar: только строки и ни одного импорта —
// подсветку считает сборка (playground/snippets.ts).
export default {
  install: 'bun add @solid-dumb-kit/sidebar',

  basic: [
    '<div class="flex min-h-screen">',
    '  <DumbSidebar rail={rail()} onRail={setRail} label="Разделы" glass>',
    '    <li>',
    '      <Link to="/orders" class={DUMB_SIDE_ROW} title="Заказы">',
    '        <DumbSidebarFace icon="icon-[solar--cart-large-2-bold]" label="Заказы" badge={3} />',
    '      </Link>',
    '    </li>',
    '    <li>',
    '      <DumbSidebarGroup icon="icon-[solar--box-bold]" label="Товары" open={open()} active={inside()} onToggle={setOpen}>',
    '        <li>…</li>',
    '      </DumbSidebarGroup>',
    '    </li>',
    '  </DumbSidebar>',
    '  <main class="min-w-0 flex-1">…</main>',
    '</div>',
  ].join('\n'),

  move: [
    '// draggable="false" обязателен: иначе браузер потащит саму ссылку',
    '<DumbSidebarItems items={menu()} onMove={(from, to) => save(moved(menu(), from, to))}>',
    '  {(item, { press }) => (',
    '    <Link to={item().to} class={DUMB_SIDE_ROW} draggable="false" onPointerDown={press}>',
    '      <DumbSidebarFace icon={item().icon} label={item().label} />',
    '    </Link>',
    '  )}',
    '</DumbSidebarItems>',
  ].join('\n'),

  rail: [
    '// гаснет вместе с подписями',
    '<span class={DUMB_SIDE_FADE}>27 декабря</span>',
    '',
    '// своё для рейки: корень меню ставит data-rail, когда видны одни значки',
    '<Logo class="in-data-rail:hidden" />',
    '<LogoMark class="hidden in-data-rail:block" />',
  ].join('\n'),
}
