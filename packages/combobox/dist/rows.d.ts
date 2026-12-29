import type { ComboboxOption } from './DumbCombobox';
export type Row<T> = {
    kind: 'group';
    key: string;
    title: string;
}
/** `index` — номер среди ВАРИАНТОВ: по нему ходят стрелки */
 | {
    kind: 'option';
    key: string;
    option: ComboboxOption<T>;
    index: number;
    first: boolean;
};
/** потолок высоты списка, px — он же высота окна для расчёта */
export declare const LIST_HEIGHT = 320;
/**
 * С какого числа строк рисуется окно. Короче — рисуется всё, и строки растут по
 * содержимому (длинный адрес переносится); длиннее — высота строк заявлена, и
 * название обрезается многоточием.
 */
export declare const WINDOW_FROM = 120;
export declare const heightOf: (row: Row<unknown>) => number;
/** Группы — по первому появлению, варианты без группы — первыми. */
export declare function toRows<T>(options: ReadonlyArray<ComboboxOption<T>>): Array<Row<T>>;
/** где начинается каждая строка; последнее число — высота всего списка */
export declare function offsetsOf(rows: ReadonlyArray<Row<unknown>>): Float64Array;
export type RowsWindow = {
    start: number;
    end: number;
    before: number;
    after: number;
};
/** какие строки рисовать при такой прокрутке и чем заменить остальные */
export declare function windowOf(sums: Float64Array, scrollTop: number): RowsWindow;
