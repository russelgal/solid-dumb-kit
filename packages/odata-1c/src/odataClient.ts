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
import { parseMetadata, type OdataMetadata } from './metadata'

export type OdataClientOptions = {
  /** Базовый URL: прямой `https://host/base/odata/standard.odata` или прокси `/odata` */
  baseUrl: string
  /** Логин 1С (Basic). Либо передайте готовый token. */
  login?: string
  password?: string
  /** Готовый base64(login:password) — если логин/пароль не хранится */
  token?: string
  /** Свой fetch (например, с логированием или ретраями) */
  fetch?: typeof fetch
  /** Таймаут запроса, мс (по умолчанию 30000). Защита от зависших запросов 1С. */
  timeoutMs?: number
}

export type OdataListResponse<T> = {
  value: T[]
  'odata.count'?: string
}

/** Параметры запроса: `$select`, `$filter`, `$top`… */
export type OdataParams = Record<string, string | number>

export class OdataError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message)
    this.name = 'OdataError'
  }
}

const JSON_NOMETA = 'application/json;odata=nometadata'

/** base64 c поддержкой UTF-8 (кириллица в логинах 1С), работает в браузере и Node */
export function toBase64(s: string): string {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  // btoa есть в браузере и в Node 16+
  return btoa(bin)
}

/** Экранирование строки для `$filter`: апостроф удваивается */
export function odataString(s: string): string {
  return `'${s.replace(/'/g, "''")}'`
}

/**
 * Текст ошибки из тела ответа 1С (BOM учитывается).
 *
 * `odata.error` — отказ самого OData; к «сущность не найдена» дописывается
 * подсказка: чаще всего объект просто не включён в состав интерфейса.
 * `#exception` — отказ платформы до OData; берётся САМАЯ ВНУТРЕННЯЯ причина:
 * снаружи бывает «Неверно указан пользователь или пароль», а внутри —
 * «Вход заблокирован до …» при верном пароле.
 */
export function parseODataError(text: string): string | null {
  try {
    const json = JSON.parse(text.replace(/^﻿/, '')) as Record<string, unknown>
    const message = (json['odata.error'] as { message?: { value?: string } } | undefined)?.message?.value
    if (message?.includes('не найден'))
      return `${message}. Объект не включён в состав интерфейса OData — добавьте его в 1С (Администрирование → Синхронизация данных → Настройка стандартного интерфейса OData)`
    return message ?? platformErrorReason(json)
  } catch {
    return null
  }
}

function platformErrorReason(json: Record<string, unknown>): string | null {
  const deepest = deepestDescr(json.exception)
  return deepest ? `1С: ${deepest.replace(/\s*\n\s*/g, ' ')}` : null
}

function deepestDescr(node: unknown): string | null {
  if (!node || typeof node !== 'object') return null
  for (const [key, child] of Object.entries(node)) {
    if (key === 'creationStack') continue
    const inner = deepestDescr(child)
    if (inner) return inner
  }
  const descr = (node as Record<string, unknown>).descr
  return typeof descr === 'string' && descr.trim() ? descr.trim() : null
}

/** Ресурс записи по ключу: `Document_…(guid'…')` */
export function byKey(entitySet: string, refKey: string): string {
  return `${entitySet}(guid'${refKey}')`
}

type RequestInit1C = {
  method?: string
  body?: unknown
  /** Без `$format`: `$metadata` (XML) и действия документа (`/Post`) */
  noFormat?: boolean
}

export class OdataClient {
  private readonly baseUrl: string
  private readonly token: string
  private readonly fetchFn: typeof fetch
  private readonly timeoutMs: number
  private schema?: Promise<OdataMetadata>

