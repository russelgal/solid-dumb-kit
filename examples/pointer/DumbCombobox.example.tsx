// DumbCombobox — поле с выпадающим списком: четыре случая, которые он закрывает.
import { createSignal, type Element } from "solid-js";
import { DumbCombobox, type ComboboxOption } from "@solid-dumb-kit/combobox";
import { Code, Doc, Props } from "../_controls";
// Сниппеты подсвечены заранее: этот импорт выполняется на сборке витрины, и
// сюда приезжает уже готовая разметка (playground/snippets.ts).
import SNIP from "./DumbCombobox.snippets";

const PROPS = [
  { name: "options", type: "() => ComboboxOption<T>[]", about: "Варианты: value, label, hint, group, disabled, item." },
  { name: "strict", type: "true", about: "Значение — только вариант, недобранное откатывается." },
  { name: "text", type: "() => string", about: "Свободный текст: что в поле." },
  { name: "onText", type: "(text) => void", about: "Что набрали. Обязателен у свободного текста." },
  { name: "value", type: "() => string | null | undefined", about: "strict: value выбранного варианта." },
  { name: "onPick", type: "(option) => void", about: "Выбрали вариант; в strict null — поле очистили. Без него название приходит в onText." },
  { name: "clearable", type: "boolean", about: "strict: пустое поле — тоже ответ." },
  { name: "valueLabel", type: "() => string | undefined", about: "strict: название значения, которого нет среди вариантов." },
  { name: "filter", type: "false | (option, query) => boolean", def: "поиск по словам", about: "Своё сравнение; false — варианты подобраны снаружи." },
  { name: "loading", type: "() => boolean", about: "Варианты ищутся; прежние остаются на экране." },
  { name: "loadingText", type: "string", def: "Ищем…", about: "Подпись во время поиска." },
  { name: "empty", type: "JSX.Element", about: "Ничего не подошло. Без него свободный текст список не показывает, strict говорит «Ничего не нашли»." },
  { name: "note", type: "JSX.Element", about: "Пояснение последней строкой списка." },
  { name: "found", type: "(count) => string", def: "Показано: N", about: "Строка итога, когда передан loading." },
  { name: "class", type: "string", def: "input", about: "Классы поля." },
  { name: "listWidth", type: "string", def: "16rem", about: "Наименьшая ширина списка; у́же поля не бывает." },
  { name: "type", type: "'text' | 'search' | 'tel' | 'email'", def: "text", about: "Тип поля." },
  { name: "id, name, placeholder, required", type: "", about: "Уходят в input." },
  { name: "disabled", type: "() => boolean", about: "Поле выключено." },
  { name: "ariaLabel", type: "string", about: "Подпись для диктора, когда нет label." },
  { name: "inputRef", type: "(el) => void", about: "Сам input." },
];

type City = { zone: string };

const city = (label: string, hint: string, group: string): ComboboxOption<City> => ({
  value: label,
  label,
  hint,
  group,
  item: { zone: hint },
});

const CITIES = [
  city("Калининград", "МСК−1", "Запад"),
  city("Москва", "МСК", "Запад"),
  city("Орёл", "МСК", "Запад"),
  city("Самара", "МСК+1", "Волга и Урал"),
  city("Стерлитамак", "МСК+2", "Волга и Урал"),
  city("Уфа", "МСК+2", "Волга и Урал"),
  city("Челябинск", "МСК+2", "Волга и Урал"),
  city("Омск", "МСК+3", "Сибирь и восток"),
  city("Новосибирск", "МСК+4", "Сибирь и восток"),
  city("Владивосток", "МСК+7", "Сибирь и восток"),
];

const STAFF: Array<ComboboxOption<null>> = [
  { value: "anna", label: "Петрова Анна", hint: "Администратор", item: null },
  { value: "oleg", label: "Сидоров Олег", hint: "Горничные", item: null },
  { value: "ivan", label: "Иванов Иван", hint: "В отпуске", disabled: true, item: null },
  { value: "vera", label: "Королёва Вера", hint: "Кухня", item: null },
];

const MANY: Array<ComboboxOption<number>> = Array.from({ length: 5000 }, (_, i) => ({
  value: String(i),
  label: `Номенклатура ${String(i + 1).padStart(4, "0")}`,
  hint: i % 3 ? undefined : "на складе",
  item: i,
}));

const STREETS = ["Лесная", "Озёрная", "Набережная", "Садовая", "Лесопарковая", "Школьная"];
const ADDRESSES = STREETS.flatMap((street) =>
  ["Стерлитамак", "Самара", "Уфа"].map((town) => `г ${town}, ул ${street}, д 12, база отдыха у озера`),
);

