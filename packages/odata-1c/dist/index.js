// src/metadata.ts
var COLLECTION = /^Collection\((?:[^.()]+\.)?([^()]+)\)$/;
var unescapeXml = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
var attr = (tag, name) => {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return m ? unescapeXml(m[1]) : void 0;
};
var OdataMetadata = class {
  /** Наборы (`EntitySet`): имя набора → имя типа */
  sets = /* @__PURE__ */ new Map();
  /** Типы сущностей и строк табличных частей */
  types = /* @__PURE__ */ new Map();
  constructor(xml) {
    const flat = xml.replace(/\s+/g, " ");
    for (const m of flat.matchAll(/<(EntityType|ComplexType) ([^>]*?)(\/?)>(?:(.*?)<\/\1>)?/g)) {
      const name = attr(` ${m[2]}`, "Name");
      if (!name) continue;
      const body = m[4] ?? "";
      const fields = /* @__PURE__ */ new Map();
      for (const p of body.matchAll(/<Property ([^>]*?)\/?>/g)) {
        const tag = ` ${p[1]}`;
        const pname = attr(tag, "Name");
        if (pname)
          fields.set(pname, { name: pname, type: attr(tag, "Type") ?? "", nullable: attr(tag, "Nullable") !== "false" });
      }
      const navigation = /* @__PURE__ */ new Set();
      for (const n of body.matchAll(/<NavigationProperty ([^>]*?)\/?>/g)) {
        const nname = attr(` ${n[1]}`, "Name");
        if (nname) navigation.add(nname);
      }
      this.types.set(name, { name, fields, navigation });
    }
    for (const m of flat.matchAll(/<EntitySet ([^>]*?)\/?>/g)) {
      const tag = ` ${m[1]}`;
      const name = attr(tag, "Name");
      const type = attr(tag, "EntityType");
      if (name && type) this.sets.set(name, type.replace(/^[^.]+\./, ""));
    }
  }
  /** Имена всех наборов публикации — что включено в состав интерфейса OData */
  entitySets() {
    return [...this.sets.keys()];
  }
  /**
   * Есть ли набор в публикации. Виртуальная таблица (`…/Balance`,
   * `…/SliceLast`) в `$metadata` не описана — проверяется её регистр.
   */
  has(entitySet) {
    return this.sets.has(baseSet(entitySet));
  }
  /** Тип набора (поля и навигация) или `undefined`, если набор не опубликован */
  entity(entitySet) {
    const type = this.sets.get(entitySet);
    return type ? this.types.get(type) : void 0;
  }
  /** Поле набора */
  field(entitySet, field) {
    return this.entity(entitySet)?.fields.get(field);
  }
  /** Поля строки табличной части `table` (`Товары`) или `undefined`, если её нет */
  rowFields(entitySet, table2) {
    const type = this.field(entitySet, table2)?.type;
    const row = type ? COLLECTION.exec(type)?.[1] : void 0;
    return row ? this.types.get(row)?.fields : void 0;
  }
};
function baseSet(entitySet) {
  const cut = entitySet.indexOf("/");
  return cut < 0 ? entitySet : entitySet.slice(0, cut);
}
function parseMetadata(xml) {
  return new OdataMetadata(xml);
}

// src/odataClient.ts
var OdataError = class extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
    this.name = "OdataError";
  }
  status;
};
var JSON_NOMETA = "application/json;odata=nometadata";
function toBase64(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
function odataString(s) {
  return `'${s.replace(/'/g, "''")}'`;
}
function parseODataError(text) {
  try {
    const json = JSON.parse(text.replace(/^﻿/, ""));
    const message = json["odata.error"]?.message?.value;
    if (message?.includes("\u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D"))
      return `${message}. \u041E\u0431\u044A\u0435\u043A\u0442 \u043D\u0435 \u0432\u043A\u043B\u044E\u0447\u0451\u043D \u0432 \u0441\u043E\u0441\u0442\u0430\u0432 \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430 OData \u2014 \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0435\u0433\u043E \u0432 1\u0421 (\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \u2192 \u0421\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0434\u0430\u043D\u043D\u044B\u0445 \u2192 \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u043E\u0433\u043E \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430 OData)`;
    return message ?? platformErrorReason(json);
  } catch {
    return null;
  }
}
function platformErrorReason(json) {
  const deepest = deepestDescr(json.exception);
  return deepest ? `1\u0421: ${deepest.replace(/\s*\n\s*/g, " ")}` : null;
}
function deepestDescr(node) {
  if (!node || typeof node !== "object") return null;
  for (const [key, child] of Object.entries(node)) {
    if (key === "creationStack") continue;
    const inner = deepestDescr(child);
    if (inner) return inner;
  }
  const descr = node.descr;
  return typeof descr === "string" && descr.trim() ? descr.trim() : null;
}
function byKey(entitySet, refKey) {
  return `${entitySet}(guid'${refKey}')`;
}
var OdataClient = class {
  baseUrl;
  token;
  fetchFn;
  timeoutMs;
  schema;
  constructor(opts) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, "");
    this.token = opts.token ?? toBase64(`${opts.login ?? ""}:${opts.password ?? ""}`);
    this.fetchFn = opts.fetch ?? fetch;
    this.timeoutMs = opts.timeoutMs ?? 3e4;
  }
  /** Сборка URL: параметры кодируются вручную (`%20`, не `+`) */
  url(resource, params = {}, opts = {}) {
    const all2 = {
      ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
      ...opts.noFormat ? {} : { $format: JSON_NOMETA }
    };
    const qs = Object.entries(all2).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");
    const path = `${this.baseUrl}/${encodeURI(resource)}`;
    return qs ? `${path}?${qs}` : path;
  }
  /** Запрос с телом ответа текстом: ошибки 1С уже разобраны */
  async send(resource, params, init) {
    const method = init.method ?? "GET";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    let res;
    try {
      res = await this.fetchFn(this.url(resource, params, { noFormat: init.noFormat }), {
        method,
        headers: {
          Authorization: `Basic ${this.token}`,
          Accept: "application/json",
          ...init.body !== void 0 ? { "Content-Type": "application/json" } : {}
        },
        body: init.body !== void 0 ? JSON.stringify(init.body) : void 0,
        signal: ctrl.signal,
        // запись по переадресации превратилась бы в GET без записи
        redirect: method === "GET" ? "follow" : "manual"
      });
    } catch (e) {
      if (ctrl.signal.aborted) throw new OdataError(`1\u0421 OData: \u0442\u0430\u0439\u043C\u0430\u0443\u0442 ${this.timeoutMs}\u043C\u0441`);
      throw e;
    } finally {
      clearTimeout(timer);
    }
    if (res.type === "opaqueredirect" || res.status >= 300 && res.status < 400)
      throw new OdataError(
        `1\u0421 \u043E\u0442\u0432\u0435\u0442\u0438\u043B\u0430 \u043F\u0435\u0440\u0435\u0430\u0434\u0440\u0435\u0441\u0430\u0446\u0438\u0435\u0439 \u043D\u0430 ${method} \u2014 \u0437\u0430\u043F\u0438\u0441\u044C \u043D\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0430. \u0410\u0434\u0440\u0435\u0441 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438, \u0441\u043A\u043E\u0440\u0435\u0435 \u0432\u0441\u0435\u0433\u043E, \u043E\u0442\u043B\u0438\u0447\u0430\u0435\u0442\u0441\u044F \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u043E\u043C (/ut/ \u0438 /UT/): \u0443\u043A\u0430\u0436\u0438\u0442\u0435 \u0435\u0433\u043E \u0442\u043E\u0447\u043D\u043E`,
        res.status || void 0
      );
    const text = await res.text();
    if (!res.ok) {
      const msg = parseODataError(text);
      if (res.status === 401) throw new OdataError("\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u043B\u043E\u0433\u0438\u043D \u0438\u043B\u0438 \u043F\u0430\u0440\u043E\u043B\u044C 1\u0421", 401);
      throw new OdataError(msg ?? `1\u0421 OData HTTP ${res.status}: ${text.slice(0, 200)}`, res.status);
    }
    return text;
  }
  /** Рабочая лошадка: любой метод, при желании JSON-тело; ответ — разобранный JSON */
  async request(resource, params = {}, init = {}) {
    const text = await this.send(resource, params, init);
    if (!text.trim()) return void 0;
    const json = JSON.parse(text.replace(/^﻿/, ""));
    const err = json["odata.error"];
    if (err) throw new OdataError(err.message?.value ?? JSON.stringify(err).slice(0, 200));
    return json;
  }
  /** GET сущности/набора */
  get(resource, params) {
    return this.request(resource, params);
  }
  /** GET набора → массив `value` */
  async list(resource, params) {
    const resp = await this.request(resource, params);
    return resp.value ?? [];
  }
  /**
   * Точечное чтение по ключу: `Entity(guid'...')` — работает даже при запрете
   * `$filter`. Третий аргумент — строка `$select` или параметры целиком.
   */
  one(entity2, refKey, params) {
    const p = typeof params === "string" ? { $select: params } : params ?? {};
    return this.request(byKey(entity2, refKey), p);
  }
  /** Создание записи или документа: `POST` в набор → `201` с созданным объектом */
  post(entitySet, body) {
    return this.request(entitySet, {}, { method: "POST", body });
  }
  /** Изменение реквизитов: `PATCH` по ресурсу (`byKey(…)` или ключ записи регистра) */
  patch(resource, body) {
    return this.request(resource, {}, { method: "PATCH", body });
  }
  /**
   * Удаление записи — `204` без тела. У документов и справочников роль
   * обмена обычно права на удаление не имеет (1С отвечает «Не удалось
   * записать: Реестр документов»): им — {@link markDeleted}.
   */
  del(resource) {
    return this.request(resource, {}, { method: "DELETE", noFormat: true });
  }
  /** Действие объекта (`/Post`, `/Unpost`) — без `$format`, как его ждёт 1С */
  action(resource, params = {}) {
    return this.request(resource, params, { method: "POST", noFormat: true });
  }
  /**
   * Провести документ. По умолчанию — НЕ оперативно
   * (`PostingModeOperational=false`): документ задним числом в оперативном
   * режиме 1С не проведёт. После проведения стоит перечитать `Posted`:
   * записанный документ 1С может и не провести.
   */
  postDocument(entitySet, refKey, opts = {}) {
    return this.action(`${byKey(entitySet, refKey)}/Post`, { PostingModeOperational: String(!!opts.operational) });
  }
  /** Отменить проведение документа */
  unpostDocument(entitySet, refKey) {
    return this.action(`${byKey(entitySet, refKey)}/Unpost`);
  }
  /** Пометить на удаление (или снять пометку) — то, что 1С делает вместо удаления */
  markDeleted(entitySet, refKey, mark = true) {
    return this.patch(byKey(entitySet, refKey), { DeletionMark: mark });
  }
  /**
   * Схема публикации из `$metadata` — один запрос на клиент, дальше из кеша.
   * Сорвался запрос — кеш сбрасывается, следующий вызов спросит заново.
   */
  metadata() {
    this.schema ??= this.send("$metadata", {}, { noFormat: true }).then(parseMetadata, (e) => {
      this.schema = void 0;
      throw e;
    });
    return this.schema;
  }
  /** Точное число записей набора (опционально — с `$filter`) */
  async count(resource, filter) {
    const params = { $top: 0, $inlinecount: "allpages", $select: "Ref_Key" };
    if (filter) params.$filter = filter;
    const resp = await this.request(resource, params);
    return Number(resp["odata.count"]) || 0;
  }
  /**
   * Страница «свежие сверху» хронологического набора, когда `$orderby`
   * игнорируется/запрещён: читаем кусок с конца через `$skip` и разворачиваем.
   * `filter` (опционально) применяется и к count, и к странице — поиск
   * с пагинацией поверх того же приёма.
   */
  async tailPage(resource, opts) {
    const total = await this.count(resource, opts.filter);
    const end = Math.max(0, total - (opts.page - 1) * opts.pageSize);
    const skip = Math.max(0, end - opts.pageSize);
    const top = end - skip;
    if (top <= 0) return { rows: [], total };
    const params = { $skip: skip, $top: top };
    if (opts.select) params.$select = opts.select;
    if (opts.filter) params.$filter = opts.filter;
    const rows = await this.list(resource, params);
    return { rows: rows.reverse(), total };
  }
};
function createOdataClient(opts) {
  return new OdataClient(opts);
}

