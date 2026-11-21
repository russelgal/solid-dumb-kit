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
  readonly name: string
  /** `Edm.String`, `Edm.Guid`, … или `Collection(StandardODATA.…_RowType)` у табличной части */
  readonly type: string
  readonly nullable: boolean
}

/** Тип сущности: поля, навигационные свойства (для `$expand`) */
export type OdataEntityType = {
  readonly name: string
  readonly fields: ReadonlyMap<string, OdataProperty>
  readonly navigation: ReadonlySet<string>
}

const COLLECTION = /^Collection\((?:[^.()]+\.)?([^()]+)\)$/

/** XML-сущности в именах и типах — на случай, если 1С их всё-таки поставит */
const unescapeXml = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

const attr = (tag: string, name: string): string | undefined => {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag)
  return m ? unescapeXml(m[1]!) : undefined
}

export class OdataMetadata {
  /** Наборы (`EntitySet`): имя набора → имя типа */
  private readonly sets = new Map<string, string>()
  /** Типы сущностей и строк табличных частей */
  private readonly types = new Map<string, OdataEntityType>()

  constructor(xml: string) {
    const flat = xml.replace(/\s+/g, ' ')

    for (const m of flat.matchAll(/<(EntityType|ComplexType) ([^>]*?)(\/?)>(?:(.*?)<\/\1>)?/g)) {
      const name = attr(` ${m[2]}`, 'Name')
      if (!name) continue
      const body = m[4] ?? ''
      const fields = new Map<string, OdataProperty>()
      for (const p of body.matchAll(/<Property ([^>]*?)\/?>/g)) {
        const tag = ` ${p[1]}`
        const pname = attr(tag, 'Name')
        if (pname)
          fields.set(pname, { name: pname, type: attr(tag, 'Type') ?? '', nullable: attr(tag, 'Nullable') !== 'false' })
      }
      const navigation = new Set<string>()
      for (const n of body.matchAll(/<NavigationProperty ([^>]*?)\/?>/g)) {
        const nname = attr(` ${n[1]}`, 'Name')
        if (nname) navigation.add(nname)
      }
      this.types.set(name, { name, fields, navigation })
    }

    for (const m of flat.matchAll(/<EntitySet ([^>]*?)\/?>/g)) {
      const tag = ` ${m[1]}`
      const name = attr(tag, 'Name')
      const type = attr(tag, 'EntityType')
      if (name && type) this.sets.set(name, type.replace(/^[^.]+\./, ''))
    }
  }

  /** Имена всех наборов публикации — что включено в состав интерфейса OData */
  entitySets(): string[] {
    return [...this.sets.keys()]
  }

  /**
   * Есть ли набор в публикации. Виртуальная таблица (`…/Balance`,
   * `…/SliceLast`) в `$metadata` не описана — проверяется её регистр.
   */
  has(entitySet: string): boolean {
    return this.sets.has(baseSet(entitySet))
  }

  /** Тип набора (поля и навигация) или `undefined`, если набор не опубликован */
  entity(entitySet: string): OdataEntityType | undefined {
    const type = this.sets.get(entitySet)
    return type ? this.types.get(type) : undefined
  }

  /** Поле набора */
  field(entitySet: string, field: string): OdataProperty | undefined {
    return this.entity(entitySet)?.fields.get(field)
  }

  /** Поля строки табличной части `table` (`Товары`) или `undefined`, если её нет */
  rowFields(entitySet: string, table: string): ReadonlyMap<string, OdataProperty> | undefined {
    const type = this.field(entitySet, table)?.type
    const row = type ? COLLECTION.exec(type)?.[1] : undefined
    return row ? this.types.get(row)?.fields : undefined
  }
}

/** Набор, на котором стоит виртуальная таблица: `AccumulationRegister_X/Balance` → `AccumulationRegister_X` */
export function baseSet(entitySet: string): string {
  const cut = entitySet.indexOf('/')
  return cut < 0 ? entitySet : entitySet.slice(0, cut)
}

/** Разбор `$metadata` */
export function parseMetadata(xml: string): OdataMetadata {
  return new OdataMetadata(xml)
}
