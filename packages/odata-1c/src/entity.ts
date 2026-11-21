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
import type { OdataMetadata } from './metadata'
import { baseSet } from './metadata'

export type FieldKind = 'guid' | 'string' | 'date' | 'number' | 'boolean' | 'binary'
export type ScalarSpec = FieldKind | `${FieldKind}?`
export type TableSpec = { readonly table: Readonly<Record<string, ScalarSpec>> }
export type FieldSpec = ScalarSpec | TableSpec
export type EntitySpec = Readonly<Record<string, FieldSpec>>

/** Табличная часть: поля одной строки */
export const table = <const R extends Record<string, ScalarSpec>>(row: R): { readonly table: R } => ({ table: row })

type KindType<K> = K extends 'number' ? number : K extends 'boolean' ? boolean : string
type ScalarType<S> = S extends `${infer K}?` ? KindType<K> | null : KindType<S>
type FieldType<S> = S extends { readonly table: infer R } ? Array<{ -readonly [P in keyof R]: ScalarType<R[P]> }> : ScalarType<S>

/** Тип записи по описанию полей: поля из `versioned` — необязательные */
export type FieldsOf<S extends EntitySpec, V extends PropertyKey = never> = {
  -readonly [P in Exclude<keyof S, V>]: FieldType<S[P]>
} & {
  -readonly [P in Extract<keyof S, V>]?: FieldType<S[P]>
}

/** Описание сущности: имя в OData, поля, поля «не во всех релизах»; `F` — тип записи */
export type OnecEntity<F> = {
  readonly name: string
  readonly spec: EntitySpec
  readonly versioned: ReadonlySet<string>
  /** Только для вывода типа — во время работы его нет */
  readonly __fields?: F
}

/** Тип записи сущности: `Fields<typeof SaleDoc>` */
export type Fields<E> = E extends OnecEntity<infer F> ? F : never

export function entity<const S extends EntitySpec, const V extends Extract<keyof S, string> = never>(
  name: string,
  spec: S,
  opts: { versioned?: readonly V[] } = {},
): OnecEntity<FieldsOf<S, V>> {
  return { name, spec, versioned: new Set(opts.versioned ?? []) }
}

/** Та же сущность с дополнительными полями — реквизиты своей базы, расширения */
export function extend<F, const S extends EntitySpec, const V extends Extract<keyof S, string> = never>(
  base: OnecEntity<F>,
  spec: S,
  opts: { versioned?: readonly V[] } = {},
): OnecEntity<F & FieldsOf<S, V>> {
  return {
    name: base.name,
    spec: { ...base.spec, ...spec },
    versioned: new Set([...base.versioned, ...(opts.versioned ?? [])]),
  }
}

/** Какие типы `Edm.*` допустимы для вида поля */
const EDM: Record<FieldKind, readonly string[]> = {
  guid: ['Edm.Guid'],
  string: ['Edm.String'],
  date: ['Edm.DateTime'],
  number: ['Edm.Double', 'Edm.Decimal', 'Edm.Int16', 'Edm.Int32', 'Edm.Int64'],
  boolean: ['Edm.Boolean'],
  binary: ['Edm.Binary', 'Edm.Stream', 'Edm.String'],
}

const kindOf = (s: ScalarSpec): FieldKind => s.replace('?', '') as FieldKind

/** Расхождение контракта с базой */
export type ContractIssue = {
  readonly entity: string
  /** `Товары/Количество` — поле строки табличной части */
  readonly field?: string
  readonly problem: 'no-entity' | 'no-field' | 'type'
  /** Поле из `versioned`: в этом релизе его может не быть — не ошибка */
  readonly versioned: boolean
  readonly expected?: string
  readonly actual?: string
}

/**
 * Поле набора с учётом регистров: `Period` и измерения записи регистра лежат
 * в плоском `…_RecordType`, а не в самом наборе.
 */
function lookup(meta: OdataMetadata, set: string, field: string) {
  return meta.field(set, field) ?? meta.field(`${set}_RecordType`, field)
}

/**
 * Сверка контракта с базой: какие поля отсутствуют и где не совпал тип.
 * Виртуальные таблицы (`…/Balance`) в `$metadata` не описаны — у них
 * проверяется только наличие регистра.
 */
export function checkEntity(meta: OdataMetadata, e: OnecEntity<unknown>): ContractIssue[] {
  if (!meta.has(e.name)) return [{ entity: e.name, problem: 'no-entity', versioned: false }]
  if (baseSet(e.name) !== e.name) return []

  const issues: ContractIssue[] = []
  for (const [name, spec] of Object.entries(e.spec)) {
    const versioned = e.versioned.has(name)
    const prop = lookup(meta, e.name, name)
    if (!prop) {
      issues.push({ entity: e.name, field: name, problem: 'no-field', versioned })
      continue
    }
    if (typeof spec !== 'string') {
      const row = meta.rowFields(e.name, name) ?? meta.rowFields(`${e.name}_RecordType`, name)
      if (!row) {
        issues.push({ entity: e.name, field: name, problem: 'type', versioned, expected: 'табличная часть', actual: prop.type })
        continue
      }
      for (const [col, colSpec] of Object.entries(spec.table)) {
        const p = row.get(col)
        if (!p) issues.push({ entity: e.name, field: `${name}/${col}`, problem: 'no-field', versioned })
        else if (!EDM[kindOf(colSpec)].includes(p.type))
          issues.push({ entity: e.name, field: `${name}/${col}`, problem: 'type', versioned, expected: kindOf(colSpec), actual: p.type })
      }
      continue
    }
    if (!EDM[kindOf(spec)].includes(prop.type))
      issues.push({ entity: e.name, field: name, problem: 'type', versioned, expected: kindOf(spec), actual: prop.type })
  }
  return issues
}

/** Сверка набора контрактов: только настоящие расхождения (без отсутствующих `versioned`) */
export function checkEntities(meta: OdataMetadata, entities: Iterable<OnecEntity<unknown>>): ContractIssue[] {
  const out: ContractIssue[] = []
  for (const e of entities) for (const i of checkEntity(meta, e)) if (!(i.versioned && i.problem === 'no-field')) out.push(i)
  return out
}