  constructor(opts: OdataClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, '')
    this.token = opts.token ?? toBase64(`${opts.login ?? ''}:${opts.password ?? ''}`)
    this.fetchFn = opts.fetch ?? fetch
    this.timeoutMs = opts.timeoutMs ?? 30000
  }

  /** Сборка URL: параметры кодируются вручную (`%20`, не `+`) */
  url(resource: string, params: OdataParams = {}, opts: { noFormat?: boolean } = {}): string {
    const all: Record<string, string> = {
      ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
      ...(opts.noFormat ? {} : { $format: JSON_NOMETA }),
    }
    const qs = Object.entries(all)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&')
    const path = `${this.baseUrl}/${encodeURI(resource)}`
    return qs ? `${path}?${qs}` : path
  }

  /** Запрос с телом ответа текстом: ошибки 1С уже разобраны */
  private async send(resource: string, params: OdataParams, init: RequestInit1C): Promise<string> {
    const method = init.method ?? 'GET'
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs)
    let res: Response
    try {
      res = await this.fetchFn(this.url(resource, params, { noFormat: init.noFormat }), {
        method,
        headers: {
          Authorization: `Basic ${this.token}`,
          Accept: 'application/json',
          ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
        signal: ctrl.signal,
        // запись по переадресации превратилась бы в GET без записи
        redirect: method === 'GET' ? 'follow' : 'manual',
      })
    } catch (e) {
      if (ctrl.signal.aborted) throw new OdataError(`1С OData: таймаут ${this.timeoutMs}мс`)
      throw e
    } finally {
      clearTimeout(timer)
    }

    if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400))
      throw new OdataError(
        `1С ответила переадресацией на ${method} — запись не выполнена. Адрес публикации, скорее всего, отличается регистром (/ut/ и /UT/): укажите его точно`,
        res.status || undefined,
      )

    const text = await res.text()
    if (!res.ok) {
      const msg = parseODataError(text)
      if (res.status === 401) throw new OdataError('Неверный логин или пароль 1С', 401)
      throw new OdataError(msg ?? `1С OData HTTP ${res.status}: ${text.slice(0, 200)}`, res.status)
    }
    return text
  }

  /** Рабочая лошадка: любой метод, при желании JSON-тело; ответ — разобранный JSON */
  async request<T>(resource: string, params: OdataParams = {}, init: RequestInit1C = {}): Promise<T> {
    const text = await this.send(resource, params, init)
    // 204 No Content (DELETE, часть PATCH, действия документа) приходит без тела
    if (!text.trim()) return undefined as T

    const json = JSON.parse(text.replace(/^﻿/, '')) as T & Record<string, unknown>
    const err = (json as Record<string, unknown>)['odata.error'] as { message?: { value?: string } } | undefined
    if (err) throw new OdataError(err.message?.value ?? JSON.stringify(err).slice(0, 200))
    return json
  }

  /** GET сущности/набора */
  get<T = Record<string, unknown>>(resource: string, params?: OdataParams) {
    return this.request<T>(resource, params)
  }

  /** GET набора → массив `value` */
  async list<T = Record<string, unknown>>(resource: string, params?: OdataParams): Promise<T[]> {
    const resp = await this.request<OdataListResponse<T>>(resource, params)
    return resp.value ?? []
  }

  /**
   * Точечное чтение по ключу: `Entity(guid'...')` — работает даже при запрете
   * `$filter`. Третий аргумент — строка `$select` или параметры целиком.
   */
  one<T = Record<string, unknown>>(entity: string, refKey: string, params?: string | OdataParams) {
    const p = typeof params === 'string' ? { $select: params } : (params ?? {})
    return this.request<T>(byKey(entity, refKey), p)
  }

  /** Создание записи или документа: `POST` в набор → `201` с созданным объектом */
  post<T = Record<string, unknown>>(entitySet: string, body: unknown) {
    return this.request<T>(entitySet, {}, { method: 'POST', body })
  }

  /** Изменение реквизитов: `PATCH` по ресурсу (`byKey(…)` или ключ записи регистра) */
  patch<T = Record<string, unknown>>(resource: string, body: unknown) {
    return this.request<T>(resource, {}, { method: 'PATCH', body })
  }

  /**
   * Удаление записи — `204` без тела. У документов и справочников роль
   * обмена обычно права на удаление не имеет (1С отвечает «Не удалось
   * записать: Реестр документов»): им — {@link markDeleted}.
   */
  del(resource: string) {
    return this.request<void>(resource, {}, { method: 'DELETE', noFormat: true })
  }

  /** Действие объекта (`/Post`, `/Unpost`) — без `$format`, как его ждёт 1С */
  action<T = void>(resource: string, params: OdataParams = {}) {
    return this.request<T>(resource, params, { method: 'POST', noFormat: true })
  }

  /**
   * Провести документ. По умолчанию — НЕ оперативно
   * (`PostingModeOperational=false`): документ задним числом в оперативном
   * режиме 1С не проведёт. После проведения стоит перечитать `Posted`:
   * записанный документ 1С может и не провести.
   */
  postDocument(entitySet: string, refKey: string, opts: { operational?: boolean } = {}) {
    return this.action(`${byKey(entitySet, refKey)}/Post`, { PostingModeOperational: String(!!opts.operational) })
  }

  /** Отменить проведение документа */
  unpostDocument(entitySet: string, refKey: string) {
    return this.action(`${byKey(entitySet, refKey)}/Unpost`)
  }

  /** Пометить на удаление (или снять пометку) — то, что 1С делает вместо удаления */
  markDeleted<T = Record<string, unknown>>(entitySet: string, refKey: string, mark = true) {
    return this.patch<T>(byKey(entitySet, refKey), { DeletionMark: mark })
  }

  /**
   * Схема публикации из `$metadata` — один запрос на клиент, дальше из кеша.
   * Сорвался запрос — кеш сбрасывается, следующий вызов спросит заново.
   */
  metadata(): Promise<OdataMetadata> {
    this.schema ??= this.send('$metadata', {}, { noFormat: true }).then(parseMetadata, (e: unknown) => {
      this.schema = undefined
      throw e
    })
    return this.schema
  }

  /** Точное число записей набора (опционально — с `$filter`) */
  async count(resource: string, filter?: string): Promise<number> {
    const params: OdataParams = { $top: 0, $inlinecount: 'allpages', $select: 'Ref_Key' }
    if (filter) params.$filter = filter
    const resp = await this.request<OdataListResponse<unknown>>(resource, params)
    return Number(resp['odata.count']) || 0
  }

  /**
   * Страница «свежие сверху» хронологического набора, когда `$orderby`
   * игнорируется/запрещён: читаем кусок с конца через `$skip` и разворачиваем.
   * `filter` (опционально) применяется и к count, и к странице — поиск
   * с пагинацией поверх того же приёма.
   */
  async tailPage<T = Record<string, unknown>>(
    resource: string,
    opts: { page: number; pageSize: number; select?: string; filter?: string },
  ): Promise<{ rows: T[]; total: number }> {
    const total = await this.count(resource, opts.filter)
    const end = Math.max(0, total - (opts.page - 1) * opts.pageSize)
    const skip = Math.max(0, end - opts.pageSize)
    const top = end - skip
    if (top <= 0) return { rows: [], total }

    const params: OdataParams = { $skip: skip, $top: top }
    if (opts.select) params.$select = opts.select
    if (opts.filter) params.$filter = opts.filter
    const rows = await this.list<T>(resource, params)
    return { rows: rows.reverse(), total }
  }
}

export function createOdataClient(opts: OdataClientOptions): OdataClient {
  return new OdataClient(opts)
}
