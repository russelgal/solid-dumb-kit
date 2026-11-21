import { describe, it, expect, vi } from 'vitest'
import {
  createOdataClient,
  createQuery,
  checkEntity,
  checkEntities,
  entity,
  extend,
  table,
  parseMetadata,
  odataDate,
  between,
  OdataError,
  type Fields,
} from '../src'

/**
 * Схема из `$metadata`, контракты и слой запросов. XML — в той форме, в которой
 * его отдаёт 1С: атрибуты разбиты по строкам, табличная часть — ComplexType
 * `…_RowType`, у регистра отдельный набор `…_RecordType`.
 */

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<edmx:Edmx xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx" Version="1.0">
	<edmx:DataServices>
		<Schema xmlns="http://schemas.microsoft.com/ado/2009/11/edm" Namespace="StandardODATA">
			<EntityType Name="Document_Реализация" OpenType="true">
				<Key><PropertyRef Name="Ref_Key"/></Key>
				<Property Name="Ref_Key"
					Type="Edm.Guid"
					Nullable="false"/>
				<Property Name="Number" Type="Edm.String" Nullable="true"/>
				<Property Name="Date" Type="Edm.DateTime" Nullable="true"/>
				<Property Name="Posted" Type="Edm.Boolean" Nullable="true"/>
				<Property Name="СуммаДокумента" Type="Edm.Double" Nullable="true"/>
				<Property Name="Основание_Key" Type="Edm.Guid" Nullable="true"/>
				<Property Name="Товары"
					Type="Collection(StandardODATA.Document_Реализация_Товары_RowType)"
					Nullable="true"/>
				<NavigationProperty Name="Контрагент" Relationship="StandardODATA.Document_Реализация_Контрагент" FromRole="Begin" ToRole="End"/>
			</EntityType>
			<ComplexType Name="Document_Реализация_Товары_RowType">
				<Property Name="LineNumber" Type="Edm.Int64" Nullable="false"/>
				<Property Name="Номенклатура_Key" Type="Edm.Guid" Nullable="true"/>
				<Property Name="Количество" Type="Edm.Double" Nullable="true"/>
			</ComplexType>
			<EntityType Name="AccumulationRegister_Остатки">
				<Property Name="Recorder" Type="Edm.String" Nullable="false"/>
			</EntityType>
			<EntityType Name="AccumulationRegister_Остатки_RecordType">
				<Property Name="Recorder" Type="Edm.String" Nullable="false"/>
				<Property Name="Period" Type="Edm.DateTime" Nullable="true"/>
				<Property Name="Количество" Type="Edm.Double" Nullable="true"/>
			</EntityType>
			<EntityContainer Name="EnterpriseV8" m:IsDefaultEntityContainer="true">
				<EntitySet Name="Document_Реализация"
					EntityType="StandardODATA.Document_Реализация"/>
				<EntitySet Name="AccumulationRegister_Остатки" EntityType="StandardODATA.AccumulationRegister_Остатки"/>
				<EntitySet Name="AccumulationRegister_Остатки_RecordType" EntityType="StandardODATA.AccumulationRegister_Остатки_RecordType"/>
			</EntityContainer>
		</Schema>
	</edmx:DataServices>
