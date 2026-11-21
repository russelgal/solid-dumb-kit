/**
 * Контракты 1С:Управление торговлей, редакция 11.
 *
 * Сюда попадают только поля, реально существующие в базах (сверено по
 * `$metadata`), и только ходовые — описывать все сотни реквизитов незачем.
 * Свои реквизиты и расширения конфигурации добавляются через `extend`,
 * свои сущности — через `entity`.
 *
 * Сверено по `$metadata` двух баз разных релизов: УТ 11.5.22 (154 опубликованных
 * набора) и база более нового релиза (967 наборов). Из 131 общего набора у 43
 * состав полей разный: новые реквизиты, поле, переехавшее из ссылки в составную
 * ссылку, снятое поле, переименованное в `Удалить…`. Поля, которых нет в части
 * релизов, — в `versioned`. Сверить с СВОЕЙ базой:
 * `checkEntities(await client.metadata(), UT11)`.
 *
 * Чего в метаданных нет и что нужно знать:
 * - у документов составная ссылка — два поля (`ЗаказКлиента` + `ЗаказКлиента_Type`),
 *   в `$filter` она не годится;
 * - `Period` и измерения записи регистра лежат в плоском `…_RecordType`
 *   (`from(X).records()`), у самого регистра наверху только `Recorder` и `RecordSet`;
 * - остатки — виртуальная таблица `<регистр>/Balance`, ресурсы с суффиксом `Balance`;
 * - статьи доходов и расходов — планы видов характеристик, не справочники.
 */
import { entity, table } from './entity'

// --- общие куски ---

const CATALOG = { Ref_Key: 'guid', Description: 'string', DeletionMark: 'boolean' } as const
const DOCUMENT = { Ref_Key: 'guid', Number: 'string', Date: 'date', Posted: 'boolean', DeletionMark: 'boolean' } as const

// --- Документы: продажи ---

/** Реализация товаров и услуг — продажа клиенту */
export const SaleDoc = /* @__PURE__ */ entity('Document_РеализацияТоваровУслуг', {
  ...DOCUMENT,
  Организация_Key: 'guid',
  Склад_Key: 'guid',
  Контрагент_Key: 'guid',
  Партнер_Key: 'guid',
  Договор_Key: 'guid',
  Соглашение_Key: 'guid',
  Менеджер_Key: 'guid',
  Валюта_Key: 'guid',
  ХозяйственнаяОперация: 'string',
  ЦенаВключаетНДС: 'boolean',
  НалогообложениеНДС: 'string',
  СуммаДокумента: 'number?',
  Комментарий: 'string?',
  /** Заказ-распоряжение из шапки (составной тип — в `$filter` не годится) */
  ЗаказКлиента: 'string',
  ЗаказКлиента_Type: 'string',
  Товары: table({
    Номенклатура_Key: 'guid',
    Характеристика_Key: 'guid',
    Упаковка_Key: 'guid',
    КоличествоУпаковок: 'number',
    Количество: 'number',
    ВидЦены_Key: 'guid',
    Цена: 'number?',
    Сумма: 'number?',
    СтавкаНДС_Key: 'guid',
    СуммаНДС: 'number?',
    СуммаСНДС: 'number?',
    Склад_Key: 'guid',
  }),
})

/** Возврат товаров от клиента: партнёр лежит в `КлиентПартнер_Key`, а не в `Партнер_Key` */
export const ReturnDoc = /* @__PURE__ */ entity('Document_ВозвратТоваровОтКлиента', {
  ...DOCUMENT,
  Контрагент_Key: 'guid',
  КлиентПартнер_Key: 'guid',
  Менеджер_Key: 'guid',
  СуммаДокумента: 'number?',
  Комментарий: 'string?',
  Товары: table({ Номенклатура_Key: 'guid', Количество: 'number', Сумма: 'number?' }),
})

/** Шапка документа-основания отбора: у заказа клиента и заявки на возврат она одинаковая */
const ORDER_BASIS = {
  ...DOCUMENT,
  Статус: 'string',
  Контрагент_Key: 'guid',
  Менеджер_Key: 'guid',
  Комментарий: 'string?',
  АдресДоставки: 'string?',
  ЗонаДоставки_Key: 'guid',
} as const