// src/entity.ts
var table = (row) => ({ table: row });
function entity(name, spec, opts = {}) {
  return { name, spec, versioned: new Set(opts.versioned ?? []) };
}
function extend(base, spec, opts = {}) {
  return {
    name: base.name,
    spec: { ...base.spec, ...spec },
    versioned: /* @__PURE__ */ new Set([...base.versioned, ...opts.versioned ?? []])
  };
}
var EDM = {
  guid: ["Edm.Guid"],
  string: ["Edm.String"],
  date: ["Edm.DateTime"],
  number: ["Edm.Double", "Edm.Decimal", "Edm.Int16", "Edm.Int32", "Edm.Int64"],
  boolean: ["Edm.Boolean"],
  binary: ["Edm.Binary", "Edm.Stream", "Edm.String"]
};
var kindOf = (s) => s.replace("?", "");
function lookup(meta, set, field) {
  return meta.field(set, field) ?? meta.field(`${set}_RecordType`, field);
}
function checkEntity(meta, e) {
  if (!meta.has(e.name)) return [{ entity: e.name, problem: "no-entity", versioned: false }];
  if (baseSet(e.name) !== e.name) return [];
  const issues = [];
  for (const [name, spec] of Object.entries(e.spec)) {
    const versioned = e.versioned.has(name);
    const prop = lookup(meta, e.name, name);
    if (!prop) {
      issues.push({ entity: e.name, field: name, problem: "no-field", versioned });
      continue;
    }
    if (typeof spec !== "string") {
      const row = meta.rowFields(e.name, name) ?? meta.rowFields(`${e.name}_RecordType`, name);
      if (!row) {
        issues.push({ entity: e.name, field: name, problem: "type", versioned, expected: "\u0442\u0430\u0431\u043B\u0438\u0447\u043D\u0430\u044F \u0447\u0430\u0441\u0442\u044C", actual: prop.type });
        continue;
      }
      for (const [col, colSpec] of Object.entries(spec.table)) {
        const p = row.get(col);
        if (!p) issues.push({ entity: e.name, field: `${name}/${col}`, problem: "no-field", versioned });
        else if (!EDM[kindOf(colSpec)].includes(p.type))
          issues.push({ entity: e.name, field: `${name}/${col}`, problem: "type", versioned, expected: kindOf(colSpec), actual: p.type });
      }
      continue;
    }
    if (!EDM[kindOf(spec)].includes(prop.type))
      issues.push({ entity: e.name, field: name, problem: "type", versioned, expected: kindOf(spec), actual: prop.type });
  }
  return issues;
}
function checkEntities(meta, entities) {
  const out = [];
  for (const e of entities) for (const i of checkEntity(meta, e)) if (!(i.versioned && i.problem === "no-field")) out.push(i);
  return out;
}

