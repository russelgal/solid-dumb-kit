/**
 * Схема базы из `$metadata` — правда о том, какие сущности и поля есть
 * в ЭТОЙ публикации 1С.
 *
 * Зачем: состав полей у одной и той же конфигурации расходится между релизами
 * (УТ 11.5.17 и 11.5.27 — разные наборы реквизитов у тех же документов), а
 * состав интерфейса OData каждая база включает свой. Номер версии
 * конфигурации через OData не узнать вовсе, поэтому опираемся не на него,
 * а на метаданные: они описывают ровно ту базу, в которую идёт запрос.
 *
 * Разбор без DOM (в Node его нет) и без зависимостей: 1С отдаёт EDMX
 * предсказуемой формы, только атрибуты у неё разбиты по строкам.
 */
/** Свойство сущности или строки табличной части */
export type OdataProperty = {
    readonly name: string;
    /** `Edm.String`, `Edm.Guid`, … или `Collection(StandardODATA.…_RowType)` у табличной части */
    readonly type: string;
    readonly nullable: boolean;
};
/** Тип сущности: поля, навигационные свойства (для `$expand`) */
export type OdataEntityType = {
    readonly name: string;
    readonly fields: ReadonlyMap<string, OdataProperty>;
    readonly navigation: ReadonlySet<string>;
};
export declare class OdataMetadata {
    /** Наборы (`EntitySet`): имя набора → имя типа */
    private readonly sets;
    /** Типы сущностей и строк табличных частей */
    private readonly types;
    constructor(xml: string);
    /** Имена всех наборов публикации — что включено в состав интерфейса OData */
    entitySets(): string[];
    /**
     * Есть ли набор в публикации. Виртуальная таблица (`…/Balance`,
     * `…/SliceLast`) в `$metadata` не описана — проверяется её регистр.
     */
    has(entitySet: string): boolean;
    /** Тип набора (поля и навигация) или `undefined`, если набор не опубликован */
    entity(entitySet: string): OdataEntityType | undefined;
    /** Поле набора */
    field(entitySet: string, field: string): OdataProperty | undefined;
    /** Поля строки табличной части `table` (`Товары`) или `undefined`, если её нет */
    rowFields(entitySet: string, table: string): ReadonlyMap<string, OdataProperty> | undefined;
}
/** Набор, на котором стоит виртуальная таблица: `AccumulationRegister_X/Balance` → `AccumulationRegister_X` */
export declare function baseSet(entitySet: string): string;
/** Разбор `$metadata` */
export declare function parseMetadata(xml: string): OdataMetadata;