/** Заказ клиента */
export const CustomerOrder = /* @__PURE__ */ entity('Document_ЗаказКлиента', {
  ...ORDER_BASIS,
  Организация_Key: 'guid',
  Партнер_Key: 'guid',
  Склад_Key: 'guid',
  СуммаДокумента: 'number?',
  Товары: table({ Номенклатура_Key: 'guid', Количество: 'number', Цена: 'number?', Сумма: 'number?', Отменено: 'boolean' }),
})

/** Заявка на возврат товаров от клиента: табличная часть своя — `ВозвращаемыеТовары`, поля `Товары` нет */
export const ReturnRequestDoc = /* @__PURE__ */ entity('Document_ЗаявкаНаВозвратТоваровОтКлиента', {
  ...ORDER_BASIS,
  ВозвращаемыеТовары: table({ Номенклатура_Key: 'guid', Количество: 'number' }),
})

/** Отчёт о розничных продажах — итог кассовой смены */
export const RetailSalesReport = /* @__PURE__ */ entity('Document_ОтчетОРозничныхПродажах', {
  ...DOCUMENT,
  Организация_Key: 'guid',
  Склад_Key: 'guid',
  КассаККМ_Key: 'guid',
  КассоваяСмена_Key: 'guid',
  СуммаДокумента: 'number?',
  Комментарий: 'string?',
  Товары: table({ Номенклатура_Key: 'guid', Количество: 'number', Цена: 'number?', Сумма: 'number?' }),
})

// --- Документы: закупки и склад ---

/** Приобретение товаров и услуг — закупка у поставщика */
export const PurchaseDoc = /* @__PURE__ */ entity('Document_ПриобретениеТоваровУслуг', {
  ...DOCUMENT,
  Организация_Key: 'guid',
  Склад_Key: 'guid',
  Контрагент_Key: 'guid',
  Партнер_Key: 'guid',
  Договор_Key: 'guid',
  Валюта_Key: 'guid',
  ХозяйственнаяОперация: 'string',
  НомерВходящегоДокумента: 'string?',
  ДатаВходящегоДокумента: 'date?',
  СуммаДокумента: 'number?',
  Комментарий: 'string?',
  Товары: table({
    Номенклатура_Key: 'guid',
    Характеристика_Key: 'guid',
    Упаковка_Key: 'guid',
    КоличествоУпаковок: 'number?',
    Количество: 'number?',
    Цена: 'number?',
    Сумма: 'number?',
    СтавкаНДС_Key: 'guid',
    СуммаНДС: 'number?',
    СуммаСНДС: 'number?',
  }),
})

/** Строки приобретений отдельной сущностью — для добора цен по номенклатуре */
export const PurchaseLine = /* @__PURE__ */ entity('Document_ПриобретениеТоваровУслуг_Товары', {
  Ref_Key: 'guid',
  Номенклатура_Key: 'guid',
  Цена: 'number?',
  Количество: 'number?',
  Сумма: 'number?',
})

/** Передача товаров между организациями — перекидка между своими юрлицами */
export const TransferDoc = /* @__PURE__ */ entity('Document_ПередачаТоваровМеждуОрганизациями', {
  ...DOCUMENT,
  Организация_Key: 'guid',
  ОрганизацияПолучатель_Key: 'guid',
  СуммаДокумента: 'number?',
  Комментарий: 'string?',
  Товары: table({ Номенклатура_Key: 'guid', Количество: 'number?', Цена: 'number?', Сумма: 'number?' }),
})

/** Перемещение товаров между складами */
export const MoveDoc = /* @__PURE__ */ entity('Document_ПеремещениеТоваров', {
  ...DOCUMENT,
  Организация_Key: 'guid',
  СкладОтправитель_Key: 'guid',
  СкладПолучатель_Key: 'guid',
  Комментарий: 'string?',
  Товары: table({ Номенклатура_Key: 'guid', Характеристика_Key: 'guid', Упаковка_Key: 'guid', КоличествоУпаковок: 'number?', Количество: 'number' }),
})

/**
 * Внутреннее потребление — расход на нужды (кухня, хозяйство). Статья
 * расходов в строке — составная ссылка.
 */