// src/query.ts
var pad = (n, w = 2) => String(n).padStart(w, "0");
function odataDate(value) {
  if (typeof value === "string") {
    const m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})(:\d{2})?)?/.exec(value);
    if (!m) throw new OdataError(`\u041D\u0435 \u0434\u0430\u0442\u0430: \xAB${value}\xBB`);
    return `datetime'${m[1]}T${m[2] ?? "00:00"}${m[3] ?? ":00"}'`;
  }
  const d = value;
  return `datetime'${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}'`;
}
function between(field, from, to) {
  return `${field} ge ${odataDate(from)} and ${field} lt ${odataDate(to)}`;
}
function eqGuid(field, guid) {
  return `${field} eq guid'${guid}'`;
}
function anyGuid(field, guids) {
  return guids.map((g) => eqGuid(field, g)).join(" or ");
}
function eqText(field, value) {
  return `${field} eq '${value.replace(/'/g, "''")}'`;
}
function anyText(field, values) {
  return values.map((v) => eqText(field, v)).join(" or ");
}
function eqRecorder(guid, docEntity) {
  return `Recorder eq cast(guid'${guid}', '${docEntity.name}')`;
}
function all(...exprs) {
  const parts = exprs.filter((e) => !!e);
  return parts.length > 1 ? parts.map((e) => `(${e})`).join(" and ") : parts[0] ?? "";
}
function chunkForUrl(items, size = 25) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
var recordTypeOf = (e) => `${e.name}_RecordType`;
var recorderType = (e) => `StandardODATA.${e.name}`;
var missingEntity = (set) => new OdataError(
  `\xAB${set}\xBB \u043D\u0435 \u0432\u043A\u043B\u044E\u0447\u0451\u043D \u0432 \u0441\u043E\u0441\u0442\u0430\u0432 \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430 OData \u044D\u0442\u043E\u0439 \u0431\u0430\u0437\u044B \u2014 \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0435\u0433\u043E \u0432 1\u0421 (\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \u2192 \u0421\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0434\u0430\u043D\u043D\u044B\u0445 \u2192 \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u043E\u0433\u043E \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430 OData)`,
  404
);
var missingField = (set, field) => new OdataError(
  `\u0412 \u044D\u0442\u043E\u0439 \u0431\u0430\u0437\u0435 \u0443 \xAB${set}\xBB \u043D\u0435\u0442 \u043F\u043E\u043B\u044F \xAB${field}\xBB. \u0415\u0441\u043B\u0438 \u043F\u043E\u043B\u0435 \u0435\u0441\u0442\u044C \u043D\u0435 \u0432\u043E \u0432\u0441\u0435\u0445 \u0440\u0435\u043B\u0438\u0437\u0430\u0445 \u043A\u043E\u043D\u0444\u0438\u0433\u0443\u0440\u0430\u0446\u0438\u0438 \u2014 \u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u0435\u0433\u043E \u0432 \u043A\u043E\u043D\u0442\u0440\u0430\u043A\u0442\u0435 \u043A\u0430\u043A versioned; \u0438\u043D\u0430\u0447\u0435 \u0441\u0432\u0435\u0440\u044C\u0442\u0435 \u043A\u043E\u043D\u0442\u0440\u0430\u043A\u0442 \u0441 $metadata (checkEntity)`
);
function fitFields(meta, e, set, fields) {
  if (!meta.has(set)) throw missingEntity(set);
  if (baseSet(set) !== set) return fields;
  const type = meta.entity(set);
  return fields.filter((f) => {
    const root = f.split("/")[0];
    if (type?.fields.has(root) || type?.navigation.has(root)) return true;
    if (e.versioned.has(root)) return false;
    throw missingField(set, root);
  });
}
function fitBody(meta, e, set, body) {
  if (!meta.has(set)) throw missingEntity(set);
  const type = meta.entity(set);
  const out = {};
  for (const [key, value] of Object.entries(body)) {
    if (!type?.fields.has(key)) {
      if (e.versioned.has(key)) continue;
      throw missingField(set, key);
    }
    const row = Array.isArray(value) ? meta.rowFields(set, key) : void 0;
    if (row) {
      for (const line of value)
        for (const col of Object.keys(line)) if (!row.has(col)) throw missingField(set, `${key}/${col}`);
    }
    out[key] = value;
  }
  return out;
}
function numberLines(body) {
  return Object.fromEntries(
    Object.entries(body).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.map((line, i) => "LineNumber" in line ? line : { LineNumber: String(i + 1), ...line }) : value
    ])
  );
}
var OnecQuery = class _OnecQuery {
  constructor(ctx, entity2, params, nameOverride) {
    this.ctx = ctx;
    this.entity = entity2;
    this.params = params;
    this.nameOverride = nameOverride;
  }
  ctx;
  entity;
  params;
  nameOverride;
  get name() {
    return this.nameOverride ?? this.entity.name;
  }
  next(params, name = this.nameOverride) {
    return new _OnecQuery(this.ctx, this.entity, params, name);
  }
  /** Плоская форма записей регистра: `Period`/`Recorder`/измерения наверху */
  records() {
    return this.next(this.params, recordTypeOf(this.entity));
  }
  /** Выбор полей. Имя, которого нет в контракте, не пройдёт проверку типов. */
  select(...fields) {
    return this.next({ ...this.params, select: fields });
  }
  /**
   * Развернуть навигационное свойство: карточка товара приезжает вместе
   * с записью, а не отдельным запросом. Вложенные поля выбираются через
   * {@link path} — иначе 1С отдаст всю карточку.
   */
  expand(...props) {
    return this.next({ ...this.params, expand: [...this.params.expand ?? [], ...props] });
  }
  /**
   * Поля вложенного объекта или табличной части: `path('Номенклатура/Description')`,
   * `path('Товары/Количество')`. Корень-поле контракта (табличная часть)
   * попадает в тип результата целиком; навигационные свойства тип не меняют —
   * их описывает вызывающий.
   */
  path(...fields) {
    return this.next({ ...this.params, paths: [...this.params.paths ?? [], ...fields] });
  }
  /** Условия объединяются через `and` со скобками */
  where(...exprs) {
    return this.next({ ...this.params, filter: [...this.params.filter ?? [], ...exprs.filter((e) => !!e)] });
  }
  /**
   * Сортировка на сервере. Роль бывает урезана так, что `$orderby` запрещён
   * («Операция не разрешена в предложении ГДЕ») или молча игнорируется:
   * для хронологии есть `tailPage` у клиента.
   */
  orderby(expr) {
    return this.next({ ...this.params, orderby: expr });
  }
  top(n) {
    return this.next({ ...this.params, top: n });
  }
  skip(n) {
    return this.next({ ...this.params, skip: n });
  }
  async odataParams() {
    let select = [...this.params.select ?? [], ...this.params.paths ?? []];
    if (this.ctx.metadata && select.length) {
      const fitted = fitFields(await this.ctx.client().metadata(), this.entity, this.name, select);
      if (fitted.length) select = fitted;
    } else if (this.ctx.metadata) {
      if (!(await this.ctx.client().metadata()).has(this.name)) throw missingEntity(this.name);
    }
    const p = {};
    if (select.length) p.$select = select.join(",");
    if (this.params.expand?.length) p.$expand = this.params.expand.join(",");
    if (this.params.filter?.length) p.$filter = all(...this.params.filter);
    if (this.params.orderby) p.$orderby = this.params.orderby;
    if (this.params.top != null) p.$top = this.params.top;
    if (this.params.skip != null) p.$skip = this.params.skip;
    return p;
  }
  async body(body) {
    const numbered = numberLines(body);
    return this.ctx.metadata ? fitBody(await this.ctx.client().metadata(), this.entity, this.name, numbered) : numbered;
  }
  /** Список записей */
  async list() {
    return this.ctx.client().list(this.name, await this.odataParams());
  }
  /** Первая запись под фильтром (или `null`): `$top=1` ставится сам */
  async first() {
    const rows = await this.ctx.client().list(this.name, { ...await this.odataParams(), $top: 1 });
    return rows[0] ?? null;
  }
  /** Точечное чтение по ссылке — работает даже там, где `$filter` запрещён ролью */
  async one(refKey) {
    const { $filter, $top, $skip, $orderby, ...p } = await this.odataParams();
    return this.ctx.client().one(this.name, refKey, p);
  }
  /** Точное количество записей под фильтром */
  async count() {
    if (this.ctx.metadata && !(await this.ctx.client().metadata()).has(this.name)) throw missingEntity(this.name);
    const filter = this.params.filter?.length ? all(...this.params.filter) : void 0;
    return this.ctx.client().count(this.name, filter);
  }
  /** Ресурс сущности — для своих запросов и действий 1С */
  resource(key) {
    return key ? byKey(this.name, key) : this.name;
  }
  /** Создать документ или элемент: 1С возвращает созданный объект целиком */
  async create(body) {
    return this.ctx.client().post(this.name, await this.body(body));
  }
  /** Изменить реквизиты по ссылке; табличная часть в теле заменяется целиком */
  async update(refKey, body) {
    return this.ctx.client().patch(byKey(this.name, refKey), await this.body(body));
  }
  /** Провести документ (по умолчанию не оперативно) */
  post(refKey, opts) {
    return this.ctx.client().postDocument(this.name, refKey, opts);
  }
  /** Отменить проведение */
  unpost(refKey) {
    return this.ctx.client().unpostDocument(this.name, refKey);
  }
  /** Пометить на удаление (или снять пометку) */
  markDeleted(refKey, mark = true) {
    return this.ctx.client().markDeleted(this.name, refKey, mark);
  }
};
function createQuery(client, opts = {}) {
  const ctx = {
    client: typeof client === "function" ? client : () => client,
    metadata: !!opts.metadata
  };
  return (entity2) => new OnecQuery(ctx, entity2, {});
}

