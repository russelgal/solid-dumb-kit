// Выбор в примере, который помнит адрес: ссылку можно отправить, перезагрузка
// ничего не сбрасывает. Не часть кита — у приложения для этого есть роутер, а
// примеры о нём не знают: в тестах они монтируются без него.
import { createSignal } from 'solid-js'

/**
 * Значение из параметра `key`. Чужое в адресе — берём первое из `options`; его же
 * в адрес не пишем: у исходного вида страницы адрес чистый. Запись адреса
 * заменяется, а не добавляется: «назад» уводит с примера, а не щёлкает вкладки.
 */
export function createUrlChoice<T extends string>(key: string, options: ReadonlyArray<{ value: T }>) {
  const known = (raw: string | null) => (options.find((o) => o.value === raw) ?? options[0]).value
  const [value, setValue] = createSignal<string>(known(new URLSearchParams(location.search).get(key)))
  const choose = (raw: string) => {
    const next = known(raw)
    setValue(next)
    const url = new URL(location.href)
    if (next === options[0].value) url.searchParams.delete(key)
    else url.searchParams.set(key, next)
    // состояние записи принадлежит роутеру витрины — возвращаем его как было
    history.replaceState(history.state, '', url)
  }
  return [value as () => T, choose] as const
}