export const InternalConsumption = /* @__PURE__ */ entity('Document_ВнутреннееПотребление', {
  ...DOCUMENT,
  Организация_Key: 'guid',
  Подразделение_Key: 'guid',
  Склад_Key: 'guid',
  ХозяйственнаяОперация: 'string',
  Статус: 'string',
  Ответственный_Key: 'guid',
  Комментарий: 'string?',
  /** Основание в 11.5.22 — ссылка на документ… */
  ДокументОснование_Key: 'guid',
  /** …а в новых релизах — составная ссылка */
  ДокументОснование: 'string',
  ДокументОснование_Type: 'string',
  Товары: table({
    Номенклатура_Key: 'guid',
    Характеристика_Key: 'guid',
    Упаковка_Key: 'guid',
    КоличествоУпаковок: 'number?',
    Количество: 'number',
    СтатьяРасходов: 'string',
    СтатьяРасходов_Type: 'string',
    АналитикаРасходов: 'string',
    АналитикаРасходов_Type: 'string',
  }),
}, { versioned: ['ДокументОснование_Key', 'ДокументОснование', 'ДокументОснование_Type'] })

/**
 * Акты пересчёта. У оприходования статья дохода — простая ссылка, у списания
 * статья расхода составная; цен в строках списания нет — себестоимость
 * считает 1С при проведении.
 */
const ACT = {
  ...DOCUMENT,
  Организация_Key: 'guid',
  Склад_Key: 'guid',
  ВидЦены_Key: 'guid',
  Комментарий: 'string?',
} as const

/** Оприходование излишков товаров */
export const SurplusAct = /* @__PURE__ */ entity('Document_ОприходованиеИзлишковТоваров', {
  ...ACT,
  СтатьяДоходов_Key: 'guid',
  Товары: table({ Номенклатура_Key: 'guid', Количество: 'number', Цена: 'number?', Сумма: 'number?' }),
})

/** Списание недостач товаров (порча, недостача) */
export const ShortageAct = /* @__PURE__ */ entity('Document_СписаниеНедостачТоваров', {
  ...ACT,
  СтатьяРасходов: 'string',
  СтатьяРасходов_Type: 'string',
  Товары: table({ Номенклатура_Key: 'guid', Количество: 'number' }),
})

/**
 * Расходный ордер на товары — задание на отбор. `ОтгружаемыеТовары` — что
 * собирать (1С дробит позицию на строки-упаковки), `ТоварыПоРаспоряжениям` —
 * по каким основаниям.
 */
export const PickingOrder = /* @__PURE__ */ entity('Document_РасходныйОрдерНаТовары', {
  ...DOCUMENT,
  Склад_Key: 'guid',
  Статус: 'string',
  Комментарий: 'string?',
  ОтгружаемыеТовары: table({ Номенклатура_Key: 'guid', Количество: 'number', Упаковка_Key: 'guid' }),
  ТоварыПоРаспоряжениям: table({ Номенклатура_Key: 'guid', Количество: 'number', Распоряжение: 'string', Распоряжение_Type: 'string' }),
})

/**
 * Задание на перевозку — рейс доставки. `ТранспортноеСредство` — СОСТАВНАЯ
 * ссылка, поля `ТранспортноеСредство_Key` нет. `Операция = СоСклада` —
 * доставка от нас.
 */
export const TransportTask = /* @__PURE__ */ entity('Document_ЗаданиеНаПеревозку', {
  ...DOCUMENT,
  Статус: 'string',
  Операция: 'string',
  Контрагент_Key: 'guid',
  ТранспортноеСредство: 'string',
  ТранспортноеСредство_Type: 'string',
  ВодительФИО: 'string?',
  ДатаВремяРейсаПланС: 'date?',
  Распоряжения: table({ Распоряжение: 'string', Распоряжение_Type: 'string', Доставлено: 'boolean' }),
})

// --- Документы: деньги ---

/** Строка расшифровки платежа: основание — составная ссылка (заказ, реализация) */
const PAYMENT_LINE = {
  Партнер_Key: 'guid',
  СтатьяДвиженияДенежныхСредств_Key: 'guid',
  ОснованиеПлатежа: 'string',
  ОснованиеПлатежа_Type: 'string',
  ОбъектРасчетов_Key: 'guid',
  Сумма: 'number',
  СуммаВзаиморасчетов: 'number?',
  ВалютаВзаиморасчетов_Key: 'guid',
  СтавкаНДС_Key: 'guid',
  СуммаНДС: 'number?',
} as const