// src/ut11.ts
var CATALOG = { Ref_Key: "guid", Description: "string", DeletionMark: "boolean" };
var DOCUMENT = { Ref_Key: "guid", Number: "string", Date: "date", Posted: "boolean", DeletionMark: "boolean" };
var SaleDoc = /* @__PURE__ */ entity("Document_\u0420\u0435\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F\u0422\u043E\u0432\u0430\u0440\u043E\u0432\u0423\u0441\u043B\u0443\u0433", {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442_Key: "guid",
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u0414\u043E\u0433\u043E\u0432\u043E\u0440_Key: "guid",
  \u0421\u043E\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435_Key: "guid",
  \u041C\u0435\u043D\u0435\u0434\u0436\u0435\u0440_Key: "guid",
  \u0412\u0430\u043B\u044E\u0442\u0430_Key: "guid",
  \u0425\u043E\u0437\u044F\u0439\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F\u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F: "string",
  \u0426\u0435\u043D\u0430\u0412\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u041D\u0414\u0421: "boolean",
  \u041D\u0430\u043B\u043E\u0433\u043E\u043E\u0431\u043B\u043E\u0436\u0435\u043D\u0438\u0435\u041D\u0414\u0421: "string",
  \u0421\u0443\u043C\u043C\u0430\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "number?",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  /** Заказ-распоряжение из шапки (составной тип — в `$filter` не годится) */
  \u0417\u0430\u043A\u0430\u0437\u041A\u043B\u0438\u0435\u043D\u0442\u0430: "string",
  \u0417\u0430\u043A\u0430\u0437\u041A\u043B\u0438\u0435\u043D\u0442\u0430_Type: "string",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({
    \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
    \u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0430_Key: "guid",
    \u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0430_Key: "guid",
    \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E\u0423\u043F\u0430\u043A\u043E\u0432\u043E\u043A: "number",
    \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number",
    \u0412\u0438\u0434\u0426\u0435\u043D\u044B_Key: "guid",
    \u0426\u0435\u043D\u0430: "number?",
    \u0421\u0443\u043C\u043C\u0430: "number?",
    \u0421\u0442\u0430\u0432\u043A\u0430\u041D\u0414\u0421_Key: "guid",
    \u0421\u0443\u043C\u043C\u0430\u041D\u0414\u0421: "number?",
    \u0421\u0443\u043C\u043C\u0430\u0421\u041D\u0414\u0421: "number?",
    \u0421\u043A\u043B\u0430\u0434_Key: "guid"
  })
});
var ReturnDoc = /* @__PURE__ */ entity("Document_\u0412\u043E\u0437\u0432\u0440\u0430\u0442\u0422\u043E\u0432\u0430\u0440\u043E\u0432\u041E\u0442\u041A\u043B\u0438\u0435\u043D\u0442\u0430", {
  ...DOCUMENT,
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442_Key: "guid",
  \u041A\u043B\u0438\u0435\u043D\u0442\u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u041C\u0435\u043D\u0435\u0434\u0436\u0435\u0440_Key: "guid",
  \u0421\u0443\u043C\u043C\u0430\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "number?",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number", \u0421\u0443\u043C\u043C\u0430: "number?" })
});
var ORDER_BASIS = {
  ...DOCUMENT,
  \u0421\u0442\u0430\u0442\u0443\u0441: "string",
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442_Key: "guid",
  \u041C\u0435\u043D\u0435\u0434\u0436\u0435\u0440_Key: "guid",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u0410\u0434\u0440\u0435\u0441\u0414\u043E\u0441\u0442\u0430\u0432\u043A\u0438: "string?",
  \u0417\u043E\u043D\u0430\u0414\u043E\u0441\u0442\u0430\u0432\u043A\u0438_Key: "guid"
};
var CustomerOrder = /* @__PURE__ */ entity("Document_\u0417\u0430\u043A\u0430\u0437\u041A\u043B\u0438\u0435\u043D\u0442\u0430", {
  ...ORDER_BASIS,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u0421\u0443\u043C\u043C\u0430\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "number?",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number", \u0426\u0435\u043D\u0430: "number?", \u0421\u0443\u043C\u043C\u0430: "number?", \u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E: "boolean" })
});
var ReturnRequestDoc = /* @__PURE__ */ entity("Document_\u0417\u0430\u044F\u0432\u043A\u0430\u041D\u0430\u0412\u043E\u0437\u0432\u0440\u0430\u0442\u0422\u043E\u0432\u0430\u0440\u043E\u0432\u041E\u0442\u041A\u043B\u0438\u0435\u043D\u0442\u0430", {
  ...ORDER_BASIS,
  \u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0435\u043C\u044B\u0435\u0422\u043E\u0432\u0430\u0440\u044B: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number" })
});
var RetailSalesReport = /* @__PURE__ */ entity("Document_\u041E\u0442\u0447\u0435\u0442\u041E\u0420\u043E\u0437\u043D\u0438\u0447\u043D\u044B\u0445\u041F\u0440\u043E\u0434\u0430\u0436\u0430\u0445", {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u041A\u0430\u0441\u0441\u0430\u041A\u041A\u041C_Key: "guid",
  \u041A\u0430\u0441\u0441\u043E\u0432\u0430\u044F\u0421\u043C\u0435\u043D\u0430_Key: "guid",
  \u0421\u0443\u043C\u043C\u0430\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "number?",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number", \u0426\u0435\u043D\u0430: "number?", \u0421\u0443\u043C\u043C\u0430: "number?" })
});
var PurchaseDoc = /* @__PURE__ */ entity("Document_\u041F\u0440\u0438\u043E\u0431\u0440\u0435\u0442\u0435\u043D\u0438\u0435\u0422\u043E\u0432\u0430\u0440\u043E\u0432\u0423\u0441\u043B\u0443\u0433", {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442_Key: "guid",
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u0414\u043E\u0433\u043E\u0432\u043E\u0440_Key: "guid",
  \u0412\u0430\u043B\u044E\u0442\u0430_Key: "guid",
  \u0425\u043E\u0437\u044F\u0439\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F\u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F: "string",
  \u041D\u043E\u043C\u0435\u0440\u0412\u0445\u043E\u0434\u044F\u0449\u0435\u0433\u043E\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "string?",
  \u0414\u0430\u0442\u0430\u0412\u0445\u043E\u0434\u044F\u0449\u0435\u0433\u043E\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "date?",
  \u0421\u0443\u043C\u043C\u0430\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "number?",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({
    \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
    \u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0430_Key: "guid",
    \u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0430_Key: "guid",
    \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E\u0423\u043F\u0430\u043A\u043E\u0432\u043E\u043A: "number?",
    \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number?",
    \u0426\u0435\u043D\u0430: "number?",
    \u0421\u0443\u043C\u043C\u0430: "number?",
    \u0421\u0442\u0430\u0432\u043A\u0430\u041D\u0414\u0421_Key: "guid",
    \u0421\u0443\u043C\u043C\u0430\u041D\u0414\u0421: "number?",
    \u0421\u0443\u043C\u043C\u0430\u0421\u041D\u0414\u0421: "number?"
  })
});
var PurchaseLine = /* @__PURE__ */ entity("Document_\u041F\u0440\u0438\u043E\u0431\u0440\u0435\u0442\u0435\u043D\u0438\u0435\u0422\u043E\u0432\u0430\u0440\u043E\u0432\u0423\u0441\u043B\u0443\u0433_\u0422\u043E\u0432\u0430\u0440\u044B", {
  Ref_Key: "guid",
  \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
  \u0426\u0435\u043D\u0430: "number?",
  \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number?",
  \u0421\u0443\u043C\u043C\u0430: "number?"
});
var TransferDoc = /* @__PURE__ */ entity("Document_\u041F\u0435\u0440\u0435\u0434\u0430\u0447\u0430\u0422\u043E\u0432\u0430\u0440\u043E\u0432\u041C\u0435\u0436\u0434\u0443\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F\u043C\u0438", {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F\u041F\u043E\u043B\u0443\u0447\u0430\u0442\u0435\u043B\u044C_Key: "guid",
  \u0421\u0443\u043C\u043C\u0430\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "number?",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number?", \u0426\u0435\u043D\u0430: "number?", \u0421\u0443\u043C\u043C\u0430: "number?" })
});
var MoveDoc = /* @__PURE__ */ entity("Document_\u041F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0438\u0435\u0422\u043E\u0432\u0430\u0440\u043E\u0432", {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u0435\u043B\u044C_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434\u041F\u043E\u043B\u0443\u0447\u0430\u0442\u0435\u043B\u044C_Key: "guid",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0430_Key: "guid", \u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E\u0423\u043F\u0430\u043A\u043E\u0432\u043E\u043A: "number?", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number" })
});
var InternalConsumption = /* @__PURE__ */ entity("Document_\u0412\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0435\u0435\u041F\u043E\u0442\u0440\u0435\u0431\u043B\u0435\u043D\u0438\u0435", {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u041F\u043E\u0434\u0440\u0430\u0437\u0434\u0435\u043B\u0435\u043D\u0438\u0435_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u0425\u043E\u0437\u044F\u0439\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F\u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F: "string",
  \u0421\u0442\u0430\u0442\u0443\u0441: "string",
  \u041E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439_Key: "guid",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  /** Основание в 11.5.22 — ссылка на документ… */
  \u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435_Key: "guid",
  /** …а в новых релизах — составная ссылка */
  \u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435: "string",
  \u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435_Type: "string",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({
    \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
    \u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0430_Key: "guid",
    \u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0430_Key: "guid",
    \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E\u0423\u043F\u0430\u043A\u043E\u0432\u043E\u043A: "number?",
    \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number",
    \u0421\u0442\u0430\u0442\u044C\u044F\u0420\u0430\u0441\u0445\u043E\u0434\u043E\u0432: "string",
    \u0421\u0442\u0430\u0442\u044C\u044F\u0420\u0430\u0441\u0445\u043E\u0434\u043E\u0432_Type: "string",
    \u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430\u0420\u0430\u0441\u0445\u043E\u0434\u043E\u0432: "string",
    \u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430\u0420\u0430\u0441\u0445\u043E\u0434\u043E\u0432_Type: "string"
  })
}, { versioned: ["\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435_Key", "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435", "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435_Type"] });
var ACT = {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u0412\u0438\u0434\u0426\u0435\u043D\u044B_Key: "guid",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?"
};
var SurplusAct = /* @__PURE__ */ entity("Document_\u041E\u043F\u0440\u0438\u0445\u043E\u0434\u043E\u0432\u0430\u043D\u0438\u0435\u0418\u0437\u043B\u0438\u0448\u043A\u043E\u0432\u0422\u043E\u0432\u0430\u0440\u043E\u0432", {
  ...ACT,
  \u0421\u0442\u0430\u0442\u044C\u044F\u0414\u043E\u0445\u043E\u0434\u043E\u0432_Key: "guid",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number", \u0426\u0435\u043D\u0430: "number?", \u0421\u0443\u043C\u043C\u0430: "number?" })
});
var ShortageAct = /* @__PURE__ */ entity("Document_\u0421\u043F\u0438\u0441\u0430\u043D\u0438\u0435\u041D\u0435\u0434\u043E\u0441\u0442\u0430\u0447\u0422\u043E\u0432\u0430\u0440\u043E\u0432", {
  ...ACT,
  \u0421\u0442\u0430\u0442\u044C\u044F\u0420\u0430\u0441\u0445\u043E\u0434\u043E\u0432: "string",
  \u0421\u0442\u0430\u0442\u044C\u044F\u0420\u0430\u0441\u0445\u043E\u0434\u043E\u0432_Type: "string",
  \u0422\u043E\u0432\u0430\u0440\u044B: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number" })
});
var PickingOrder = /* @__PURE__ */ entity("Document_\u0420\u0430\u0441\u0445\u043E\u0434\u043D\u044B\u0439\u041E\u0440\u0434\u0435\u0440\u041D\u0430\u0422\u043E\u0432\u0430\u0440\u044B", {
  ...DOCUMENT,
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u0421\u0442\u0430\u0442\u0443\u0441: "string",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u041E\u0442\u0433\u0440\u0443\u0436\u0430\u0435\u043C\u044B\u0435\u0422\u043E\u0432\u0430\u0440\u044B: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number", \u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0430_Key: "guid" }),
  \u0422\u043E\u0432\u0430\u0440\u044B\u041F\u043E\u0420\u0430\u0441\u043F\u043E\u0440\u044F\u0436\u0435\u043D\u0438\u044F\u043C: table({ \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid", \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number", \u0420\u0430\u0441\u043F\u043E\u0440\u044F\u0436\u0435\u043D\u0438\u0435: "string", \u0420\u0430\u0441\u043F\u043E\u0440\u044F\u0436\u0435\u043D\u0438\u0435_Type: "string" })
});
var TransportTask = /* @__PURE__ */ entity("Document_\u0417\u0430\u0434\u0430\u043D\u0438\u0435\u041D\u0430\u041F\u0435\u0440\u0435\u0432\u043E\u0437\u043A\u0443", {
  ...DOCUMENT,
  \u0421\u0442\u0430\u0442\u0443\u0441: "string",
  \u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F: "string",
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442_Key: "guid",
  \u0422\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442\u043D\u043E\u0435\u0421\u0440\u0435\u0434\u0441\u0442\u0432\u043E: "string",
  \u0422\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442\u043D\u043E\u0435\u0421\u0440\u0435\u0434\u0441\u0442\u0432\u043E_Type: "string",
  \u0412\u043E\u0434\u0438\u0442\u0435\u043B\u044C\u0424\u0418\u041E: "string?",
  \u0414\u0430\u0442\u0430\u0412\u0440\u0435\u043C\u044F\u0420\u0435\u0439\u0441\u0430\u041F\u043B\u0430\u043D\u0421: "date?",
  \u0420\u0430\u0441\u043F\u043E\u0440\u044F\u0436\u0435\u043D\u0438\u044F: table({ \u0420\u0430\u0441\u043F\u043E\u0440\u044F\u0436\u0435\u043D\u0438\u0435: "string", \u0420\u0430\u0441\u043F\u043E\u0440\u044F\u0436\u0435\u043D\u0438\u0435_Type: "string", \u0414\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E: "boolean" })
});
var PAYMENT_LINE = {
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u0421\u0442\u0430\u0442\u044C\u044F\u0414\u0432\u0438\u0436\u0435\u043D\u0438\u044F\u0414\u0435\u043D\u0435\u0436\u043D\u044B\u0445\u0421\u0440\u0435\u0434\u0441\u0442\u0432_Key: "guid",
  \u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435\u041F\u043B\u0430\u0442\u0435\u0436\u0430: "string",
  \u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435\u041F\u043B\u0430\u0442\u0435\u0436\u0430_Type: "string",
  \u041E\u0431\u044A\u0435\u043A\u0442\u0420\u0430\u0441\u0447\u0435\u0442\u043E\u0432_Key: "guid",
  \u0421\u0443\u043C\u043C\u0430: "number",
  \u0421\u0443\u043C\u043C\u0430\u0412\u0437\u0430\u0438\u043C\u043E\u0440\u0430\u0441\u0447\u0435\u0442\u043E\u0432: "number?",
  \u0412\u0430\u043B\u044E\u0442\u0430\u0412\u0437\u0430\u0438\u043C\u043E\u0440\u0430\u0441\u0447\u0435\u0442\u043E\u0432_Key: "guid",
  \u0421\u0442\u0430\u0432\u043A\u0430\u041D\u0414\u0421_Key: "guid",
  \u0421\u0443\u043C\u043C\u0430\u041D\u0414\u0421: "number?"
};
var IncomingPayment = /* @__PURE__ */ entity("Document_\u041F\u043E\u0441\u0442\u0443\u043F\u043B\u0435\u043D\u0438\u0435\u0411\u0435\u0437\u043D\u0430\u043B\u0438\u0447\u043D\u044B\u0445\u0414\u0435\u043D\u0435\u0436\u043D\u044B\u0445\u0421\u0440\u0435\u0434\u0441\u0442\u0432", {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u0411\u0430\u043D\u043A\u043E\u0432\u0441\u043A\u0438\u0439\u0421\u0447\u0435\u0442_Key: "guid",
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442_Key: "guid",
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u0412\u0430\u043B\u044E\u0442\u0430_Key: "guid",
  \u0425\u043E\u0437\u044F\u0439\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F\u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F: "string",
  \u0421\u0443\u043C\u043C\u0430\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "number?",
  \u041D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435\u041F\u043B\u0430\u0442\u0435\u0436\u0430: "string?",
  \u041D\u043E\u043C\u0435\u0440\u0412\u0445\u043E\u0434\u044F\u0449\u0435\u0433\u043E\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "string?",
  \u0414\u0430\u0442\u0430\u0412\u0445\u043E\u0434\u044F\u0449\u0435\u0433\u043E\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "date?",
  \u041F\u0440\u043E\u0432\u0435\u0434\u0435\u043D\u043E\u0411\u0430\u043D\u043A\u043E\u043C: "boolean",
  \u0414\u0430\u0442\u0430\u041F\u0440\u043E\u0432\u0435\u0434\u0435\u043D\u0438\u044F\u0411\u0430\u043D\u043A\u043E\u043C: "date?",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u0420\u0430\u0441\u0448\u0438\u0444\u0440\u043E\u0432\u043A\u0430\u041F\u043B\u0430\u0442\u0435\u0436\u0430: table(PAYMENT_LINE)
});
var CashReceipt = /* @__PURE__ */ entity("Document_\u041F\u0440\u0438\u0445\u043E\u0434\u043D\u044B\u0439\u041A\u0430\u0441\u0441\u043E\u0432\u044B\u0439\u041E\u0440\u0434\u0435\u0440", {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u041A\u0430\u0441\u0441\u0430_Key: "guid",
  \u041A\u0430\u0441\u0441\u0430\u041A\u041A\u041C_Key: "guid",
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442_Key: "guid",
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u0412\u0430\u043B\u044E\u0442\u0430_Key: "guid",
  \u0425\u043E\u0437\u044F\u0439\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F\u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F: "string",
  \u0421\u0443\u043C\u043C\u0430\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "number?",
  \u041F\u0440\u0438\u043D\u044F\u0442\u043E\u041E\u0442: "string?",
  \u041E\u0441\u043D\u043E\u0432\u0430\u043D\u0438\u0435: "string?",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u0420\u0430\u0441\u0448\u0438\u0444\u0440\u043E\u0432\u043A\u0430\u041F\u043B\u0430\u0442\u0435\u0436\u0430: table(PAYMENT_LINE)
});
var CardPayment = /* @__PURE__ */ entity("Document_\u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F\u041F\u043E\u041F\u043B\u0430\u0442\u0435\u0436\u043D\u043E\u0439\u041A\u0430\u0440\u0442\u0435", {
  ...DOCUMENT,
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442_Key: "guid",
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u042D\u043A\u0432\u0430\u0439\u0440\u0438\u043D\u0433\u043E\u0432\u044B\u0439\u0422\u0435\u0440\u043C\u0438\u043D\u0430\u043B_Key: "guid",
  \u0414\u043E\u0433\u043E\u0432\u043E\u0440\u042D\u043A\u0432\u0430\u0439\u0440\u0438\u043D\u0433\u0430_Key: "guid",
  \u0412\u0430\u043B\u044E\u0442\u0430_Key: "guid",
  \u0425\u043E\u0437\u044F\u0439\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F\u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F: "string",
  \u0421\u0443\u043C\u043C\u0430\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430: "number?",
  \u041E\u043F\u043B\u0430\u0442\u0430\u0412\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0430: "boolean",
  \u041A\u043E\u0434\u0410\u0432\u0442\u043E\u0440\u0438\u0437\u0430\u0446\u0438\u0438: "string?",
  \u041D\u043E\u043C\u0435\u0440\u041F\u043B\u0430\u0442\u0435\u0436\u043D\u043E\u0439\u041A\u0430\u0440\u0442\u044B: "string?",
  \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: "string?",
  \u0420\u0430\u0441\u0448\u0438\u0444\u0440\u043E\u0432\u043A\u0430\u041F\u043B\u0430\u0442\u0435\u0436\u0430: table(PAYMENT_LINE)
});
var Prices = /* @__PURE__ */ entity("InformationRegister_\u0426\u0435\u043D\u044B\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B", {
  Period: "date",
  Recorder: "string",
  Recorder_Type: "string",
  Active: "boolean",
  \u0412\u0438\u0434\u0426\u0435\u043D\u044B_Key: "guid",
  \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
  \u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0430_Key: "guid",
  \u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0430_Key: "guid",
  \u0426\u0435\u043D\u0430: "number",
  \u0412\u0430\u043B\u044E\u0442\u0430_Key: "guid"
});
var Barcodes = /* @__PURE__ */ entity("InformationRegister_\u0428\u0442\u0440\u0438\u0445\u043A\u043E\u0434\u044B\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B", {
  \u0428\u0442\u0440\u0438\u0445\u043A\u043E\u0434: "string",
  \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
  \u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0430_Key: "guid",
  \u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0430_Key: "guid"
});
var ItemLocations = /* @__PURE__ */ entity("InformationRegister_\u0420\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u0438\u0435\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B\u041F\u043E\u0421\u043A\u043B\u0430\u0434\u0441\u043A\u0438\u043C\u042F\u0447\u0435\u0439\u043A\u0430\u043C", {
  \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u041F\u043E\u043C\u0435\u0449\u0435\u043D\u0438\u0435_Key: "guid",
  \u042F\u0447\u0435\u0439\u043A\u0430_Key: "guid",
  \u041E\u0441\u043D\u043E\u0432\u043D\u0430\u044F\u042F\u0447\u0435\u0439\u043A\u0430: "boolean"
});
var FileBinaries = /* @__PURE__ */ entity("InformationRegister_\u0414\u0432\u043E\u0438\u0447\u043D\u044B\u0435\u0414\u0430\u043D\u043D\u044B\u0435\u0424\u0430\u0439\u043B\u043E\u0432", {
  \u0424\u0430\u0439\u043B_Key: "guid",
  \u0414\u0432\u043E\u0438\u0447\u043D\u044B\u0435\u0414\u0430\u043D\u043D\u044B\u0435\u0424\u0430\u0439\u043B\u0430_Base64Data: "binary"
});
var RevenueCost = /* @__PURE__ */ entity("AccumulationRegister_\u0412\u044B\u0440\u0443\u0447\u043A\u0430\u0418\u0421\u0435\u0431\u0435\u0441\u0442\u043E\u0438\u043C\u043E\u0441\u0442\u044C\u041F\u0440\u043E\u0434\u0430\u0436", {
  Recorder: "string",
  Recorder_Type: "string",
  Period: "date?",
  LineNumber: "number",
  \u0425\u043E\u0437\u044F\u0439\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F\u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F: "string",
  \u041C\u0435\u043D\u0435\u0434\u0436\u0435\u0440_Key: "guid",
  \u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430\u0423\u0447\u0435\u0442\u0430\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B_Key: "guid",
  \u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430\u0423\u0447\u0435\u0442\u0430\u041F\u043E\u041F\u0430\u0440\u0442\u043D\u0435\u0440\u0430\u043C_Key: "guid",
  \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number?",
  \u0421\u0443\u043C\u043C\u0430\u0412\u044B\u0440\u0443\u0447\u043A\u0438: "number?",
  \u0421\u0442\u043E\u0438\u043C\u043E\u0441\u0442\u044C\u0423\u043F\u0440: "number?",
  \u0414\u043E\u043F\u0420\u0430\u0441\u0445\u043E\u0434\u044B\u0423\u043F\u0440: "number?"
});
var PurchaseRegister = /* @__PURE__ */ entity("AccumulationRegister_\u0417\u0430\u043A\u0443\u043F\u043A\u0438", {
  Recorder: "string",
  Recorder_Type: "string",
  Period: "date",
  Active: "boolean",
  \u0421\u0442\u043E\u0440\u043D\u043E: "boolean",
  \u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430\u0423\u0447\u0435\u0442\u0430\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B_Key: "guid",
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number?",
  \u0421\u0443\u043C\u043C\u0430: "number?",
  \u0421\u0443\u043C\u043C\u0430\u0411\u0435\u0437\u041D\u0414\u0421: "number?",
  \u0421\u0442\u043E\u0438\u043C\u043E\u0441\u0442\u044C: "number?"
});
var WarehouseStock = /* @__PURE__ */ entity("AccumulationRegister_\u0422\u043E\u0432\u0430\u0440\u044B\u041D\u0430\u0421\u043A\u043B\u0430\u0434\u0430\u0445", {
  Recorder: "string",
  Recorder_Type: "string",
  Period: "date",
  RecordType: "string",
  Active: "boolean",
  \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
  \u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0430_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u041F\u043E\u043C\u0435\u0449\u0435\u043D\u0438\u0435_Key: "guid",
  \u0412\u041D\u0430\u043B\u0438\u0447\u0438\u0438: "number",
  /** Собрано расходным ордером, но ещё не списано реализацией */
  \u041A\u041E\u0442\u0433\u0440\u0443\u0437\u043A\u0435: "number"
});
var WarehouseBalance = /* @__PURE__ */ entity("AccumulationRegister_\u0422\u043E\u0432\u0430\u0440\u044B\u041D\u0430\u0421\u043A\u043B\u0430\u0434\u0430\u0445/Balance", {
  \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
  \u0421\u043A\u043B\u0430\u0434_Key: "guid",
  \u0412\u041D\u0430\u043B\u0438\u0447\u0438\u0438Balance: "number",
  \u041A\u041E\u0442\u0433\u0440\u0443\u0437\u043A\u0435Balance: "number"
});
var OrgStock = /* @__PURE__ */ entity("AccumulationRegister_\u0422\u043E\u0432\u0430\u0440\u044B\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0439", {
  \u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430\u0423\u0447\u0435\u0442\u0430\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B_Key: "guid",
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E: "number"
});
var OrgStockBalance = /* @__PURE__ */ entity("AccumulationRegister_\u0422\u043E\u0432\u0430\u0440\u044B\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0439/Balance", {
  \u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430\u0423\u0447\u0435\u0442\u0430\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B_Key: "guid",
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043EBalance: "number"
});
var ClientSettlements = /* @__PURE__ */ entity("AccumulationRegister_\u0420\u0430\u0441\u0447\u0435\u0442\u044B\u0421\u041A\u043B\u0438\u0435\u043D\u0442\u0430\u043C\u0438", {
  Recorder: "string",
  Recorder_Type: "string",
  Period: "date",
  RecordType: "string",
  Active: "boolean",
  \u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430\u0423\u0447\u0435\u0442\u0430\u041F\u043E\u041F\u0430\u0440\u0442\u043D\u0435\u0440\u0430\u043C_Key: "guid",
  /** Объект расчётов — заказ, договор или документ, по которому считается долг */
  \u041E\u0431\u044A\u0435\u043A\u0442\u0420\u0430\u0441\u0447\u0435\u0442\u043E\u0432_Key: "guid",
  \u0425\u043E\u0437\u044F\u0439\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F\u041E\u043F\u0435\u0440\u0430\u0446\u0438\u044F: "string",
  \u0412\u0430\u043B\u044E\u0442\u0430_Key: "guid",
  \u0421\u0443\u043C\u043C\u0430: "number?",
  \u041A\u041E\u043F\u043B\u0430\u0442\u0435: "number?",
  \u041A\u041E\u0442\u0433\u0440\u0443\u0437\u043A\u0435: "number?"
});
var Nomenclature = /* @__PURE__ */ entity("Catalog_\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430", {
  ...CATALOG,
  Code: "string",
  \u0410\u0440\u0442\u0438\u043A\u0443\u043B: "string",
  Parent_Key: "guid",
  IsFolder: "boolean",
  \u0415\u0434\u0438\u043D\u0438\u0446\u0430\u0418\u0437\u043C\u0435\u0440\u0435\u043D\u0438\u044F_Key: "guid",
  \u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C\u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0438: "boolean",
  \u041D\u0430\u0431\u043E\u0440\u0423\u043F\u0430\u043A\u043E\u0432\u043E\u043A_Key: "guid",
  \u041E\u043F\u0438\u0441\u0430\u043D\u0438\u0435: "string",
  \u041D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435\u041F\u043E\u043B\u043D\u043E\u0435: "string",
  \u0412\u0438\u0434\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B_Key: "guid",
  \u0421\u0442\u0430\u0432\u043A\u0430\u041D\u0414\u0421_Key: "guid",
  \u0422\u0438\u043F\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B: "string",
  \u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0438\u0435\u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A: "string",
  \u041A\u0430\u0447\u0435\u0441\u0442\u0432\u043E: "string",
  \u041E\u0441\u043E\u0431\u0435\u043D\u043D\u043E\u0441\u0442\u044C\u0423\u0447\u0435\u0442\u0430: "string",
  \u0412\u0430\u0440\u0438\u0430\u043D\u0442\u041E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u044F\u041F\u0440\u043E\u0434\u0430\u0436\u0438: "string",
  \u0412\u0435\u0441\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C: "boolean",
  \u0412\u0435\u0441\u0427\u0438\u0441\u043B\u0438\u0442\u0435\u043B\u044C: "number",
  \u0412\u0435\u0441\u0417\u043D\u0430\u043C\u0435\u043D\u0430\u0442\u0435\u043B\u044C: "number",
  \u0412\u0435\u0441\u0415\u0434\u0438\u043D\u0438\u0446\u0430\u0418\u0437\u043C\u0435\u0440\u0435\u043D\u0438\u044F_Key: "guid",
  \u041E\u0431\u044A\u0435\u043C\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C: "boolean",
  \u041E\u0431\u044A\u0435\u043C\u0427\u0438\u0441\u043B\u0438\u0442\u0435\u043B\u044C: "number",
  \u041E\u0431\u044A\u0435\u043C\u0417\u043D\u0430\u043C\u0435\u043D\u0430\u0442\u0435\u043B\u044C: "number",
  \u041E\u0431\u044A\u0435\u043C\u0415\u0434\u0438\u043D\u0438\u0446\u0430\u0418\u0437\u043C\u0435\u0440\u0435\u043D\u0438\u044F_Key: "guid",
  \u0415\u0434\u0438\u043D\u0438\u0446\u0430\u0414\u043B\u044F\u041E\u0442\u0447\u0435\u0442\u043E\u0432_Key: "guid",
  \u041A\u043E\u044D\u0444\u0444\u0438\u0446\u0438\u0435\u043D\u0442\u0415\u0434\u0438\u043D\u0438\u0446\u044B\u0414\u043B\u044F\u041E\u0442\u0447\u0435\u0442\u043E\u0432: "number"
});
var NomenclatureKinds = /* @__PURE__ */ entity("Catalog_\u0412\u0438\u0434\u044B\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B", {
  ...CATALOG,
  Parent_Key: "guid",
  IsFolder: "boolean",
  \u0422\u0438\u043F\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B: "string"
});
var Packages = /* @__PURE__ */ entity("Catalog_\u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0438\u0415\u0434\u0438\u043D\u0438\u0446\u044B\u0418\u0437\u043C\u0435\u0440\u0435\u043D\u0438\u044F", {
  ...CATALOG,
  Owner: "string",
  Owner_Type: "string",
  \u0427\u0438\u0441\u043B\u0438\u0442\u0435\u043B\u044C: "number",
  \u0417\u043D\u0430\u043C\u0435\u043D\u0430\u0442\u0435\u043B\u044C: "number",
  \u0415\u0434\u0438\u043D\u0438\u0446\u0430\u0418\u0437\u043C\u0435\u0440\u0435\u043D\u0438\u044F_Key: "guid",
  \u0422\u0438\u043F\u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0438: "string",
  \u0422\u0438\u043F\u0418\u0437\u043C\u0435\u0440\u044F\u0435\u043C\u043E\u0439\u0412\u0435\u043B\u0438\u0447\u0438\u043D\u044B: "string"
});
var Partners = /* @__PURE__ */ entity("Catalog_\u041F\u0430\u0440\u0442\u043D\u0435\u0440\u044B", { ...CATALOG, Code: "string", Parent_Key: "guid", \u041D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435\u041F\u043E\u043B\u043D\u043E\u0435: "string", \u041A\u043B\u0438\u0435\u043D\u0442: "boolean", \u041F\u043E\u0441\u0442\u0430\u0432\u0449\u0438\u043A: "boolean" });
var Counterparties = /* @__PURE__ */ entity("Catalog_\u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442\u044B", { ...CATALOG, \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid", \u041D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435\u041F\u043E\u043B\u043D\u043E\u0435: "string", \u0418\u041D\u041D: "string", \u041A\u041F\u041F: "string", \u042E\u0440\u0424\u0438\u0437\u041B\u0438\u0446\u043E: "string" });
var Contracts = /* @__PURE__ */ entity("Catalog_\u0414\u043E\u0433\u043E\u0432\u043E\u0440\u044B\u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442\u043E\u0432", {
  ...CATALOG,
  \u041D\u043E\u043C\u0435\u0440: "string",
  \u0414\u0430\u0442\u0430: "date",
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid",
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442_Key: "guid",
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u0422\u0438\u043F\u0414\u043E\u0433\u043E\u0432\u043E\u0440\u0430: "string",
  \u0421\u0442\u0430\u0442\u0443\u0441: "string",
  \u0412\u0430\u043B\u044E\u0442\u0430\u0412\u0437\u0430\u0438\u043C\u043E\u0440\u0430\u0441\u0447\u0435\u0442\u043E\u0432_Key: "guid"
});
var Agreements = /* @__PURE__ */ entity("Catalog_\u0421\u043E\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F\u0421\u041A\u043B\u0438\u0435\u043D\u0442\u0430\u043C\u0438", { ...CATALOG, \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid", \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid", \u0412\u0438\u0434\u0426\u0435\u043D_Key: "guid", \u0421\u0442\u0430\u0442\u0443\u0441: "string" });
var Organizations = /* @__PURE__ */ entity("Catalog_\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438", { ...CATALOG, \u041D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435\u041F\u043E\u043B\u043D\u043E\u0435: "string", \u0418\u041D\u041D: "string", \u041A\u041F\u041F: "string" });
var Warehouses = /* @__PURE__ */ entity("Catalog_\u0421\u043A\u043B\u0430\u0434\u044B", { ...CATALOG, Parent_Key: "guid", IsFolder: "boolean", \u0422\u0438\u043F\u0421\u043A\u043B\u0430\u0434\u0430: "string", \u041F\u043E\u0434\u0440\u0430\u0437\u0434\u0435\u043B\u0435\u043D\u0438\u0435_Key: "guid" });
var Cashboxes = /* @__PURE__ */ entity("Catalog_\u041A\u0430\u0441\u0441\u044B", { ...CATALOG, Owner_Key: "guid", \u0412\u0430\u043B\u044E\u0442\u0430\u0414\u0435\u043D\u0435\u0436\u043D\u044B\u0445\u0421\u0440\u0435\u0434\u0441\u0442\u0432_Key: "guid" });
var CashRegisters = /* @__PURE__ */ entity("Catalog_\u041A\u0430\u0441\u0441\u044B\u041A\u041A\u041C", { ...CATALOG, Owner_Key: "guid", \u0421\u043A\u043B\u0430\u0434_Key: "guid", \u0422\u0438\u043F\u041A\u0430\u0441\u0441\u044B: "string", \u0412\u0430\u043B\u044E\u0442\u0430\u0414\u0435\u043D\u0435\u0436\u043D\u044B\u0445\u0421\u0440\u0435\u0434\u0441\u0442\u0432_Key: "guid" });
var BankAccounts = /* @__PURE__ */ entity("Catalog_\u0411\u0430\u043D\u043A\u043E\u0432\u0441\u043A\u0438\u0435\u0421\u0447\u0435\u0442\u0430\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0439", { ...CATALOG, Owner_Key: "guid", \u041D\u043E\u043C\u0435\u0440\u0421\u0447\u0435\u0442\u0430: "string", \u0412\u0430\u043B\u044E\u0442\u0430\u0414\u0435\u043D\u0435\u0436\u043D\u044B\u0445\u0421\u0440\u0435\u0434\u0441\u0442\u0432_Key: "guid" });
var Currencies = /* @__PURE__ */ entity("Catalog_\u0412\u0430\u043B\u044E\u0442\u044B", { ...CATALOG, Code: "string" });
var VatRates = /* @__PURE__ */ entity("Catalog_\u0421\u0442\u0430\u0432\u043A\u0438\u041D\u0414\u0421", { ...CATALOG, \u0421\u0442\u0430\u0432\u043A\u0430: "number", \u041F\u0435\u0440\u0435\u0447\u0438\u0441\u043B\u0435\u043D\u0438\u0435\u0421\u0442\u0430\u0432\u043A\u0430\u041D\u0414\u0421: "string" });
var PriceTypes = /* @__PURE__ */ entity("Catalog_\u0412\u0438\u0434\u044B\u0426\u0435\u043D", { ...CATALOG });
var Users = /* @__PURE__ */ entity("Catalog_\u041F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0438", { ...CATALOG, \u041D\u0435\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u0435\u043D: "boolean", \u0421\u043B\u0443\u0436\u0435\u0431\u043D\u044B\u0439: "boolean" });
var Cells = /* @__PURE__ */ entity("Catalog_\u0421\u043A\u043B\u0430\u0434\u0441\u043A\u0438\u0435\u042F\u0447\u0435\u0439\u043A\u0438", { ...CATALOG, Code: "string", Owner_Key: "guid", Parent_Key: "guid", IsFolder: "boolean" });
var SupplierNomenclature = /* @__PURE__ */ entity("Catalog_\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430\u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442\u043E\u0432", {
  ...CATALOG,
  Owner_Key: "guid",
  \u0410\u0440\u0442\u0438\u043A\u0443\u043B: "string",
  \u0428\u0442\u0440\u0438\u0445\u043A\u043E\u0434: "string",
  \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
  \u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0430_Key: "guid",
  \u0423\u043F\u0430\u043A\u043E\u0432\u043A\u0430_Key: "guid",
  \u041D\u0435\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u0435\u043D: "boolean"
});
var NomenclatureAnalyticsKeys = /* @__PURE__ */ entity("Catalog_\u041A\u043B\u044E\u0447\u0438\u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0438\u0423\u0447\u0435\u0442\u0430\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u044B", {
  ...CATALOG,
  \u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430_Key: "guid",
  \u0425\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0441\u0442\u0438\u043A\u0430_Key: "guid",
  \u041C\u0435\u0441\u0442\u043E\u0425\u0440\u0430\u043D\u0435\u043D\u0438\u044F: "string",
  \u041C\u0435\u0441\u0442\u043E\u0425\u0440\u0430\u043D\u0435\u043D\u0438\u044F_Type: "string"
});
var PartnerAnalyticsKeys = /* @__PURE__ */ entity("Catalog_\u041A\u043B\u044E\u0447\u0438\u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0438\u0423\u0447\u0435\u0442\u0430\u041F\u043E\u041F\u0430\u0440\u0442\u043D\u0435\u0440\u0430\u043C", {
  ...CATALOG,
  \u041F\u0430\u0440\u0442\u043D\u0435\u0440_Key: "guid",
  \u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442: "string",
  \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F_Key: "guid"
});
var DeliveryZones = /* @__PURE__ */ entity("Catalog_\u0417\u043E\u043D\u044B\u0414\u043E\u0441\u0442\u0430\u0432\u043A\u0438", { ...CATALOG });
var Vehicles = /* @__PURE__ */ entity("Catalog_\u0422\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442\u043D\u044B\u0435\u0421\u0440\u0435\u0434\u0441\u0442\u0432\u0430", { ...CATALOG });
var ItemFiles = /* @__PURE__ */ entity("Catalog_\u041D\u043E\u043C\u0435\u043D\u043A\u043B\u0430\u0442\u0443\u0440\u0430\u041F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u043D\u044B\u0435\u0424\u0430\u0439\u043B\u044B", {
  ...CATALOG,
  IsFolder: "boolean",
  \u0412\u043B\u0430\u0434\u0435\u043B\u0435\u0446\u0424\u0430\u0439\u043B\u0430_Key: "guid",
  \u0420\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u0438\u0435: "string",
  \u0418\u043D\u0434\u0435\u043A\u0441\u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0438: "number",
  \u0424\u0430\u0439\u043B\u0425\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435_Base64Data: "binary"
});
var IncomeArticles = /* @__PURE__ */ entity("ChartOfCharacteristicTypes_\u0421\u0442\u0430\u0442\u044C\u0438\u0414\u043E\u0445\u043E\u0434\u043E\u0432", { ...CATALOG, IsFolder: "boolean" });
var ExpenseArticles = /* @__PURE__ */ entity("ChartOfCharacteristicTypes_\u0421\u0442\u0430\u0442\u044C\u0438\u0420\u0430\u0441\u0445\u043E\u0434\u043E\u0432", { ...CATALOG, IsFolder: "boolean" });
var UT11 = [
  SaleDoc,
  ReturnDoc,
  CustomerOrder,
  ReturnRequestDoc,
  RetailSalesReport,
  PurchaseDoc,
  PurchaseLine,
  TransferDoc,
  MoveDoc,
  InternalConsumption,
  SurplusAct,
  ShortageAct,
  PickingOrder,
  TransportTask,
  IncomingPayment,
  CashReceipt,
  CardPayment,
  Prices,
  Barcodes,
  ItemLocations,
  FileBinaries,
  RevenueCost,
  PurchaseRegister,
  WarehouseStock,
  WarehouseBalance,
  OrgStock,
  OrgStockBalance,
  ClientSettlements,
  Nomenclature,
  NomenclatureKinds,
  Packages,
  Partners,
  Counterparties,
  Contracts,
  Agreements,
  Organizations,
  Warehouses,
  Cashboxes,
  CashRegisters,
  BankAccounts,
  Currencies,
  VatRates,
  PriceTypes,
  Users,
  Cells,
  SupplierNomenclature,
  NomenclatureAnalyticsKeys,
  PartnerAnalyticsKeys,
  DeliveryZones,
  Vehicles,
  ItemFiles,
  IncomeArticles,
  ExpenseArticles
];

export { Agreements, BankAccounts, Barcodes, CardPayment, CashReceipt, CashRegisters, Cashboxes, Cells, ClientSettlements, Contracts, Counterparties, Currencies, CustomerOrder, DeliveryZones, ExpenseArticles, FileBinaries, IncomeArticles, IncomingPayment, InternalConsumption, ItemFiles, ItemLocations, MoveDoc, Nomenclature, NomenclatureAnalyticsKeys, NomenclatureKinds, OdataClient, OdataError, OdataMetadata, OnecQuery, OrgStock, OrgStockBalance, Organizations, Packages, PartnerAnalyticsKeys, Partners, PickingOrder, PriceTypes, Prices, PurchaseDoc, PurchaseLine, PurchaseRegister, RetailSalesReport, ReturnDoc, ReturnRequestDoc, RevenueCost, SaleDoc, ShortageAct, SupplierNomenclature, SurplusAct, TransferDoc, TransportTask, UT11, Users, VatRates, Vehicles, WarehouseBalance, WarehouseStock, Warehouses, all, anyGuid, anyText, baseSet, between, byKey, checkEntities, checkEntity, chunkForUrl, createOdataClient, createQuery, entity, eqGuid, eqRecorder, eqText, extend, odataDate, odataString, parseMetadata, parseODataError, recordTypeOf, recorderType, table, toBase64 };
