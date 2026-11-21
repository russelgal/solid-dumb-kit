/**
 * Клиент стандартного интерфейса OData 1С (`standard.odata`).
 *
 * Framework-free и универсальный (браузер и Node 18+): fetch, TextEncoder,
 * без зависимостей. Инкапсулирует известные капризы 1С:
 * - `$format=application/json;odata=nometadata` в каждом запросе — иначе в
 *   ответе светится внутренний адрес сервера 1С (Accept 1С игнорирует).
 * - Пробелы в параметрах кодируются как `%20` — с `+` 1С МОЛЧА игнорирует
 *   `$filter` (поэтому не URLSearchParams).
 * - `$filter`/`$orderby` по полям могут быть запрещены правами роли
 *   («Операция не разрешена в предложении "ГДЕ"») — для хронологических
 *   списков есть `tailPage()` (листание с конца через `$skip`).
 * - Точечное чтение `Entity(guid'...')` работает даже когда `$filter` запрещён.
 * - Ошибки 1С приходят как `odata.error` (иногда с BOM), а отказ платформы
 *   до OData (вход, лицензия, другая версия платформы) — исключением
 *   `#exception` с вложенными причинами; разбирается и то и другое.
 * - Запись не идёт по переадресации: после 301 браузер и Node превращают
 *   `POST` в `GET`, и «успех» приходит без записи.
 */
import { type OdataMetadata } from './metadata';
export type OdataClientOptions = {
    /** Базовый URL: прямой `https://host/base/odata/standard.odata` или прокси `/odata` */
    baseUrl: string;
    /** Логин 1С (Basic). Либо передайте готовый token. */
    login?: string;
    password?: string;
    /** Готовый base64(login:password) — если логин/пароль не хранится */
    token?: string;
    /** Свой fetch (например, с логированием или ретраями) */
    fetch?: typeof fetch;
    /** Таймаут запроса, мс (по умолчанию 30000). Защита от зависших запросов 1С. */
    timeoutMs?: number;
};
export type OdataListResponse<T> = {
    value: T[];
    'odata.count'?: string;
};
/** Параметры запроса: `$select`, `$filter`, `$top`… */
export type OdataParams = Record<string, string | number>;
export declare class OdataError extends Error {
    readonly status?: number | undefined;
    constructor(message: string, status?: number | undefined);
}
/** base64 c поддержкой UTF-8 (кириллица в логинах 1С), работает в браузере и Node */
export declare function toBase64(s: string): string;
/** Экранирование строки для `$filter`: апостроф удваивается */
export declare function odataString(s: string): string;
/**
 * Текст ошибки из тела ответа 1С (BOM учитывается).
 *
 * `odata.error` — отказ самого OData; к «сущность не найдена» дописывается
 * подсказка: чаще всего объект просто не включён в состав интерфейса.
 * `#exception` — отказ платформы до OData; берётся САМАЯ ВНУТРЕННЯЯ причина:
 * снаружи бывает «Неверно указан пользователь или пароль», а внутри —
 * «Вход заблокирован до …» при верном пароле.
 */
export declare function parseODataError(text: string): string | null;
/** Ресурс записи по ключу: `Document_…(guid'…')` */
export declare function byKey(entitySet: string, refKey: string): string;
type RequestInit1C = {
    method?: string;
    body?: unknown;
    /** Без `$format`: `$metadata` (XML) и действия документа (`/Post`) */
    noFormat?: boolean;
};
export declare class OdataClient {
    private readonly baseUrl;
    private readonly token;
    private readonly fetchFn;
    private readonly timeoutMs;
    private schema?;
    constructor(opts: OdataClientOptions);
    /** Сборка URL: параметры кодируются вручную (`%20`, не `+`) */
    url(resource: string, params?: OdataParams, opts?: {
        noFormat?: boolean;
    }): string;
    /** Запрос с телом ответа текстом: ошибки 1С уже разобраны */
    private send;
    /** Рабочая лошадка: любой метод, при желании JSON-тело; ответ — разобранный JSON */
    request<T>(resource: string, params?: OdataParams, init?: RequestInit1C): Promise<T>;
    /** GET сущности/набора */
    get<T = Record<string, unknown>>(resource: string, params?: OdataParams): Promise<T>;
    /** GET набора → массив `value` */
    list<T = Record<string, unknown>>(resource: string, params?: OdataParams): Promise<T[]>;
    /**
     * Точечное чтение по ключу: `Entity(guid'...')` — работает даже при запрете
     * `$filter`. Третий аргумент — строка `$select` или параметры целиком.
     */
    one<T = Record<string, unknown>>(entity: string, refKey: string, params?: string | OdataParams): Promise<T>;
    /** Создание записи или документа: `POST` в набор → `201` с созданным объектом */
    post<T = Record<string, unknown>>(entitySet: string, body: unknown): Promise<T>;
    /** Изменение реквизитов: `PATCH` по ресурсу (`byKey(…)` или ключ записи регистра) */
    patch<T = Record<string, unknown>>(resource: string, body: unknown): Promise<T>;
    /**
     * Удаление записи — `204` без тела. У документов и справочников роль
     * обмена обычно права на удаление не имеет (1С отвечает «Не удалось
     * записать: Реестр документов»): им — {@link markDeleted}.
     */
    del(resource: string): Promise<void>;
    /** Действие объекта (`/Post`, `/Unpost`) — без `$format`, как его ждёт 1С */
    action<T = void>(resource: string, params?: OdataParams): Promise<T>;
    /**
     * Провести документ. По умолчанию — НЕ оперативно
     * (`PostingModeOperational=false`): документ задним числом в оперативном
     * режиме 1С не проведёт. После проведения стоит перечитать `Posted`:
     * записанный документ 1С может и не провести.
     */
    postDocument(entitySet: string, refKey: string, opts?: {
        operational?: boolean;
    }): Promise<void>;
    /** Отменить проведение документа */
    unpostDocument(entitySet: string, refKey: string): Promise<void>;
    /** Пометить на удаление (или снять пометку) — то, что 1С делает вместо удаления */
    markDeleted<T = Record<string, unknown>>(entitySet: string, refKey: string, mark?: boolean): Promise<T>;
    /**
     * Схема публикации из `$metadata` — один запрос на клиент, дальше из кеша.
     * Сорвался запрос — кеш сбрасывается, следующий вызов спросит заново.
     */
    metadata(): Promise<OdataMetadata>;
    /** Точное число записей набора (опционально — с `$filter`) */
    count(resource: string, filter?: string): Promise<number>;
    /**
     * Страница «свежие сверху» хронологического набора, когда `$orderby`
     * игнорируется/запрещён: читаем кусок с конца через `$skip` и разворачиваем.
     * `filter` (опционально) применяется и к count, и к странице — поиск
     * с пагинацией поверх того же приёма.
     */
    tailPage<T = Record<string, unknown>>(resource: string, opts: {
        page: number;
        pageSize: number;
        select?: string;
        filter?: string;
    }): Promise<{
        rows: T[];
        total: number;
    }>;
}
export declare function createOdataClient(opts: OdataClientOptions): OdataClient;
export {};
