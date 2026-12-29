import type { JSX } from '@solidjs/web';
export type ComboboxOption<T = unknown> = {
    /** ключ варианта, свой у каждого */
    value: string;
    /** название: его видят в списке и в поле */
    label: string;
    /** вторая строка мельче: пояс, телефон, группа */
    hint?: string;
    /** заголовок, под которым стоит вариант; группы идут по первому появлению */
    group?: string;
    /** виден, но не выбирается; стрелки его пропускают */
    disabled?: boolean;
    /** что за вариантом стоит — приезжает в `onPick` */
    item: T;
};
/** Свободный текст: список только подсказывает, набранное остаётся набранным. */
export type ComboboxFreeProps<T> = {
    strict?: false;
    text: () => string;
    onText: (text: string) => void;
    /** выбрали вариант; не задан — в `onText` приходит его название */
    onPick?: (option: ComboboxOption<T>) => void;
};
/** Строгий выбор: значение — только вариант, недобранное откатывается. */
export type ComboboxStrictProps<T> = {
    strict: true;
    /** `value` выбранного варианта */
    value: () => string | null | undefined;
    /** `null` — поле очистили (бывает только при `clearable`) */
    onPick: (option: ComboboxOption<T> | null) => void;
    /** набранное — тому, кто ищет варианты сам */
    onText?: (text: string) => void;
    /** название значения, которого нет среди вариантов: ищут снаружи, а список ещё пуст */
    valueLabel?: () => string | undefined;
    /** пустое поле — тоже ответ */
    clearable?: boolean;
};
export type DumbComboboxProps<T = unknown> = (ComboboxFreeProps<T> | ComboboxStrictProps<T>) & {
    options: () => ReadonlyArray<ComboboxOption<T>>;
    /**
     * Своё сравнение вместо поиска по словам. `false` — варианты уже подобраны
     * снаружи (их прислал сервер), компонент только показывает.
     */
    filter?: false | ((option: ComboboxOption<T>, query: string) => boolean);
    /** варианты ищутся: внизу «Ищем…», прежние остаются на экране */
    loading?: () => boolean;
    loadingText?: string;
    /**
     * Что сказать, когда ничего не подошло. Не задано: у свободного текста список
     * просто не показывается, у строгого выбора — «Ничего не нашли».
     */
    empty?: JSX.Element;
    /**
     * Пояснение последней строкой списка. Список ложится поверх подписи под полем,
     * и сказанное в ней пропадает ровно тогда, когда нужно, — повторите её здесь.
     */
    note?: JSX.Element;
    /**
     * Подпись итога у поиска снаружи; по умолчанию «Показано: 7» — не «найдено»: у
     * выборки обычно есть предел, и сколько строк за ним, компонент не знает.
     */
    found?: (count: number) => string;
    id?: string;
    name?: string;
    type?: 'text' | 'search' | 'tel' | 'email';
    placeholder?: string;
    required?: boolean;
    disabled?: () => boolean;
    /** подпись для диктора, когда рядом нет `<label>` */
    ariaLabel?: string;
    /** классы поля; по умолчанию `input` */
    class?: string;
    /** наименьшая ширина списка, css; у́же поля он не бывает. По умолчанию 16rem */
    listWidth?: string;
    inputRef?: (el: HTMLInputElement) => void;
};
export declare function DumbCombobox<T = unknown>(props: DumbComboboxProps<T>): JSX.Element;
