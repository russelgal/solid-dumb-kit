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
import { OdataClient, OdataError, byKey, type OdataParams } from './odataClient'
import { baseSet, type OdataMetadata } from './metadata'
import type { OnecEntity } from './entity'

/** Ключи полей сущности */
type Keys<F> = Extract<keyof F, string>

/** Корень пути `Товары/Количество` → `Товары` */
type PathRoot<S extends string> = S extends `${infer R}/${string}` ? R : never

/** Тело записи: любые поля, строки табличных частей — тоже частично */
export type Body<F> = { [K in keyof F]?: NonNullable<F[K]> extends Array<infer R> ? Array<Partial<R>> : F[K] }

/** Дата/время для 1С */
export type OdataDateValue = string | Date

const pad = (n: number, w = 2) => String(n).padStart(w, '0')

/**
 * Дата в формате, который понимает 1С: `datetime'2026-04-01T00:00:00'`.
 *
 * 1С хранит время БЕЗ зоны — как на часах базы. Строка (`2026-04-01` или
 * `2026-04-01T10:30`) уходит как есть; `Date` берётся по ЛОКАЛЬНЫМ часам,
 * а не через `toISOString` — тот перевёл бы в UTC, и граница периода
 * съехала бы на смещение зоны.
 */
export function odataDate(value: OdataDateValue): string {
  if (typeof value === 'string') {
    const m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})(:\d{2})?)?/.exec(value)
    if (!m) throw new OdataError(`Не дата: «${value}»`)
    return `datetime'${m[1]}T${m[2] ?? '00:00'}${m[3] ?? ':00'}'`
  }
  const d = value
  return `datetime'${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}'`
}

/** Полуинтервал [from, to) по полю даты */
export function between<F>(field: Keys<F>, from: OdataDateValue, to: OdataDateValue): string {
  return `${field} ge ${odataDate(from)} and ${field} lt ${odataDate(to)}`
}

/** Равенство ссылке: `Ref_Key eq guid'…'` */
export function eqGuid<F>(field: Keys<F>, guid: string): string {
  return `${field} eq guid'${guid}'`
}

/** Любая из ссылок: `A eq guid'…' or A eq guid'…'` */
export function anyGuid<F>(field: Keys<F>, guids: string[]): string {
  return guids.map((g) => eqGuid<F>(field, g)).join(' or ')
}

/** Строковое равенство с экранированием апострофа */
export function eqText<F>(field: Keys<F>, value: string): string {
  return `${field} eq '${value.replace(/'/g, "''")}'`
}

/** Любое из значений строкового поля */
export function anyText<F>(field: Keys<F>, values: string[]): string {
  return values.map((v) => eqText<F>(field, v)).join(' or ')
}

/** Регистратор записи регистра: 1С требует `cast` с именем документа */
export function eqRecorder(guid: string, docEntity: OnecEntity<unknown>): string {
  return `Recorder eq cast(guid'${guid}', '${docEntity.name}')`
}

/**
 * Объединение условий. Скобки — только когда условий больше одного: `or`
 * внутри `and` иначе разъедется, а у единственного условия они лишь
 * удлиняют URL.
 */
export function all(...exprs: Array<string | undefined>): string {
  const parts = exprs.filter((e): e is string => !!e)
  return parts.length > 1 ? parts.map((e) => `(${e})`).join(' and ') : (parts[0] ?? '')
}

/**
 * Нарезка списка ключей на пачки, влезающие в URL. Веб-сервер перед 1С
 * отвечает `414` примерно с 8000 символов, а кириллица в именах сущностей
 * кодируется шестью символами на букву: 30 связок `Recorder eq cast(...)` —
 * уже около 6900 символов.
 */
export function chunkForUrl<T>(items: T[], size = 25): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

/** Плоская сущность записей регистра: `Period`, `Recorder` и измерения — наверху */
export const recordTypeOf = (e: OnecEntity<unknown>) => `${e.name}_RecordType`

/** Тип регистратора в записи регистра приходит как `StandardODATA.<имя сущности>` */
export const recorderType = (e: OnecEntity<unknown>) => `StandardODATA.${e.name}`

const missingEntity = (set: string) =>
  new OdataError(
    `«${set}» не включён в состав интерфейса OData этой базы — добавьте его в 1С (Администрирование → Синхронизация данных → Настройка стандартного интерфейса OData)`,
    404,
  )

const missingField = (set: string, field: string) =>
  new OdataError(
    `В этой базе у «${set}» нет поля «${field}». Если поле есть не во всех релизах конфигурации — отметьте его в контракте как versioned; иначе сверьте контракт с $metadata (checkEntity)`,
  )