/**
 * Поступление безналичных денежных средств — оплата клиента на счёт. Без
 * `ПроведеноБанком` с датой 1С считает деньги «в пути» и долг не гасит.
 */
export const IncomingPayment = /* @__PURE__ */ entity('Document_ПоступлениеБезналичныхДенежныхСредств', {
  ...DOCUMENT,
  Организация_Key: 'guid',
  БанковскийСчет_Key: 'guid',
  Контрагент_Key: 'guid',
  Партнер_Key: 'guid',
  Валюта_Key: 'guid',
  ХозяйственнаяОперация: 'string',
  СуммаДокумента: 'number?',
  НазначениеПлатежа: 'string?',
  НомерВходящегоДокумента: 'string?',
  ДатаВходящегоДокумента: 'date?',
  ПроведеноБанком: 'boolean',
  ДатаПроведенияБанком: 'date?',
  Комментарий: 'string?',
  РасшифровкаПлатежа: table(PAYMENT_LINE),
})

/** Приходный кассовый ордер — наличные в кассу */
export const CashReceipt = /* @__PURE__ */ entity('Document_ПриходныйКассовыйОрдер', {
  ...DOCUMENT,
  Организация_Key: 'guid',
  Касса_Key: 'guid',
  КассаККМ_Key: 'guid',
  Контрагент_Key: 'guid',
  Партнер_Key: 'guid',
  Валюта_Key: 'guid',
  ХозяйственнаяОперация: 'string',
  СуммаДокумента: 'number?',
  ПринятоОт: 'string?',
  Основание: 'string?',
  Комментарий: 'string?',
  РасшифровкаПлатежа: table(PAYMENT_LINE),
})

/** Операция по платёжной карте — эквайринг */
export const CardPayment = /* @__PURE__ */ entity('Document_ОперацияПоПлатежнойКарте', {
  ...DOCUMENT,
  Организация_Key: 'guid',
  Контрагент_Key: 'guid',
  Партнер_Key: 'guid',
  ЭквайринговыйТерминал_Key: 'guid',
  ДоговорЭквайринга_Key: 'guid',
  Валюта_Key: 'guid',
  ХозяйственнаяОперация: 'string',
  СуммаДокумента: 'number?',
  ОплатаВыполнена: 'boolean',
  КодАвторизации: 'string?',
  НомерПлатежнойКарты: 'string?',
  Комментарий: 'string?',
  РасшифровкаПлатежа: table(PAYMENT_LINE),
})

// --- Регистры ---

/** Цены номенклатуры (регистр сведений): `SliceLast` — действующие цены */
export const Prices = /* @__PURE__ */ entity('InformationRegister_ЦеныНоменклатуры', {
  Period: 'date',
  Recorder: 'string',
  Recorder_Type: 'string',
  Active: 'boolean',
  ВидЦены_Key: 'guid',
  Номенклатура_Key: 'guid',
  Характеристика_Key: 'guid',
  Упаковка_Key: 'guid',
  Цена: 'number',
  Валюта_Key: 'guid',
})

/** Штрихкоды номенклатуры */
export const Barcodes = /* @__PURE__ */ entity('InformationRegister_ШтрихкодыНоменклатуры', {
  Штрихкод: 'string',
  Номенклатура_Key: 'guid',
  Упаковка_Key: 'guid',
  Характеристика_Key: 'guid',
})

/**
 * Размещение номенклатуры по складским ячейкам. Ключ составной — все четыре
 * измерения нужны для DELETE; двух основных ячеек 1С не допускает.
 */
export const ItemLocations = /* @__PURE__ */ entity('InformationRegister_РазмещениеНоменклатурыПоСкладскимЯчейкам', {
  Номенклатура_Key: 'guid',
  Склад_Key: 'guid',
  Помещение_Key: 'guid',
  Ячейка_Key: 'guid',
  ОсновнаяЯчейка: 'boolean',
})

/** Хранилище двоичных данных файлов — включено в OData не у всех */
export const FileBinaries = /* @__PURE__ */ entity('InformationRegister_ДвоичныеДанныеФайлов', {
  Файл_Key: 'guid',
  ДвоичныеДанныеФайла_Base64Data: 'binary',
})

/**
 * Выручка и себестоимость продаж — плоская запись (`records()`). Номенклатура
 * и партнёр — через ключи аналитики.
 */
