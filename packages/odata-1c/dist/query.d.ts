/**
 * Слой запросов поверх контрактов (`entity.ts`).
 *
 * Клиент-независим: приложение отдаёт свой `OdataClient` один раз через
 * `createQuery`, дальше пользуется коротким `from(...)`:
 *
 *   const from = createQuery(client, { metadata: true })
 *   const docs = await from(SaleDoc)
 *     .select('Ref_Key', 'Date', 'Posted', 'Товары')
 *     .where(between('Date', '2026-04-01', '2026-05-01'))
 *     .list()                       // → Pick<Fields<typeof SaleDoc>, …>[]
 *
 * Поля выбираются из контракта (опечатка — ошибка сборки), фильтры
 * собираются хелперами, результат типизирован по выбранным полям.
 *
 * `metadata: true` — сверка с базой перед каждым запросом (сама схема
 * качается один раз на клиент): поле из `versioned`, которого в этом
 * релизе нет, молча не просится и не пишется; любое другое отсутствующее
 * поле — ошибка с именем поля, а не `undefined` в расчётах и не запись,
 * потерявшая реквизит.
 */
import { OdataClient } from './odataClient';
import type { OnecEntity } from './entity';
/** Ключи полей сущности */
type Keys<F> = Extract<keyof F, string>;
/** Корень пути `Товары/Количество` → `Товары` */
type PathRoot<S extends string> = S extends `${infer R}/${string}` ? R : never;
/** Тело записи: любые поля, строки табличных частей — тоже частично */
export type Body<F> = {
    [K in keyof F]?: NonNullable<F[K]> extends Array<infer R> ? Array<Partial<R>> : F[K];
};
/** Дата/время для 1С */
export type OdataDateValue = string | Date;
/**
 * Дата в формате, который понимает 1С: `datetime'2026-04-01T00:00:00'`.
 *
 * 1С хранит время БЕЗ зоны — как на часах базы. Строка (`2026-04-01` или
 * `2026-04-01T10:30`) уходит как есть; `Date` берётся по ЛОКАЛЬНЫМ часам,
 * а не через `toISOString` — тот перевёл бы в UTC, и граница периода
 * съехала бы на смещение зоны.
 */
export declare function odataDate(value: OdataDateValue): string;
/** Полуинтервал [from, to) по полю даты */
export declare function between<F>(field: Keys<F>, from: OdataDateValue, to: OdataDateValue): string;
/** Равенство ссылке: `Ref_Key eq guid'…'` */
export declare function eqGuid<F>(field: Keys<F>, guid: string): string;
/** Любая из ссылок: `A eq guid'…' or A eq guid'…'` */
export declare function anyGuid<F>(field: Keys<F>, guids: string[]): string;
/** Строковое равенство с экранированием апострофа */
export declare function eqText<F>(field: Keys<F>, value: string): string;
/** Любое из значений строкового поля */
export declare function anyText<F>(field: Keys<F>, values: string[]): string;
/** Регистратор записи регистра: 1С требует `cast` с именем документа */
export declare function eqRecorder(guid: string, docEntity: OnecEntity<unknown>): string;
/**
 * Объединение условий. Скобки — только когда условий больше одного: `or`
 * внутри `and` иначе разъедется, а у единственного условия они лишь
 * удлиняют URL.
 */
export declare function all(...exprs: Array<string | undefined>): string;
/**
 * Нарезка списка ключей на пачки, влезающие в URL. Веб-сервер перед 1С
 * отвечает `414` примерно с 8000 символов, а кириллица в именах сущностей
 * кодируется шестью символами на букву: 30 связок `Recorder eq cast(...)` —
 * уже около 6900 символов.
 */
