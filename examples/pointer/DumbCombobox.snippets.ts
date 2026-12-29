// Сниппеты доки к примеру DumbCombobox.
//
// Отдельный файл, потому что подсветка считается НА СБОРКЕ: плагин
// playground/snippets.ts выполняет этот модуль в Node, гонит каждую строку
// через Shiki и подменяет экспорт на { code, html }. Отсюда два требования: в
// файле только строки и ни одного импорта.
export default {
  install: 'bun add @solid-dumb-kit/combobox',

  free: [
    '<DumbCombobox',
    '  placeholder="Город"',
    '  options={() => cities}',
    '  text={town}',
    '  onText={setTown}',
    '  onPick={(option) => setZone(option.item.zone)}',
    '/>',
  ].join('\n'),

  strict: [
    '<DumbCombobox',
    '  strict',
    '  clearable',
    '  options={() => staff}',
    '  value={person}',
    '  onPick={(option) => setPerson(option?.value ?? null)}',
    '/>',
  ].join('\n'),

  server: [
    '// filter={false}: варианты уже подобраны сервером',
    '<DumbCombobox',
    '  filter={false}',
    '  options={found}',
    '  loading={loading}',
    "  empty={address().trim().length < 2 ? undefined : 'Адрес не нашли'}",
    '  text={address}',
    '  onText={(text) => {',
    '    setAddress(text)',
    '    search(text)',
    '  }}',
    '/>',
  ].join('\n'),
}