</edmx:Edmx>`

const Sale = entity(
  'Document_Реализация',
  {
    Ref_Key: 'guid',
    Number: 'string',
    Date: 'date',
    Posted: 'boolean',
    СуммаДокумента: 'number?',
    /** в этом «релизе» поля нет — оно составное в другом */
    Основание: 'string',
    Основание_Key: 'guid',
    Товары: table({ Номенклатура_Key: 'guid', Количество: 'number' }),
  },
  { versioned: ['Основание', 'Основание_Key'] },
)

const Stock = entity('AccumulationRegister_Остатки', { Recorder: 'string', Period: 'date', Количество: 'number?' })
const Balance = entity('AccumulationRegister_Остатки/Balance', { КоличествоBalance: 'number' })
const Missing = entity('Catalog_Нету', { Ref_Key: 'guid' })

/** fetch: `$metadata` — XML, остальное — по очереди из `replies` */
function fakeFetch(replies: unknown[] = []) {
  const calls: Array<{ url: string; init: RequestInit }> = []
  const queue = [...replies]
  const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = decodeURIComponent(String(input))
    calls.push({ url, init: init ?? {} })
    const text = url.includes('$metadata') ? XML : JSON.stringify(queue.shift() ?? { value: [] })
    return { ok: true, status: 200, type: 'basic', text: async () => text } as Response
  })
  return { fetch: fetchFn as unknown as typeof fetch, calls }
}

const meta = parseMetadata(XML)

describe('parseMetadata', () => {
  it('разбирает наборы, поля с переносами в атрибутах, табличные части и навигацию', () => {
    expect(meta.entitySets()).toEqual([
      'Document_Реализация',
      'AccumulationRegister_Остатки',
      'AccumulationRegister_Остатки_RecordType',
    ])
    expect(meta.field('Document_Реализация', 'Ref_Key')).toEqual({ name: 'Ref_Key', type: 'Edm.Guid', nullable: false })
    expect([...meta.rowFields('Document_Реализация', 'Товары')!.keys()]).toEqual(['LineNumber', 'Номенклатура_Key', 'Количество'])
    expect(meta.entity('Document_Реализация')!.navigation.has('Контрагент')).toBe(true)
  })

  it('виртуальная таблица считается опубликованной, если опубликован её регистр', () => {
    expect(meta.has('AccumulationRegister_Остатки/Balance')).toBe(true)
    expect(meta.has('Catalog_Нету')).toBe(false)
  })
})

describe('checkEntity', () => {
  it('отсутствующее versioned-поле помечено, а не считается поломкой', () => {
    expect(checkEntity(meta, Sale)).toEqual([
      { entity: 'Document_Реализация', field: 'Основание', problem: 'no-field', versioned: true },
    ])
    expect(checkEntities(meta, [Sale])).toEqual([])
  })

  it('ловит неопубликованную сущность, отсутствующее поле и чужой тип — в шапке и в строках', () => {
    const Bad = entity('Document_Реализация', {
      Number: 'number',
      Нет: 'string',
      Товары: table({ Количество: 'string', Цена: 'number' }),
    })
    expect(checkEntities(meta, [Bad, Missing])).toEqual([
      { entity: 'Document_Реализация', field: 'Number', problem: 'type', versioned: false, expected: 'number', actual: 'Edm.String' },
      { entity: 'Document_Реализация', field: 'Нет', problem: 'no-field', versioned: false },
      { entity: 'Document_Реализация', field: 'Товары/Количество', problem: 'type', versioned: false, expected: 'string', actual: 'Edm.Double' },
      { entity: 'Document_Реализация', field: 'Товары/Цена', problem: 'no-field', versioned: false },
      { entity: 'Catalog_Нету', problem: 'no-entity', versioned: false },
    ])
  })

  it('поля записи регистра ищутся и в плоском …_RecordType; у /Balance — только наличие регистра', () => {
    expect(checkEntity(meta, Stock)).toEqual([])
    expect(checkEntity(meta, Balance)).toEqual([])
  })

  it('extend дописывает свои реквизиты и versioned', () => {
    const Own = extend(Sale, { МойРеквизит: 'string' }, { versioned: ['МойРеквизит'] })
    expect(Own.name).toBe(Sale.name)
    expect(checkEntities(meta, [Own])).toEqual([])
    const row: Fields<typeof Own> = { Ref_Key: '', Number: '', Date: '', Posted: true, СуммаДокумента: null, Товары: [] }
    expect(row.Posted).toBe(true)
  })
})

describe('createQuery с metadata', () => {
  it('отсутствующее versioned-поле не просится, присутствующее — просится', async () => {
    const { fetch, calls } = fakeFetch()
    const from = createQuery(createOdataClient({ baseUrl: '/odata', fetch }), { metadata: true })
    await from(Sale).select('Ref_Key', 'Основание', 'Основание_Key').list()
    await from(Sale).select('Number').list()
    expect(calls.filter((c) => c.url.includes('$metadata'))).toHaveLength(1)
    expect(calls[1]!.url).toContain('$select=Ref_Key,Основание_Key&')
  })

  it('отсутствующее обычное поле и неопубликованная сущность — ошибка до запроса в 1С', async () => {
    const { fetch, calls } = fakeFetch()
    const from = createQuery(createOdataClient({ baseUrl: '/odata', fetch }), { metadata: true })
    const Wrong = entity('Document_Реализация', { Ref_Key: 'guid', Нет: 'string' })
    await expect(from(Wrong).select('Нет').list()).rejects.toThrow(/нет поля «Нет»/)
    await expect(from(Missing).list()).rejects.toThrow(/не включён в состав/)
    await expect(from(Missing).count()).rejects.toBeInstanceOf(OdataError)
    expect(calls.every((c) => c.url.includes('$metadata'))).toBe(true)
  })

  it('records() сверяет поля с плоским набором записей регистра', async () => {
    const { fetch, calls } = fakeFetch()
    const from = createQuery(createOdataClient({ baseUrl: '/odata', fetch }), { metadata: true })
    await from(Stock).records().select('Period', 'Количество').list()
    expect(calls[1]!.url).toContain('/AccumulationRegister_Остатки_RecordType?$select=Period,Количество')
  })

  it('запись: отсутствующий versioned уходит из тела, неизвестная колонка строки — ошибка', async () => {
    const { fetch, calls } = fakeFetch([{ Ref_Key: 'k1' }])
    const from = createQuery(createOdataClient({ baseUrl: '/odata', fetch }), { metadata: true })
    await from(Sale).create({ Number: '1', Основание: 'x', Товары: [{ Количество: 2 }] })
    const post = calls.find((c) => c.init.method === 'POST')!
    expect(JSON.parse(String(post.init.body))).toEqual({ Number: '1', Товары: [{ LineNumber: '1', Количество: 2 }] })

    const Wrong = entity('Document_Реализация', { Товары: table({ Цена: 'number' }) })
    await expect(from(Wrong).create({ Товары: [{ Цена: 1 }] })).rejects.toThrow(/нет поля «Товары\/Цена»/)
  })
})

describe('запись и действия документа', () => {
  it('update — PATCH по ключу, post — /Post не оперативно и без $format, markDeleted — DeletionMark', async () => {
    const { fetch, calls } = fakeFetch([{}, undefined, {}])
    const from = createQuery(createOdataClient({ baseUrl: '/odata', fetch }))
    await from(Sale).update('k1', { Number: '2' })
    await from(Sale).post('k1')
    await from(Sale).markDeleted('k1')
    expect(calls.map((c) => [c.init.method, c.url.replace(/\?\$format=.*$/, '')])).toEqual([
      ['PATCH', "/odata/Document_Реализация(guid'k1')"],
      ['POST', "/odata/Document_Реализация(guid'k1')/Post?PostingModeOperational=false"],
      ['PATCH', "/odata/Document_Реализация(guid'k1')"],
    ])
    expect(JSON.parse(String(calls[2]!.init.body))).toEqual({ DeletionMark: true })
  })

  it('запись не идёт по переадресации: 301 — ошибка с подсказкой про регистр адреса', async () => {
    const fetchFn = vi.fn(async (_u: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.redirect).toBe('manual')
      return { ok: false, status: 301, type: 'basic', text: async () => '' } as Response
    })
    const c = createOdataClient({ baseUrl: '/ut/odata', fetch: fetchFn as unknown as typeof fetch })
    await expect(c.post('Document_Реализация', {})).rejects.toThrow(/переадресацией на POST/)
  })

  it('отказ платформы — самой внутренней причиной', async () => {
    const body = JSON.stringify({
      '#exception': 'x',
      exception: { descr: 'Неверно указан пользователь или пароль', inner: { descr: 'Вход заблокирован\nдо 02.11.2026' } },
    })
    const fetchFn = vi.fn(async () => ({ ok: false, status: 402, type: 'basic', text: async () => body }) as Response)
    const c = createOdataClient({ baseUrl: '/odata', fetch: fetchFn as unknown as typeof fetch })
    await expect(c.list('Catalog_X')).rejects.toThrow('1С: Вход заблокирован до 02.11.2026')
  })

  it('$metadata качается один раз; сорвавшийся запрос не застревает в кеше', async () => {
    let fail = true
    const fetchFn = vi.fn(async () =>
      fail
        ? ({ ok: false, status: 500, type: 'basic', text: async () => 'boom' } as Response)
        : ({ ok: true, status: 200, type: 'basic', text: async () => XML } as Response),
    )
    const c = createOdataClient({ baseUrl: '/odata', fetch: fetchFn as unknown as typeof fetch })
    await expect(c.metadata()).rejects.toBeInstanceOf(OdataError)
    fail = false
    const [a, b] = await Promise.all([c.metadata(), c.metadata()])
    expect(a).toBe(b)
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })
})

describe('даты', () => {
  it('строка уходит как есть, без зоны; Date — по местным часам, а не в UTC', () => {
    expect(odataDate('2026-04-01')).toBe("datetime'2026-04-01T00:00:00'")
    expect(odataDate('2026-04-01T10:30')).toBe("datetime'2026-04-01T10:30:00'")
    expect(odataDate(new Date(2026, 3, 1, 23, 5, 9))).toBe("datetime'2026-04-01T23:05:09'")
    expect(() => odataDate('вчера')).toThrow(OdataError)
  })

  it('between — полуинтервал [от, до)', () => {
    expect(between<{ Date: string }>('Date', '2026-04-01', '2026-05-01')).toBe(
      "Date ge datetime'2026-04-01T00:00:00' and Date lt datetime'2026-05-01T00:00:00'",
    )
  })
})