/** «Сервер»: отвечает не сразу и отдаёт уже подобранное. */
function createSearch() {
  const [found, setFound] = createSignal<Array<ComboboxOption<string>>>([]);
  const [loading, setLoading] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const ask = (text: string) => {
    clearTimeout(timer);
    const query = text.trim().toLowerCase();
    if (query.length < 2) {
      setFound([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    timer = setTimeout(() => {
      const hits = ADDRESSES.filter((address) => address.toLowerCase().includes(query));
      setFound(hits.map((address) => ({ value: address, label: address, item: address })));
      setLoading(false);
    }, 600);
  };
  return { found, loading, ask };
}

const Card = (props: { title: string; about: string; children: Element; result: Element }) => (
  <section class="card card-border bg-base-100">
    <div class="card-body gap-3">
      <h4 class="card-title text-base">{props.title}</h4>
      <p class="text-sm">{props.about}</p>
      {props.children}
      <p class="text-sm">{props.result}</p>
    </div>
  </section>
);

export default function DumbComboboxExample() {
  const [town, setTown] = createSignal("");
  const [zone, setZone] = createSignal("—");
  const [person, setPerson] = createSignal<string | null>("anna");
  const [address, setAddress] = createSignal("");
  const [item, setItem] = createSignal<string | null>(null);
  const search = createSearch();

  return (
    <div class="p-5 text-base-content">
      <h3 class="mb-1 text-lg font-semibold">DumbCombobox — поле с выпадающим списком</h3>
      <p class="mb-4 max-w-[92ch] text-sm">
        ↑↓ ходят по списку, Enter выбирает, Esc закрывает, фокус остаётся в поле. Список живёт в верхнем слое: его не
        режет прокрутка, а у края экрана он переворачивается сам.
      </p>
      <div class="grid max-w-5xl gap-4 md:grid-cols-2">
        <Card
          title="Подсказки к тексту"
          about="Можно выбрать, можно оставить своё. Попробуйте «орел» и «мск+2»."
          result={<>В поле: «{town()}», пояс: {zone()}</>}
        >
          <DumbCombobox
            class="input w-full"
            type="search"
            placeholder="Город"
            ariaLabel="Город"
            options={() => CITIES}
            text={town}
            onText={setTown}
            onPick={(option) => {
              setTown(option.label);
              setZone(option.item.zone);
            }}
            empty="Такого города в списке нет — оставьте как набрали"
          />
        </Card>
        <Card
          title="Строгий выбор"
          about="Значение — только из списка: недобранное откатится. Пустое поле — «никто»."
          result={<>Выбран: {person() ?? "никто"}</>}
        >
          <DumbCombobox
            strict
            clearable
            class="input w-full"
            ariaLabel="Сотрудник"
            options={() => STAFF}
            value={person}
            onPick={(option) => setPerson(option?.value ?? null)}
          />
        </Card>
        <Card
          title="Ищет сервер"
          about="Ответ через 0,6 секунды; прежние варианты до него на месте. Попробуйте «лес», потом «лесо»."
          result={<>Адрес: «{address()}»</>}
        >
          <DumbCombobox
            class="input w-full"
            placeholder="Адрес"
            ariaLabel="Адрес"
            filter={false}
            options={search.found}
            loading={search.loading}
            empty={address().trim().length < 2 ? undefined : "Адрес не нашли"}
            text={address}
            onText={(text) => {
              setAddress(text);
              search.ask(text);
            }}
            onPick={(option) => setAddress(option.label)}
          />
        </Card>
        <Card
          title="Пять тысяч строк"
          about="Нарисованы только те, что видно. End — в самый конец, PageDown — страницей."
          result={<>Выбрано: {item() === null ? "ничего" : `№ ${Number(item()) + 1}`}</>}
        >
          <DumbCombobox
            strict
            class="input w-full"
            placeholder="Номенклатура"
            ariaLabel="Номенклатура"
            options={() => MANY}
            value={item}
            onPick={(option) => setItem(option?.value ?? null)}
          />
        </Card>
      </div>

      <hr class="my-6 border-base-300" />

      <h4 class="text-lg font-semibold">Как это подключить</h4>
      <Code title="Установка" code={SNIP.install} />

      <Doc title="Свободный текст">
        <p>
          Список только подсказывает: набранное остаётся набранным. <code>Enter</code> без
          подсвеченного варианта отправляет форму.
        </p>
      </Doc>
      <Code title="Подсказки к тексту" code={SNIP.free} />

      <Doc title="Строгий выбор">
        <p>
          Значение — только вариант. Название, набранное целиком, считается выбором, остальное
          при уходе из поля откатывается.
        </p>
      </Doc>
      <Code title="strict и clearable" code={SNIP.strict} />

      <Doc title="Ищет сервер">
        <p>Пока запрос в пути, прежние варианты остаются на экране, а внизу стоит «Ищем…».</p>
      </Doc>
      <Code title="Варианты снаружи" code={SNIP.server} />

      <h4 class="mt-6 text-lg font-semibold">DumbCombobox</h4>
      <Props rows={PROPS} />
    </div>
  );
}