/** Выбранные поля, которые есть в базе: отсутствующие `versioned` отбрасываются */
function fitFields(meta: OdataMetadata, e: OnecEntity<unknown>, set: string, fields: string[]): string[] {
  if (!meta.has(set)) throw missingEntity(set)
  if (baseSet(set) !== set) return fields
  const type = meta.entity(set)
  return fields.filter((f) => {
    const root = f.split('/')[0]!
    if (type?.fields.has(root) || type?.navigation.has(root)) return true
    if (e.versioned.has(root)) return false
    throw missingField(set, root)
  })
}

/** Тело записи под базу: отсутствующие `versioned` — долой, прочие отсутствующие — ошибка */
function fitBody(meta: OdataMetadata, e: OnecEntity<unknown>, set: string, body: object): Record<string, unknown> {
  if (!meta.has(set)) throw missingEntity(set)
  const type = meta.entity(set)
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(body)) {
    if (!type?.fields.has(key)) {
      if (e.versioned.has(key)) continue
      throw missingField(set, key)
    }
    const row = Array.isArray(value) ? meta.rowFields(set, key) : undefined
    if (row)
      for (const line of value as object[])
        for (const col of Object.keys(line)) if (!row.has(col)) throw missingField(set, `${key}/${col}`)
    out[key] = value
  }
  return out
}

/**
 * Номера строк табличных частей: строку без `LineNumber` 1С не принимает —
 * POST и PATCH падают 500 «внутренняя ошибка OData сервиса» без подробностей
 * (УТ 11.5, 22.11.2026). Строка со своим номером остаётся как есть.
 */
function numberLines(body: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(body).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.map((line: object, i) => ('LineNumber' in line ? line : { LineNumber: String(i + 1), ...line })) : value,
    ]),
  )
}

/** Параметры запроса, накопленные цепочкой */
type QueryParams = {
  select?: string[]
  /** Поля вложенных объектов: `Номенклатура/Description` (только с `expand`) */
  paths?: string[]
  expand?: string[]
  filter?: string[]
  orderby?: string
  top?: number
  skip?: number
}

type QueryContext = {
  client: () => OdataClient
  metadata: boolean
}

/** Запрос к сущности: поля берутся из контракта, результат типизирован по ним */
export class OnecQuery<F, K extends Keys<F> = Keys<F>> {
  constructor(
    private readonly ctx: QueryContext,
    private readonly entity: OnecEntity<F>,
    private readonly params: QueryParams,
    /** имя набора можно переопределить — например на `…_RecordType` */
    private readonly nameOverride?: string,
  ) {}

  private get name(): string {
    return this.nameOverride ?? this.entity.name
  }

  private next<S extends Keys<F> = K>(params: QueryParams, name = this.nameOverride): OnecQuery<F, S> {
    return new OnecQuery<F, S>(this.ctx, this.entity, params, name)
  }

  /** Плоская форма записей регистра: `Period`/`Recorder`/измерения наверху */
  records(): OnecQuery<F, K> {
    return this.next(this.params, recordTypeOf(this.entity))
  }

  /** Выбор полей. Имя, которого нет в контракте, не пройдёт проверку типов. */
  select<S extends Keys<F>>(...fields: S[]): OnecQuery<F, S> {
    return this.next<S>({ ...this.params, select: fields })
  }

  /**
   * Развернуть навигационное свойство: карточка товара приезжает вместе
   * с записью, а не отдельным запросом. Вложенные поля выбираются через
   * {@link path} — иначе 1С отдаст всю карточку.
   */
  expand(...props: string[]): OnecQuery<F, K> {
    return this.next({ ...this.params, expand: [...(this.params.expand ?? []), ...props] })
  }

  /**
   * Поля вложенного объекта или табличной части: `path('Номенклатура/Description')`,
   * `path('Товары/Количество')`. Корень-поле контракта (табличная часть)
   * попадает в тип результата целиком; навигационные свойства тип не меняют —
   * их описывает вызывающий.
   */
  path<P extends string>(...fields: P[]): OnecQuery<F, K | Extract<PathRoot<P>, Keys<F>>> {
    return this.next<K | Extract<PathRoot<P>, Keys<F>>>({ ...this.params, paths: [...(this.params.paths ?? []), ...fields] })
  }

  /** Условия объединяются через `and` со скобками */
  where(...exprs: Array<string | undefined>): OnecQuery<F, K> {
    return this.next({ ...this.params, filter: [...(this.params.filter ?? []), ...exprs.filter((e): e is string => !!e)] })
  }

