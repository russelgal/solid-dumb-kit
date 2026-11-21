/**
 * Контракт сущности 1С: имя набора и поля — ДАННЫМИ, тип для TypeScript
 * выводится из них же.
 *
 * Зачем данными, а не одним типом: тип стирается при сборке, и сверить его
 * с базой нельзя. Описание-объект живёт и во время работы — по нему
 * `checkEntity` сравнивает контракт с `$metadata` конкретной базы, а слой
 * запросов отбрасывает поля, которых в этом релизе конфигурации нет.
 *
 *   const SaleDoc = entity('Document_РеализацияТоваровУслуг', {
 *     Ref_Key: 'guid', Number: 'string', Date: 'date',
 *     СуммаДокумента: 'number?',
 *     Товары: table({ Номенклатура_Key: 'guid', Количество: 'number' }),
 *   }, { versioned: ['СуммаДокумента'] })
 *
 * Вид поля: `guid`, `string`, `date` (строка `2026-04-01T00:00:00`, без зоны —
 * как хранит 1С), `number`, `boolean`, `binary` (base64-строка). Суффикс `?` —
 * 1С может прислать `null`. Составная ссылка — два поля: `Поле: 'string'`
 * и `Поле_Type: 'string'`.
 *
 * `versioned` — поля, которые есть не во всех релизах конфигурации: при
 * сверке с базой их отсутствие не ошибка, а слой запросов их молча не
 * просит. Остальные поля обязаны быть — иначе понятная ошибка вместо
 * `undefined` в расчётах.
 */
import type { OdataMetadata } from './metadata';
export type FieldKind = 'guid' | 'string' | 'date' | 'number' | 'boolean' | 'binary';
export type ScalarSpec = FieldKind | `${FieldKind}?`;
export type TableSpec = {
    readonly table: Readonly<Record<string, ScalarSpec>>;
};
export type FieldSpec = ScalarSpec | TableSpec;
export type EntitySpec = Readonly<Record<string, FieldSpec>>;
/** Табличная часть: поля одной строки */
export declare const table: <const R extends Record<string, ScalarSpec>>(row: R) => {
    readonly table: R;
};
type KindType<K> = K extends 'number' ? number : K extends 'boolean' ? boolean : string;
type ScalarType<S> = S extends `${infer K}?` ? KindType<K> | null : KindType<S>;
type FieldType<S> = S extends {
    readonly table: infer R;
} ? Array<{
    -readonly [P in keyof R]: ScalarType<R[P]>;
}> : ScalarType<S>;
/** Тип записи по описанию полей: поля из `versioned` — необязательные */
export type FieldsOf<S extends EntitySpec, V extends PropertyKey = never> = {
    -readonly [P in Exclude<keyof S, V>]: FieldType<S[P]>;
} & {
    -readonly [P in Extract<keyof S, V>]?: FieldType<S[P]>;
};
/** Описание сущности: имя в OData, поля, поля «не во всех релизах»; `F` — тип записи */
export type OnecEntity<F> = {
    readonly name: string;
    readonly spec: EntitySpec;
    readonly versioned: ReadonlySet<string>;
    /** Только для вывода типа — во время работы его нет */
    readonly __fields?: F;
};
/** Тип записи сущности: `Fields<typeof SaleDoc>` */
export type Fields<E> = E extends OnecEntity<infer F> ? F : never;
export declare function entity<const S extends EntitySpec, const V extends Extract<keyof S, string> = never>(name: string, spec: S, opts?: {
    versioned?: readonly V[];
}): OnecEntity<FieldsOf<S, V>>;
/** Та же сущность с дополнительными полями — реквизиты своей базы, расширения */
export declare function extend<F, const S extends EntitySpec, const V extends Extract<keyof S, string> = never>(base: OnecEntity<F>, spec: S, opts?: {
    versioned?: readonly V[];
}): OnecEntity<F & FieldsOf<S, V>>;
/** Расхождение контракта с базой */
export type ContractIssue = {
    readonly entity: string;
    /** `Товары/Количество` — поле строки табличной части */
    readonly field?: string;
    readonly problem: 'no-entity' | 'no-field' | 'type';
    /** Поле из `versioned`: в этом релизе его может не быть — не ошибка */
    readonly versioned: boolean;
    readonly expected?: string;
    readonly actual?: string;
};
/**
 * Сверка контракта с базой: какие поля отсутствуют и где не совпал тип.
 * Виртуальные таблицы (`…/Balance`) в `$metadata` не описаны — у них
 * проверяется только наличие регистра.
 */
export declare function checkEntity(meta: OdataMetadata, e: OnecEntity<unknown>): ContractIssue[];
/** Сверка набора контрактов: только настоящие расхождения (без отсутствующих `versioned`) */
export declare function checkEntities(meta: OdataMetadata, entities: Iterable<OnecEntity<unknown>>): ContractIssue[];
export {};