export const RevenueCost = /* @__PURE__ */ entity('AccumulationRegister_ВыручкаИСебестоимостьПродаж', {
  Recorder: 'string',
  Recorder_Type: 'string',
  Period: 'date?',
  LineNumber: 'number',
  ХозяйственнаяОперация: 'string',
  Менеджер_Key: 'guid',
  АналитикаУчетаНоменклатуры_Key: 'guid',
  АналитикаУчетаПоПартнерам_Key: 'guid',
  Количество: 'number?',
  СуммаВыручки: 'number?',
  СтоимостьУпр: 'number?',
  ДопРасходыУпр: 'number?',
})

/** Закупки — плоская запись: одна на строку приобретения, `Period` — дата документа */
export const PurchaseRegister = /* @__PURE__ */ entity('AccumulationRegister_Закупки', {
  Recorder: 'string',
  Recorder_Type: 'string',
  Period: 'date',
  Active: 'boolean',
  Сторно: 'boolean',
  АналитикаУчетаНоменклатуры_Key: 'guid',
  Организация_Key: 'guid',
  Партнер_Key: 'guid',
  Количество: 'number?',
  Сумма: 'number?',
  СуммаБезНДС: 'number?',
  Стоимость: 'number?',
})

/** Товары на складах — движения (плоская запись `records()`) */
export const WarehouseStock = /* @__PURE__ */ entity('AccumulationRegister_ТоварыНаСкладах', {
  Recorder: 'string',
  Recorder_Type: 'string',
  Period: 'date',
  RecordType: 'string',
  Active: 'boolean',
  Номенклатура_Key: 'guid',
  Характеристика_Key: 'guid',
  Склад_Key: 'guid',
  Помещение_Key: 'guid',
  ВНаличии: 'number',
  /** Собрано расходным ордером, но ещё не списано реализацией */
  КОтгрузке: 'number',
})

/** Остатки товаров на складах: физический остаток = «в наличии» − «к отгрузке» */
export const WarehouseBalance = /* @__PURE__ */ entity('AccumulationRegister_ТоварыНаСкладах/Balance', {
  Номенклатура_Key: 'guid',
  Склад_Key: 'guid',
  ВНаличииBalance: 'number',
  КОтгрузкеBalance: 'number',
})

/** Товары организаций — остатки в разрезе юрлиц (по ключам аналитики) */
export const OrgStock = /* @__PURE__ */ entity('AccumulationRegister_ТоварыОрганизаций', {
  АналитикаУчетаНоменклатуры_Key: 'guid',
  Организация_Key: 'guid',
  Количество: 'number',
})

export const OrgStockBalance = /* @__PURE__ */ entity('AccumulationRegister_ТоварыОрганизаций/Balance', {
  АналитикаУчетаНоменклатуры_Key: 'guid',
  Организация_Key: 'guid',
  КоличествоBalance: 'number',
})

/** Расчёты с клиентами — долги и авансы */
export const ClientSettlements = /* @__PURE__ */ entity('AccumulationRegister_РасчетыСКлиентами', {
  Recorder: 'string',
  Recorder_Type: 'string',
  Period: 'date',
  RecordType: 'string',
  Active: 'boolean',
  АналитикаУчетаПоПартнерам_Key: 'guid',
  /** Объект расчётов — заказ, договор или документ, по которому считается долг */
  ОбъектРасчетов_Key: 'guid',
  ХозяйственнаяОперация: 'string',
  Валюта_Key: 'guid',
  Сумма: 'number?',
  КОплате: 'number?',
  КОтгрузке: 'number?',
})

// --- Справочники ---