  /**
   * Сортировка на сервере. Роль бывает урезана так, что `$orderby` запрещён
   * («Операция не разрешена в предложении ГДЕ») или молча игнорируется:
   * для хронологии есть `tailPage` у клиента.
   */
  orderby(expr: string): OnecQuery<F, K> {
    return this.next({ ...this.params, orderby: expr })
  }

  top(n: number): OnecQuery<F, K> {
    return this.next({ ...this.params, top: n })
  }

  skip(n: number): OnecQuery<F, K> {
    return this.next({ ...this.params, skip: n })
  }

  private async odataParams(): Promise<OdataParams> {
    let select = [...(this.params.select ?? []), ...(this.params.paths ?? [])]
    if (this.ctx.metadata && select.length) {
      const fitted = fitFields(await this.ctx.client().metadata(), this.entity, this.name, select)
      if (fitted.length) select = fitted
    } else if (this.ctx.metadata) {
      if (!(await this.ctx.client().metadata()).has(this.name)) throw missingEntity(this.name)
    }
    const p: OdataParams = {}
    if (select.length) p.$select = select.join(',')
    if (this.params.expand?.length) p.$expand = this.params.expand.join(',')
    if (this.params.filter?.length) p.$filter = all(...this.params.filter)
    if (this.params.orderby) p.$orderby = this.params.orderby
    if (this.params.top != null) p.$top = this.params.top
    if (this.params.skip != null) p.$skip = this.params.skip
    return p
  }

  private async body(body: Body<F>): Promise<Record<string, unknown>> {
    const numbered = numberLines(body)
    return this.ctx.metadata ? fitBody(await this.ctx.client().metadata(), this.entity, this.name, numbered) : numbered
  }

  /** Список записей */
  async list<R = Pick<F, K>>(): Promise<R[]> {
    return this.ctx.client().list<R>(this.name, await this.odataParams())
  }

  /** Первая запись под фильтром (или `null`): `$top=1` ставится сам */
  async first<R = Pick<F, K>>(): Promise<R | null> {
    const rows = await this.ctx.client().list<R>(this.name, { ...(await this.odataParams()), $top: 1 })
    return rows[0] ?? null
  }

  /** Точечное чтение по ссылке — работает даже там, где `$filter` запрещён ролью */
  async one<R = Pick<F, K>>(refKey: string): Promise<R> {
    const { $filter, $top, $skip, $orderby, ...p } = await this.odataParams()
    return this.ctx.client().one<R>(this.name, refKey, p)
  }

  /** Точное количество записей под фильтром */
  async count(): Promise<number> {
    if (this.ctx.metadata && !(await this.ctx.client().metadata()).has(this.name)) throw missingEntity(this.name)
    const filter = this.params.filter?.length ? all(...this.params.filter) : undefined
    return this.ctx.client().count(this.name, filter)
  }

  /** Ресурс сущности — для своих запросов и действий 1С */
  resource(key?: string): string {
    return key ? byKey(this.name, key) : this.name
  }

  /** Создать документ или элемент: 1С возвращает созданный объект целиком */
  async create(body: Body<F>): Promise<F> {
    return this.ctx.client().post<F>(this.name, await this.body(body))
  }

  /** Изменить реквизиты по ссылке; табличная часть в теле заменяется целиком */
  async update(refKey: string, body: Body<F>): Promise<F> {
    return this.ctx.client().patch<F>(byKey(this.name, refKey), await this.body(body))
  }

  /** Провести документ (по умолчанию не оперативно) */
  post(refKey: string, opts?: { operational?: boolean }): Promise<void> {
    return this.ctx.client().postDocument(this.name, refKey, opts)
  }

  /** Отменить проведение */
  unpost(refKey: string): Promise<void> {
    return this.ctx.client().unpostDocument(this.name, refKey)
  }

  /** Пометить на удаление (или снять пометку) */
  markDeleted(refKey: string, mark = true): Promise<F> {
    return this.ctx.client().markDeleted<F>(this.name, refKey, mark)
  }
}

/**
 * Привязка слоя к клиенту приложения. Клиент — сам объект или функция
 * (ленивое создание, клиент на запрос).
 */
export function createQuery(client: OdataClient | (() => OdataClient), opts: { metadata?: boolean } = {}) {
  const ctx: QueryContext = {
    client: typeof client === 'function' ? client : () => client,
    metadata: !!opts.metadata,
  }
  return <F,>(entity: OnecEntity<F>) => new OnecQuery<F>(ctx, entity, {})
}