export declare function chunkForUrl<T>(items: T[], size?: number): T[][];
/** Плоская сущность записей регистра: `Period`, `Recorder` и измерения — наверху */
export declare const recordTypeOf: (e: OnecEntity<unknown>) => string;
/** Тип регистратора в записи регистра приходит как `StandardODATA.<имя сущности>` */
export declare const recorderType: (e: OnecEntity<unknown>) => string;
/** Параметры запроса, накопленные цепочкой */
type QueryParams = {
    select?: string[];
    /** Поля вложенных объектов: `Номенклатура/Description` (только с `expand`) */
    paths?: string[];
    expand?: string[];
    filter?: string[];
    orderby?: string;
    top?: number;
    skip?: number;
};
type QueryContext = {
    client: () => OdataClient;
    metadata: boolean;
};
/** Запрос к сущности: поля берутся из контракта, результат типизирован по ним */
export declare class OnecQuery<F, K extends Keys<F> = Keys<F>> {
    private readonly ctx;
    private readonly entity;
    private readonly params;
    /** имя набора можно переопределить — например на `…_RecordType` */
    private readonly nameOverride?;
    constructor(ctx: QueryContext, entity: OnecEntity<F>, params: QueryParams, 
    /** имя набора можно переопределить — например на `…_RecordType` */
    nameOverride?: string | undefined);
    private get name();
    private next;
    /** Плоская форма записей регистра: `Period`/`Recorder`/измерения наверху */
    records(): OnecQuery<F, K>;
    /** Выбор полей. Имя, которого нет в контракте, не пройдёт проверку типов. */
    select<S extends Keys<F>>(...fields: S[]): OnecQuery<F, S>;
    /**
     * Развернуть навигационное свойство: карточка товара приезжает вместе
     * с записью, а не отдельным запросом. Вложенные поля выбираются через
     * {@link path} — иначе 1С отдаст всю карточку.
     */
    expand(...props: string[]): OnecQuery<F, K>;
    /**
     * Поля вложенного объекта или табличной части: `path('Номенклатура/Description')`,
     * `path('Товары/Количество')`. Корень-поле контракта (табличная часть)
     * попадает в тип результата целиком; навигационные свойства тип не меняют —
     * их описывает вызывающий.
     */
    path<P extends string>(...fields: P[]): OnecQuery<F, K | Extract<PathRoot<P>, Keys<F>>>;
    /** Условия объединяются через `and` со скобками */
    where(...exprs: Array<string | undefined>): OnecQuery<F, K>;
    /**
     * Сортировка на сервере. Роль бывает урезана так, что `$orderby` запрещён
     * («Операция не разрешена в предложении ГДЕ») или молча игнорируется:
     * для хронологии есть `tailPage` у клиента.
     */
    orderby(expr: string): OnecQuery<F, K>;
    top(n: number): OnecQuery<F, K>;
    skip(n: number): OnecQuery<F, K>;
    private odataParams;
    private body;
    /** Список записей */
    list<R = Pick<F, K>>(): Promise<R[]>;
    /** Первая запись под фильтром (или `null`): `$top=1` ставится сам */
    first<R = Pick<F, K>>(): Promise<R | null>;
    /** Точечное чтение по ссылке — работает даже там, где `$filter` запрещён ролью */
    one<R = Pick<F, K>>(refKey: string): Promise<R>;
    /** Точное количество записей под фильтром */
    count(): Promise<number>;
    /** Ресурс сущности — для своих запросов и действий 1С */
    resource(key?: string): string;
    /** Создать документ или элемент: 1С возвращает созданный объект целиком */
    create(body: Body<F>): Promise<F>;
    /** Изменить реквизиты по ссылке; табличная часть в теле заменяется целиком */
    update(refKey: string, body: Body<F>): Promise<F>;
    /** Провести документ (по умолчанию не оперативно) */
    post(refKey: string, opts?: {
        operational?: boolean;
    }): Promise<void>;
    /** Отменить проведение */
    unpost(refKey: string): Promise<void>;
    /** Пометить на удаление (или снять пометку) */
    markDeleted(refKey: string, mark?: boolean): Promise<F>;
}
/**
 * Привязка слоя к клиенту приложения. Клиент — сам объект или функция
 * (ленивое создание, клиент на запрос).
 */
export declare function createQuery(client: OdataClient | (() => OdataClient), opts?: {
    metadata?: boolean;
}): <F>(entity: OnecEntity<F>) => OnecQuery<F, Extract<keyof F, string>>;
export {};
