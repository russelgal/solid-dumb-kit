/** то, что ищут: название и, если есть, подпись */
export type Searchable = {
    label: string;
    hint?: string;
};
/**
 * Без регистра, «ё» = «е». Длина строки обязана сохраниться — по ней считается
 * подсветка, а `toLowerCase` у пары экзотических букв её меняет (İ): такая
 * строка сравнивается как есть.
 */
export declare function fold(text: string): string;
/** приведённые строки вариантов — считаются один раз на набор */
export type Prepared = ReadonlyArray<{
    label: string;
    hint: string;
}>;
export declare const prepare: (options: ReadonlyArray<Searchable>) => Prepared;
/**
 * Что подошло. Каждое набранное слово обязано найтись в названии или подписи.
 * Порядок: название начинается с набранного → все слова с начала слова →
 * вхождение посреди слова; внутри одного ранга порядок вариантов прежний.
 */
export declare function matchOptions<T extends Searchable>(options: ReadonlyArray<T>, query: string, prepared?: Prepared): ReadonlyArray<T>;
export type HighlightPart = {
    text: string;
    hit: boolean;
};
/** Строка кусками: что из неё набрано. Без innerHTML — куски рисует разметка. */
export declare function highlightParts(text: string, query: string): Array<HighlightPart>;
