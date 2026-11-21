**English** · [Русский](ru/Odata1C.md)

# Odata1C

A tiny client for the **1C standard OData interface** (`standard.odata`). Framework-free and isomorphic — it needs `fetch`, `TextEncoder` and `btoa`, so it runs in the browser and in Node 18+ alike. No SolidJS, no DOM.

```ts
import { createOdataClient, odataString, OdataError } from '@solid-dumb-kit/odata-1c'

const c = createOdataClient({ baseUrl: '/odata', login: 'Кладовщик', password: '…' })

const items = await c.list('Catalog_Номенклатура', {
  $select: 'Ref_Key,Description,Артикул',
  $filter: `substringof(${odataString('скотч')}, Description)`,
  $top: 20,
})
```

The point of this client is not the ten lines of `fetch` around a URL — it is the pile of 1C quirks baked into those lines. Each one below cost someone an afternoon.

## Why not plain `fetch`

| Quirk | What happens without the client |
| --- | --- |
| `$format=application/json;odata=nometadata` must be on **every** request | The response leaks the internal address of the 1C server in every `odata.metadata` field. The `Accept` header is ignored by the platform, so the query param is the only lever. |
| Spaces must be percent-encoded as `%20`, never `+` | `URLSearchParams` writes `+`, and 1C **silently ignores** the whole `$filter` — you get an unfiltered set and no error at all. |
| Errors arrive as an `odata.error` object, sometimes behind a BOM | `JSON.parse` throws on the BOM, and a 200 response carrying `odata.error` looks like success. |
| `$filter`/`$orderby` may be forbidden by role permissions | «Операция не разрешена в предложении "ГДЕ"» — a 400 with a Russian message where you expected rows. See [`tailPage`](#tailpage--paging-a-set-you-cannot-sort). |
| Cyrillic logins | `btoa` throws on non-Latin-1 input; the token has to be built through UTF-8 bytes. |
| A redirect on a write | The publication path differs in case (`/ut/` vs `/UT/`) — the server answers `301` and `fetch` retries the `POST` as a `GET`: a «success» with nothing written. The client never follows a redirect on a write and fails with a hint instead. |
| The platform refuses before OData | Login, licence, a different platform build come back not as `odata.error` but as an `#exception` with nested causes; outside it says «wrong password», inside — «login blocked until …». The client takes the innermost one. |

## Setup

```ts
type OdataClientOptions = {
  baseUrl: string        // 'https://host/base/odata/standard.odata' or a proxy path like '/odata'
  login?: string         // Basic auth …
  password?: string
  token?: string         // … or a ready base64(login:password)
  fetch?: typeof fetch   // your own fetch — logging, retries, counters
  timeoutMs?: number     // default 30000
}
```

**CORS.** The 1C platform sends no CORS headers, so a browser cannot call it directly across origins. Point `baseUrl` at a relative path (`/odata`) and let your dev server or nginx proxy it — that is also why `baseUrl` is allowed to be relative.

**Credentials.** `token` exists so you never have to keep the password around: store `base64(login:password)` (that is all Basic auth is) or, better, keep the whole thing server-side and expose your own endpoint.

## API

| Method | Request it makes |
| --- | --- |
| `url(resource, params?)` | Builds the URL only — handy for logging and for tests. |
| `request<T>(resource, params?, init?)` | The workhorse: any method, optional JSON body. |
| `get<T>(resource, params?)` | `GET` of an entity or a set, raw response. |
| `list<T>(resource, params?)` | `GET` of a set → the `value` array (`[]` when absent). |
| `one<T>(entity, refKey, select?)` | `GET Entity(guid'…')` — a single record by key; the third argument is a `$select` string or the whole params object. |
| `count(resource, filter?)` | `$top=0&$inlinecount=allpages` → exact row count. |
| `tailPage<T>(resource, opts)` | A page from the end of a set, newest first. |
| `post<T>(entitySet, body)` | `POST` to a set — create a document or an item, `201` with the created object. |
| `patch<T>(resource, body)` | `PATCH` — change fields; a tabular section in the body is replaced as a whole. |
| `del(resource)` | `DELETE` — delete a record (for information registers; for documents use `markDeleted`). |
| `postDocument(set, key, { operational? })` | `POST …(guid'…')/Post` — post, non-operational by default. |
| `unpostDocument(set, key)` | `POST …/Unpost` — cancel posting. |
| `markDeleted(set, key, mark?)` | `PATCH { DeletionMark }` — mark for deletion or clear the mark. |
| `action<T>(resource, params?)` | Any object action, without `$format`. |
| `metadata()` | `$metadata` → `OdataMetadata`; one request per client, cached afterwards. |

Everything rejects with `OdataError` (`message` from 1C, `status` when there was an HTTP response). A `401` is normalised to a readable «Неверный логин или пароль 1С».

### `one` — reading past a locked-down role

`Entity(guid'…')` addresses a record by primary key rather than by a `WHERE` clause, so it keeps working in bases where `$filter` is forbidden for the role. When you need names for a batch of keys, that turns into one request per key — cache them, and cap the concurrency.

### `tailPage` — paging a set you cannot sort

Chronological sets (documents, register records) are stored oldest-first, and `$orderby Date desc` is exactly what a locked-down role tends to reject. `tailPage` sidesteps sorting altogether: ask for the total, take the last `pageSize` rows via `$skip`, reverse them client-side.

```ts
const { rows, total } = await c.tailPage('Document_РеализацияТоваровУслуг', {
  page: 1,                       // 1 = newest
  pageSize: 20,
  select: 'Ref_Key,Number,Date,Posted',
  filter: `substringof(${odataString(term)}, Number)`,   // applied to both the count and the page
})
```

Costs two requests per page (count + rows). The count is the price of not being able to sort.

## Writing and posting

```ts
const doc = await c.post('Document_РеализацияТоваровУслуг', {
  Date: '2026-11-21T12:00:00', Организация_Key: org, Контрагент_Key: cp,
  Комментарий: 'booking:42',            // your own tag — finds the document again later
  Товары: [{ Номенклатура_Key: item, Количество: 1, Цена: 3500, Сумма: 3500 }],
})
await c.postDocument('Document_РеализацияТоваровУслуг', doc.Ref_Key)
const { Posted } = await c.one('Document_РеализацияТоваровУслуг', doc.Ref_Key, 'Posted')
```

- **Re-read `Posted`.** 1C may write a document and still not post it — the `/Post` response says nothing about that.
- **Non-operational by default.** 1C will not post a back-dated document in operational mode.
- **Delete by marking.** An exchange role usually has no right to delete a document («Не удалось записать: Реестр документов»), and accounting does not like deletions anyway: `markDeleted`.
- **The exchange user must exist in the «Пользователи» catalogue.** Otherwise a write fails in `ОбработкаЗаполнения`: «Пользователь … не существует в справочнике». Reads work fine — you only find out on the first write.

## Configuration versions: the schema from `$metadata`

OData does not tell you the configuration version, and the field set of one and the same configuration drifts from release to release. Two УТ 11 bases of different releases: of 131 shared sets, 43 have different fields — new attributes, a field that moved from a reference (`ДокументОснование_Key`) to a composite reference (`ДокументОснование` + `_Type`), dropped fields renamed to `Удалить…`. There is one source of truth about a base — its `$metadata`:

```ts
const meta = await c.metadata()
meta.has('Document_ВнутреннееПотребление')                       // is it published
meta.field('Document_ВнутреннееПотребление', 'ДокументОснование') // the property or undefined
meta.rowFields('Document_РеализацияТоваровУслуг', 'Товары')        // columns of a tabular section
```

1C does not report a missing field — it quietly sends the object without it. Without a check that becomes `undefined` in your maths and a write that lost a field.

## Contracts and the query layer

A contract is a set name plus its fields **as data**; the TypeScript type is derived from the same object, so one contract both checks your code at build time and is checked against the base at run time.

```ts
import { entity, table, createQuery, between, checkEntities, UT11, SaleDoc } from '@solid-dumb-kit/odata-1c'

const Consumption = entity('Document_ВнутреннееПотребление', {
  Ref_Key: 'guid', Number: 'string', Date: 'date', Posted: 'boolean',
  Комментарий: 'string?',                      // ? — 1C may send null
  ДокументОснование_Key: 'guid',               // like this in some releases…
  ДокументОснование: 'string',                 // …as a composite reference in others
  ДокументОснование_Type: 'string',
  Товары: table({ Номенклатура_Key: 'guid', Количество: 'number' }),
}, { versioned: ['ДокументОснование_Key', 'ДокументОснование', 'ДокументОснование_Type'] })

const from = createQuery(c, { metadata: true })
const docs = await from(SaleDoc)
  .select('Ref_Key', 'Date', 'СуммаДокумента', 'Товары')   // a typo is a build error
  .where(between('Date', '2026-04-01', '2026-05-01'))
  .list()                                                  // typed by the selected fields

await from(Consumption).create({ Date: '2026-11-21T00:00:00', Товары: [{ Номенклатура_Key: item, Количество: 2 }] })
console.log(checkEntities(await c.metadata(), UT11))      // [] — the contracts match this base
```

Field kinds: `guid`, `string`, `date` (a zone-less string — the base's wall clock), `number`, `boolean`, `binary`; a `?` suffix allows `null`; a composite reference is two fields, `X` and `X_Type`. Your own attributes and extensions — `extend(SaleDoc, { МойРеквизит: 'string' })`.

With `metadata: true` (the schema is fetched once per client) the layer checks the base before each request:

| Field is in the contract but not in the base | Read (`select`) | Write (`create`, `update`) |
| --- | --- | --- |
| listed in `versioned` | not requested | dropped from the body |
| any other | `OdataError` naming the field — before hitting 1C | `OdataError` naming the field — before hitting 1C |
| the entity is not published | `OdataError`: «не включён в состав интерфейса OData» | same |

Chain: `select`, `path('Товары/Количество')`, `expand`, `where`, `orderby`, `top`, `skip`, `records()` (flat register records `…_RecordType`); reading — `list`, `first`, `one(key)`, `count`; writing — `create`, `update`, `post`, `unpost`, `markDeleted`.

### УТ 11 contracts

Ready-made contracts for 1C:Управление торговлей 11 — sales, purchasing, warehouse and cash documents (`SaleDoc`, `PurchaseDoc`, `InternalConsumption`, `ShortageAct`, `IncomingPayment`, `CashReceipt`, `CardPayment`…), registers (`WarehouseStock`, `WarehouseBalance`, `Prices`, `ClientSettlements`…) and catalogues (`Nomenclature`, `Partners`, `Counterparties`, `Contracts`, `Warehouses`, `Cashboxes`…); all of them together — the `UT11` array. Checked against the `$metadata` of two bases of different releases, commonly used fields only. Before the first exchange with a new base — `checkEntities(await c.metadata(), UT11)`: an empty result means the contracts match, `no-entity` means the object is not included in the OData interface.

## Helpers

| Function | What for |
| --- | --- |
| `odataString(s)` | Wraps a value in apostrophes and doubles the inner ones. Always run user input through it. |
| `toBase64(s)` | UTF-8-safe base64 — what makes Cyrillic logins work. |
| `odataDate(v)` | `datetime'…'` from a string (`2026-04-01`, `2026-04-01T10:30`) or a `Date` — by local wall clock, not via UTC: 1C stores time without a zone. |
| `between`, `eqGuid`, `anyGuid`, `eqText`, `anyText`, `eqRecorder`, `all` | `$filter` conditions over contract fields. |
| `chunkForUrl(items, size?)` | Splits keys into batches of 25 — to stay under the URL length limit. |
| `byKey(set, key)` | `Set(guid'…')` — the record resource. |
| `parseODataError(text)` | The error text from a 1C response body. |

Literals 1C insists on: dates as `datetime'2026-04-01T00:00:00'`, references as `guid'…'`, a register's recorder as `cast(guid'…', 'Document_…')`.

## Watch out

- **URL length.** nginx in front of 1C answers `414` at roughly 8000 characters, and Cyrillic entity names take six characters each once encoded. A filter built from ~30 `or`-ed keys already gets close — chunk long key lists into batches of ~25 and merge the results.
- **One list beats a thousand point reads.** A whole catalogue (tens of thousands of rows, `Ref_Key` + a couple of fields) usually comes back in about a second in a single request. If you need names for hundreds of keys, download the dictionary once and cache it.
- **`$select` is not an optimisation, it is a necessity.** Without it a register hands you every single resource it has, and the response balloons.
- **Writing.** `POST` returns `201` with the created object, `PATCH` `200`, `DELETE` `204` (empty body — the client returns `undefined`). Posting a document is `postDocument`. 1C guards closed periods itself.
- **Dates have no zone.** `Date.toISOString()` converts to UTC and shifts a period boundary by the zone offset: dates for 1C go through `odataDate`.
- **Table rows need `LineNumber`.** Without it 1C answers `POST` and `PATCH` with a bare `500` “internal OData service error”. `create` and `update` of the query layer number rows themselves; the raw client `post`/`patch` does not — pass the number as a string `'1'`, `'2'`…

## Example

[`examples/Odata1C.example.tsx`](../examples/Odata1C.example.tsx) — the URL builder runs offline (type a filter, watch the request take shape); the live request fires only on a button press.