/** Номенклатура: иерархическая, `Parent_Key` — группа (элемент с `IsFolder`) */
export const Nomenclature = /* @__PURE__ */ entity('Catalog_Номенклатура', {
  ...CATALOG,
  Code: 'string',
  Артикул: 'string',
  Parent_Key: 'guid',
  IsFolder: 'boolean',
  ЕдиницаИзмерения_Key: 'guid',
  ИспользоватьУпаковки: 'boolean',
  НаборУпаковок_Key: 'guid',
  Описание: 'string',
  НаименованиеПолное: 'string',
  ВидНоменклатуры_Key: 'guid',
  СтавкаНДС_Key: 'guid',
  ТипНоменклатуры: 'string',
  ИспользованиеХарактеристик: 'string',
  Качество: 'string',
  ОсобенностьУчета: 'string',
  ВариантОформленияПродажи: 'string',
  ВесИспользовать: 'boolean',
  ВесЧислитель: 'number',
  ВесЗнаменатель: 'number',
  ВесЕдиницаИзмерения_Key: 'guid',
  ОбъемИспользовать: 'boolean',
  ОбъемЧислитель: 'number',
  ОбъемЗнаменатель: 'number',
  ОбъемЕдиницаИзмерения_Key: 'guid',
  ЕдиницаДляОтчетов_Key: 'guid',
  КоэффициентЕдиницыДляОтчетов: 'number',
})

/** Виды номенклатуры */
export const NomenclatureKinds = /* @__PURE__ */ entity('Catalog_ВидыНоменклатуры', {
  ...CATALOG,
  Parent_Key: 'guid',
  IsFolder: 'boolean',
  ТипНоменклатуры: 'string',
})

/** Упаковки и единицы измерения; владелец — номенклатура или набор */
export const Packages = /* @__PURE__ */ entity('Catalog_УпаковкиЕдиницыИзмерения', {
  ...CATALOG,
  Owner: 'string',
  Owner_Type: 'string',
  Числитель: 'number',
  Знаменатель: 'number',
  ЕдиницаИзмерения_Key: 'guid',
  ТипУпаковки: 'string',
  ТипИзмеряемойВеличины: 'string',
})

export const Partners = /* @__PURE__ */ entity('Catalog_Партнеры', { ...CATALOG, Code: 'string', Parent_Key: 'guid', НаименованиеПолное: 'string', Клиент: 'boolean', Поставщик: 'boolean' })

export const Counterparties = /* @__PURE__ */ entity('Catalog_Контрагенты', { ...CATALOG, Партнер_Key: 'guid', НаименованиеПолное: 'string', ИНН: 'string', КПП: 'string', ЮрФизЛицо: 'string' })

/** Договоры с контрагентами */
export const Contracts = /* @__PURE__ */ entity('Catalog_ДоговорыКонтрагентов', {
  ...CATALOG,
  Номер: 'string',
  Дата: 'date',
  Организация_Key: 'guid',
  Контрагент_Key: 'guid',
  Партнер_Key: 'guid',
  ТипДоговора: 'string',
  Статус: 'string',
  ВалютаВзаиморасчетов_Key: 'guid',
})

/** Соглашения с клиентами (условия продаж, вид цены) */
export const Agreements = /* @__PURE__ */ entity('Catalog_СоглашенияСКлиентами', { ...CATALOG, Партнер_Key: 'guid', Организация_Key: 'guid', ВидЦен_Key: 'guid', Статус: 'string' })

export const Organizations = /* @__PURE__ */ entity('Catalog_Организации', { ...CATALOG, НаименованиеПолное: 'string', ИНН: 'string', КПП: 'string' })

export const Warehouses = /* @__PURE__ */ entity('Catalog_Склады', { ...CATALOG, Parent_Key: 'guid', IsFolder: 'boolean', ТипСклада: 'string', Подразделение_Key: 'guid' })

/** Кассы организаций (наличные) */
export const Cashboxes = /* @__PURE__ */ entity('Catalog_Кассы', { ...CATALOG, Owner_Key: 'guid', ВалютаДенежныхСредств_Key: 'guid' })

/** Кассы ККМ (фискальные) */
export const CashRegisters = /* @__PURE__ */ entity('Catalog_КассыККМ', { ...CATALOG, Owner_Key: 'guid', Склад_Key: 'guid', ТипКассы: 'string', ВалютаДенежныхСредств_Key: 'guid' })

export const BankAccounts = /* @__PURE__ */ entity('Catalog_БанковскиеСчетаОрганизаций', { ...CATALOG, Owner_Key: 'guid', НомерСчета: 'string', ВалютаДенежныхСредств_Key: 'guid' })

export const Currencies = /* @__PURE__ */ entity('Catalog_Валюты', { ...CATALOG, Code: 'string' })

export const VatRates = /* @__PURE__ */ entity('Catalog_СтавкиНДС', { ...CATALOG, Ставка: 'number', ПеречислениеСтавкаНДС: 'string' })

export const PriceTypes = /* @__PURE__ */ entity('Catalog_ВидыЦен', { ...CATALOG })

/** Пользователи 1С: `Недействителен` — уволенные */
export const Users = /* @__PURE__ */ entity('Catalog_Пользователи', { ...CATALOG, Недействителен: 'boolean', Служебный: 'boolean' })

/** Складские ячейки: `Owner_Key` — склад, `Description` — адрес («A-1-2») */
export const Cells = /* @__PURE__ */ entity('Catalog_СкладскиеЯчейки', { ...CATALOG, Code: 'string', Owner_Key: 'guid', Parent_Key: 'guid', IsFolder: 'boolean' })

/**
 * Номенклатура контрагентов — «товар поставщика → наша номенклатура».
 * Владелец (`Owner_Key`) — ПАРТНЁР, а не контрагент.
 */
export const SupplierNomenclature = /* @__PURE__ */ entity('Catalog_НоменклатураКонтрагентов', {
  ...CATALOG,
  Owner_Key: 'guid',
  Артикул: 'string',
  Штрихкод: 'string',
  Номенклатура_Key: 'guid',
  Характеристика_Key: 'guid',
  Упаковка_Key: 'guid',
  Недействителен: 'boolean',
})

/** Ключи аналитики учёта номенклатуры: `МестоХранения` — составная ссылка (склад) */
export const NomenclatureAnalyticsKeys = /* @__PURE__ */ entity('Catalog_КлючиАналитикиУчетаНоменклатуры', {
  ...CATALOG,
  Номенклатура_Key: 'guid',
  Характеристика_Key: 'guid',
  МестоХранения: 'string',
  МестоХранения_Type: 'string',
})

/** Ключи аналитики учёта по партнёрам */
export const PartnerAnalyticsKeys = /* @__PURE__ */ entity('Catalog_КлючиАналитикиУчетаПоПартнерам', {
  ...CATALOG,
  Партнер_Key: 'guid',
  Контрагент: 'string',
  Организация_Key: 'guid',
})

export const DeliveryZones = /* @__PURE__ */ entity('Catalog_ЗоныДоставки', { ...CATALOG })
export const Vehicles = /* @__PURE__ */ entity('Catalog_ТранспортныеСредства', { ...CATALOG })

/** Присоединённые файлы номенклатуры: владелец — `ВладелецФайла_Key`, бинарь — в карточке */
export const ItemFiles = /* @__PURE__ */ entity('Catalog_НоменклатураПрисоединенныеФайлы', {
  ...CATALOG,
  IsFolder: 'boolean',
  ВладелецФайла_Key: 'guid',
  Расширение: 'string',
  ИндексКартинки: 'number',
  ФайлХранилище_Base64Data: 'binary',
})

/** Статьи доходов и расходов — планы видов характеристик, не справочники */
export const IncomeArticles = /* @__PURE__ */ entity('ChartOfCharacteristicTypes_СтатьиДоходов', { ...CATALOG, IsFolder: 'boolean' })
export const ExpenseArticles = /* @__PURE__ */ entity('ChartOfCharacteristicTypes_СтатьиРасходов', { ...CATALOG, IsFolder: 'boolean' })

/** Все контракты УТ 11 — для сверки с базой: `checkEntities(meta, UT11)` */
export const UT11 = [
  SaleDoc, ReturnDoc, CustomerOrder, ReturnRequestDoc, RetailSalesReport,
  PurchaseDoc, PurchaseLine, TransferDoc, MoveDoc, InternalConsumption, SurplusAct, ShortageAct, PickingOrder, TransportTask,
  IncomingPayment, CashReceipt, CardPayment,
  Prices, Barcodes, ItemLocations, FileBinaries, RevenueCost, PurchaseRegister, WarehouseStock, WarehouseBalance, OrgStock, OrgStockBalance, ClientSettlements,
  Nomenclature, NomenclatureKinds, Packages, Partners, Counterparties, Contracts, Agreements, Organizations, Warehouses, Cashboxes, CashRegisters,
  BankAccounts, Currencies, VatRates, PriceTypes, Users, Cells, SupplierNomenclature, NomenclatureAnalyticsKeys, PartnerAnalyticsKeys,
  DeliveryZones, Vehicles, ItemFiles, IncomeArticles, ExpenseArticles,
] as const
