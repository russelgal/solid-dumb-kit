/** Реализация товаров и услуг — продажа клиенту */
export declare const SaleDoc: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Склад_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Договор_Key: "guid";
    readonly Соглашение_Key: "guid";
    readonly Менеджер_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly ЦенаВключаетНДС: "boolean";
    readonly НалогообложениеНДС: "string";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    /** Заказ-распоряжение из шапки (составной тип — в `$filter` не годится) */
    readonly ЗаказКлиента: "string";
    readonly ЗаказКлиента_Type: "string";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Характеристика_Key: "guid";
            readonly Упаковка_Key: "guid";
            readonly КоличествоУпаковок: "number";
            readonly Количество: "number";
            readonly ВидЦены_Key: "guid";
            readonly Цена: "number?";
            readonly Сумма: "number?";
            readonly СтавкаНДС_Key: "guid";
            readonly СуммаНДС: "number?";
            readonly СуммаСНДС: "number?";
            readonly Склад_Key: "guid";
        };
    };
}, never>>;
/** Возврат товаров от клиента: партнёр лежит в `КлиентПартнер_Key`, а не в `Партнер_Key` */
export declare const ReturnDoc: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Контрагент_Key: "guid";
    readonly КлиентПартнер_Key: "guid";
    readonly Менеджер_Key: "guid";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Сумма: "number?";
        };
    };
}, never>>;
/** Заказ клиента */
export declare const CustomerOrder: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Статус: 'string';
    readonly Контрагент_Key: 'guid';
    readonly Менеджер_Key: 'guid';
    readonly Комментарий: 'string?';
    readonly АдресДоставки: 'string?';
    readonly ЗонаДоставки_Key: 'guid';
    readonly Организация_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Склад_Key: "guid";
    readonly СуммаДокумента: "number?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Цена: "number?";
            readonly Сумма: "number?";
            readonly Отменено: "boolean";
        };
    };
}, never>>;
/** Заявка на возврат товаров от клиента: табличная часть своя — `ВозвращаемыеТовары`, поля `Товары` нет */
export declare const ReturnRequestDoc: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Статус: 'string';
    readonly Контрагент_Key: 'guid';
    readonly Менеджер_Key: 'guid';
    readonly Комментарий: 'string?';
    readonly АдресДоставки: 'string?';
    readonly ЗонаДоставки_Key: 'guid';
    readonly ВозвращаемыеТовары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
        };
    };
}, never>>;
/** Отчёт о розничных продажах — итог кассовой смены */
export declare const RetailSalesReport: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Склад_Key: "guid";
    readonly КассаККМ_Key: "guid";
    readonly КассоваяСмена_Key: "guid";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Цена: "number?";
            readonly Сумма: "number?";
        };
    };
}, never>>;
/** Приобретение товаров и услуг — закупка у поставщика */
export declare const PurchaseDoc: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Склад_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Договор_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly НомерВходящегоДокумента: "string?";
    readonly ДатаВходящегоДокумента: "date?";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Характеристика_Key: "guid";
            readonly Упаковка_Key: "guid";
            readonly КоличествоУпаковок: "number?";
            readonly Количество: "number?";
            readonly Цена: "number?";
            readonly Сумма: "number?";
            readonly СтавкаНДС_Key: "guid";
            readonly СуммаНДС: "number?";
            readonly СуммаСНДС: "number?";
        };
    };
}, never>>;
/** Строки приобретений отдельной сущностью — для добора цен по номенклатуре */
export declare const PurchaseLine: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: "guid";
    readonly Номенклатура_Key: "guid";
    readonly Цена: "number?";
    readonly Количество: "number?";
    readonly Сумма: "number?";
}, never>>;
/** Передача товаров между организациями — перекидка между своими юрлицами */
export declare const TransferDoc: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly ОрганизацияПолучатель_Key: "guid";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number?";
            readonly Цена: "number?";
            readonly Сумма: "number?";
        };
    };
}, never>>;
/** Перемещение товаров между складами */
export declare const MoveDoc: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly СкладОтправитель_Key: "guid";
    readonly СкладПолучатель_Key: "guid";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Характеристика_Key: "guid";
            readonly Упаковка_Key: "guid";
            readonly КоличествоУпаковок: "number?";
            readonly Количество: "number";
        };
    };
}, never>>;
/**
 * Внутреннее потребление — расход на нужды (кухня, хозяйство). Статья
 * расходов в строке — составная ссылка.
 */
export declare const InternalConsumption: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Подразделение_Key: "guid";
    readonly Склад_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly Статус: "string";
    readonly Ответственный_Key: "guid";
    readonly Комментарий: "string?";
    /** Основание в 11.5.22 — ссылка на документ… */
    readonly ДокументОснование_Key: "guid";
    /** …а в новых релизах — составная ссылка */
    readonly ДокументОснование: "string";
    readonly ДокументОснование_Type: "string";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Характеристика_Key: "guid";
            readonly Упаковка_Key: "guid";
            readonly КоличествоУпаковок: "number?";
            readonly Количество: "number";
            readonly СтатьяРасходов: "string";
            readonly СтатьяРасходов_Type: "string";
            readonly АналитикаРасходов: "string";
            readonly АналитикаРасходов_Type: "string";
        };
    };
}, "ДокументОснование" | "ДокументОснование_Key" | "ДокументОснование_Type">>;
/** Оприходование излишков товаров */
export declare const SurplusAct: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: 'guid';
    readonly Склад_Key: 'guid';
    readonly ВидЦены_Key: 'guid';
    readonly Комментарий: 'string?';
    readonly СтатьяДоходов_Key: "guid";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Цена: "number?";
            readonly Сумма: "number?";
        };
    };
}, never>>;
/** Списание недостач товаров (порча, недостача) */
export declare const ShortageAct: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: 'guid';
    readonly Склад_Key: 'guid';
    readonly ВидЦены_Key: 'guid';
    readonly Комментарий: 'string?';
    readonly СтатьяРасходов: "string";
    readonly СтатьяРасходов_Type: "string";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
        };
    };
}, never>>;
/**
 * Расходный ордер на товары — задание на отбор. `ОтгружаемыеТовары` — что
 * собирать (1С дробит позицию на строки-упаковки), `ТоварыПоРаспоряжениям` —
 * по каким основаниям.
 */
export declare const PickingOrder: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Склад_Key: "guid";
    readonly Статус: "string";
    readonly Комментарий: "string?";
    readonly ОтгружаемыеТовары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Упаковка_Key: "guid";
        };
    };
    readonly ТоварыПоРаспоряжениям: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Распоряжение: "string";
            readonly Распоряжение_Type: "string";
        };
    };
}, never>>;
/**
 * Задание на перевозку — рейс доставки. `ТранспортноеСредство` — СОСТАВНАЯ
 * ссылка, поля `ТранспортноеСредство_Key` нет. `Операция = СоСклада` —
 * доставка от нас.
 */
export declare const TransportTask: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Статус: "string";
    readonly Операция: "string";
    readonly Контрагент_Key: "guid";
    readonly ТранспортноеСредство: "string";
    readonly ТранспортноеСредство_Type: "string";
    readonly ВодительФИО: "string?";
    readonly ДатаВремяРейсаПланС: "date?";
    readonly Распоряжения: {
        readonly table: {
            readonly Распоряжение: "string";
            readonly Распоряжение_Type: "string";
            readonly Доставлено: "boolean";
        };
    };
}, never>>;
/**
 * Поступление безналичных денежных средств — оплата клиента на счёт. Без
 * `ПроведеноБанком` с датой 1С считает деньги «в пути» и долг не гасит.
 */
export declare const IncomingPayment: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly БанковскийСчет_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly СуммаДокумента: "number?";
    readonly НазначениеПлатежа: "string?";
    readonly НомерВходящегоДокумента: "string?";
    readonly ДатаВходящегоДокумента: "date?";
    readonly ПроведеноБанком: "boolean";
    readonly ДатаПроведенияБанком: "date?";
    readonly Комментарий: "string?";
    readonly РасшифровкаПлатежа: {
        readonly table: {
            readonly Партнер_Key: 'guid';
            readonly СтатьяДвиженияДенежныхСредств_Key: 'guid';
            readonly ОснованиеПлатежа: 'string';
            readonly ОснованиеПлатежа_Type: 'string';
            readonly ОбъектРасчетов_Key: 'guid';
            readonly Сумма: 'number';
            readonly СуммаВзаиморасчетов: 'number?';
            readonly ВалютаВзаиморасчетов_Key: 'guid';
            readonly СтавкаНДС_Key: 'guid';
            readonly СуммаНДС: 'number?';
        };
    };
}, never>>;
/** Приходный кассовый ордер — наличные в кассу */
export declare const CashReceipt: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Касса_Key: "guid";
    readonly КассаККМ_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly СуммаДокумента: "number?";
    readonly ПринятоОт: "string?";
    readonly Основание: "string?";
    readonly Комментарий: "string?";
    readonly РасшифровкаПлатежа: {
        readonly table: {
            readonly Партнер_Key: 'guid';
            readonly СтатьяДвиженияДенежныхСредств_Key: 'guid';
            readonly ОснованиеПлатежа: 'string';
            readonly ОснованиеПлатежа_Type: 'string';
            readonly ОбъектРасчетов_Key: 'guid';
            readonly Сумма: 'number';
            readonly СуммаВзаиморасчетов: 'number?';
            readonly ВалютаВзаиморасчетов_Key: 'guid';
            readonly СтавкаНДС_Key: 'guid';
            readonly СуммаНДС: 'number?';
        };
    };
}, never>>;
/** Операция по платёжной карте — эквайринг */
export declare const CardPayment: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly ЭквайринговыйТерминал_Key: "guid";
    readonly ДоговорЭквайринга_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly СуммаДокумента: "number?";
    readonly ОплатаВыполнена: "boolean";
    readonly КодАвторизации: "string?";
    readonly НомерПлатежнойКарты: "string?";
    readonly Комментарий: "string?";
    readonly РасшифровкаПлатежа: {
        readonly table: {
            readonly Партнер_Key: 'guid';
            readonly СтатьяДвиженияДенежныхСредств_Key: 'guid';
            readonly ОснованиеПлатежа: 'string';
            readonly ОснованиеПлатежа_Type: 'string';
            readonly ОбъектРасчетов_Key: 'guid';
            readonly Сумма: 'number';
            readonly СуммаВзаиморасчетов: 'number?';
            readonly ВалютаВзаиморасчетов_Key: 'guid';
            readonly СтавкаНДС_Key: 'guid';
            readonly СуммаНДС: 'number?';
        };
    };
}, never>>;
/** Цены номенклатуры (регистр сведений): `SliceLast` — действующие цены */
export declare const Prices: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Period: "date";
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Active: "boolean";
    readonly ВидЦены_Key: "guid";
    readonly Номенклатура_Key: "guid";
    readonly Характеристика_Key: "guid";
    readonly Упаковка_Key: "guid";
    readonly Цена: "number";
    readonly Валюта_Key: "guid";
}, never>>;
/** Штрихкоды номенклатуры */
export declare const Barcodes: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Штрихкод: "string";
    readonly Номенклатура_Key: "guid";
    readonly Упаковка_Key: "guid";
    readonly Характеристика_Key: "guid";
}, never>>;
/**
 * Размещение номенклатуры по складским ячейкам. Ключ составной — все четыре
 * измерения нужны для DELETE; двух основных ячеек 1С не допускает.
 */
export declare const ItemLocations: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Номенклатура_Key: "guid";
    readonly Склад_Key: "guid";
    readonly Помещение_Key: "guid";
    readonly Ячейка_Key: "guid";
    readonly ОсновнаяЯчейка: "boolean";
}, never>>;
/** Хранилище двоичных данных файлов — включено в OData не у всех */
export declare const FileBinaries: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Файл_Key: "guid";
    readonly ДвоичныеДанныеФайла_Base64Data: "binary";
}, never>>;
/**
 * Выручка и себестоимость продаж — плоская запись (`records()`). Номенклатура
 * и партнёр — через ключи аналитики.
 */
export declare const RevenueCost: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Period: "date?";
    readonly LineNumber: "number";
    readonly ХозяйственнаяОперация: "string";
    readonly Менеджер_Key: "guid";
    readonly АналитикаУчетаНоменклатуры_Key: "guid";
    readonly АналитикаУчетаПоПартнерам_Key: "guid";
    readonly Количество: "number?";
    readonly СуммаВыручки: "number?";
    readonly СтоимостьУпр: "number?";
    readonly ДопРасходыУпр: "number?";
}, never>>;
/** Закупки — плоская запись: одна на строку приобретения, `Period` — дата документа */
export declare const PurchaseRegister: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Period: "date";
    readonly Active: "boolean";
    readonly Сторно: "boolean";
    readonly АналитикаУчетаНоменклатуры_Key: "guid";
    readonly Организация_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Количество: "number?";
    readonly Сумма: "number?";
    readonly СуммаБезНДС: "number?";
    readonly Стоимость: "number?";
}, never>>;
/** Товары на складах — движения (плоская запись `records()`) */
export declare const WarehouseStock: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Period: "date";
    readonly RecordType: "string";
    readonly Active: "boolean";
    readonly Номенклатура_Key: "guid";
    readonly Характеристика_Key: "guid";
    readonly Склад_Key: "guid";
    readonly Помещение_Key: "guid";
    readonly ВНаличии: "number";
    /** Собрано расходным ордером, но ещё не списано реализацией */
    readonly КОтгрузке: "number";
}, never>>;
/** Остатки товаров на складах: физический остаток = «в наличии» − «к отгрузке» */
export declare const WarehouseBalance: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Номенклатура_Key: "guid";
    readonly Склад_Key: "guid";
    readonly ВНаличииBalance: "number";
    readonly КОтгрузкеBalance: "number";
}, never>>;
/** Товары организаций — остатки в разрезе юрлиц (по ключам аналитики) */
export declare const OrgStock: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly АналитикаУчетаНоменклатуры_Key: "guid";
    readonly Организация_Key: "guid";
    readonly Количество: "number";
}, never>>;
export declare const OrgStockBalance: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly АналитикаУчетаНоменклатуры_Key: "guid";
    readonly Организация_Key: "guid";
    readonly КоличествоBalance: "number";
}, never>>;
/** Расчёты с клиентами — долги и авансы */
export declare const ClientSettlements: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Period: "date";
    readonly RecordType: "string";
    readonly Active: "boolean";
    readonly АналитикаУчетаПоПартнерам_Key: "guid";
    /** Объект расчётов — заказ, договор или документ, по которому считается долг */
    readonly ОбъектРасчетов_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly Валюта_Key: "guid";
    readonly Сумма: "number?";
    readonly КОплате: "number?";
    readonly КОтгрузке: "number?";
}, never>>;
/** Номенклатура: иерархическая, `Parent_Key` — группа (элемент с `IsFolder`) */
export declare const Nomenclature: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Code: "string";
    readonly Артикул: "string";
    readonly Parent_Key: "guid";
    readonly IsFolder: "boolean";
    readonly ЕдиницаИзмерения_Key: "guid";
    readonly ИспользоватьУпаковки: "boolean";
    readonly НаборУпаковок_Key: "guid";
    readonly Описание: "string";
    readonly НаименованиеПолное: "string";
    readonly ВидНоменклатуры_Key: "guid";
    readonly СтавкаНДС_Key: "guid";
    readonly ТипНоменклатуры: "string";
    readonly ИспользованиеХарактеристик: "string";
    readonly Качество: "string";
    readonly ОсобенностьУчета: "string";
    readonly ВариантОформленияПродажи: "string";
    readonly ВесИспользовать: "boolean";
    readonly ВесЧислитель: "number";
    readonly ВесЗнаменатель: "number";
    readonly ВесЕдиницаИзмерения_Key: "guid";
    readonly ОбъемИспользовать: "boolean";
    readonly ОбъемЧислитель: "number";
    readonly ОбъемЗнаменатель: "number";
    readonly ОбъемЕдиницаИзмерения_Key: "guid";
    readonly ЕдиницаДляОтчетов_Key: "guid";
    readonly КоэффициентЕдиницыДляОтчетов: "number";
}, never>>;
/** Виды номенклатуры */
export declare const NomenclatureKinds: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Parent_Key: "guid";
    readonly IsFolder: "boolean";
    readonly ТипНоменклатуры: "string";
}, never>>;
/** Упаковки и единицы измерения; владелец — номенклатура или набор */
export declare const Packages: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner: "string";
    readonly Owner_Type: "string";
    readonly Числитель: "number";
    readonly Знаменатель: "number";
    readonly ЕдиницаИзмерения_Key: "guid";
    readonly ТипУпаковки: "string";
    readonly ТипИзмеряемойВеличины: "string";
}, never>>;
export declare const Partners: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Code: "string";
    readonly Parent_Key: "guid";
    readonly НаименованиеПолное: "string";
    readonly Клиент: "boolean";
    readonly Поставщик: "boolean";
}, never>>;
export declare const Counterparties: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Партнер_Key: "guid";
    readonly НаименованиеПолное: "string";
    readonly ИНН: "string";
    readonly КПП: "string";
    readonly ЮрФизЛицо: "string";
}, never>>;
/** Договоры с контрагентами */
export declare const Contracts: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Номер: "string";
    readonly Дата: "date";
    readonly Организация_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly ТипДоговора: "string";
    readonly Статус: "string";
    readonly ВалютаВзаиморасчетов_Key: "guid";
}, never>>;
/** Соглашения с клиентами (условия продаж, вид цены) */
export declare const Agreements: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Партнер_Key: "guid";
    readonly Организация_Key: "guid";
    readonly ВидЦен_Key: "guid";
    readonly Статус: "string";
}, never>>;
export declare const Organizations: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly НаименованиеПолное: "string";
    readonly ИНН: "string";
    readonly КПП: "string";
}, never>>;
export declare const Warehouses: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Parent_Key: "guid";
    readonly IsFolder: "boolean";
    readonly ТипСклада: "string";
    readonly Подразделение_Key: "guid";
}, never>>;
/** Кассы организаций (наличные) */
export declare const Cashboxes: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner_Key: "guid";
    readonly ВалютаДенежныхСредств_Key: "guid";
}, never>>;
/** Кассы ККМ (фискальные) */
export declare const CashRegisters: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner_Key: "guid";
    readonly Склад_Key: "guid";
    readonly ТипКассы: "string";
    readonly ВалютаДенежныхСредств_Key: "guid";
}, never>>;
export declare const BankAccounts: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner_Key: "guid";
    readonly НомерСчета: "string";
    readonly ВалютаДенежныхСредств_Key: "guid";
}, never>>;
export declare const Currencies: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Code: "string";
}, never>>;
export declare const VatRates: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Ставка: "number";
    readonly ПеречислениеСтавкаНДС: "string";
}, never>>;
export declare const PriceTypes: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
}, never>>;
/** Пользователи 1С: `Недействителен` — уволенные */
export declare const Users: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Недействителен: "boolean";
    readonly Служебный: "boolean";
}, never>>;
/** Складские ячейки: `Owner_Key` — склад, `Description` — адрес («A-1-2») */
export declare const Cells: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Code: "string";
    readonly Owner_Key: "guid";
    readonly Parent_Key: "guid";
    readonly IsFolder: "boolean";
}, never>>;
/**
 * Номенклатура контрагентов — «товар поставщика → наша номенклатура».
 * Владелец (`Owner_Key`) — ПАРТНЁР, а не контрагент.
 */
export declare const SupplierNomenclature: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner_Key: "guid";
    readonly Артикул: "string";
    readonly Штрихкод: "string";
    readonly Номенклатура_Key: "guid";
    readonly Характеристика_Key: "guid";
    readonly Упаковка_Key: "guid";
    readonly Недействителен: "boolean";
}, never>>;
/** Ключи аналитики учёта номенклатуры: `МестоХранения` — составная ссылка (склад) */
export declare const NomenclatureAnalyticsKeys: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Номенклатура_Key: "guid";
    readonly Характеристика_Key: "guid";
    readonly МестоХранения: "string";
    readonly МестоХранения_Type: "string";
}, never>>;
/** Ключи аналитики учёта по партнёрам */
export declare const PartnerAnalyticsKeys: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Партнер_Key: "guid";
    readonly Контрагент: "string";
    readonly Организация_Key: "guid";
}, never>>;
export declare const DeliveryZones: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
}, never>>;
export declare const Vehicles: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
}, never>>;
/** Присоединённые файлы номенклатуры: владелец — `ВладелецФайла_Key`, бинарь — в карточке */
export declare const ItemFiles: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly IsFolder: "boolean";
    readonly ВладелецФайла_Key: "guid";
    readonly Расширение: "string";
    readonly ИндексКартинки: "number";
    readonly ФайлХранилище_Base64Data: "binary";
}, never>>;
/** Статьи доходов и расходов — планы видов характеристик, не справочники */
export declare const IncomeArticles: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly IsFolder: "boolean";
}, never>>;
export declare const ExpenseArticles: import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly IsFolder: "boolean";
}, never>>;
/** Все контракты УТ 11 — для сверки с базой: `checkEntities(meta, UT11)` */
export declare const UT11: readonly [import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Склад_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Договор_Key: "guid";
    readonly Соглашение_Key: "guid";
    readonly Менеджер_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly ЦенаВключаетНДС: "boolean";
    readonly НалогообложениеНДС: "string";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    /** Заказ-распоряжение из шапки (составной тип — в `$filter` не годится) */
    readonly ЗаказКлиента: "string";
    readonly ЗаказКлиента_Type: "string";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Характеристика_Key: "guid";
            readonly Упаковка_Key: "guid";
            readonly КоличествоУпаковок: "number";
            readonly Количество: "number";
            readonly ВидЦены_Key: "guid";
            readonly Цена: "number?";
            readonly Сумма: "number?";
            readonly СтавкаНДС_Key: "guid";
            readonly СуммаНДС: "number?";
            readonly СуммаСНДС: "number?";
            readonly Склад_Key: "guid";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Контрагент_Key: "guid";
    readonly КлиентПартнер_Key: "guid";
    readonly Менеджер_Key: "guid";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Сумма: "number?";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Статус: 'string';
    readonly Контрагент_Key: 'guid';
    readonly Менеджер_Key: 'guid';
    readonly Комментарий: 'string?';
    readonly АдресДоставки: 'string?';
    readonly ЗонаДоставки_Key: 'guid';
    readonly Организация_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Склад_Key: "guid";
    readonly СуммаДокумента: "number?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Цена: "number?";
            readonly Сумма: "number?";
            readonly Отменено: "boolean";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Статус: 'string';
    readonly Контрагент_Key: 'guid';
    readonly Менеджер_Key: 'guid';
    readonly Комментарий: 'string?';
    readonly АдресДоставки: 'string?';
    readonly ЗонаДоставки_Key: 'guid';
    readonly ВозвращаемыеТовары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Склад_Key: "guid";
    readonly КассаККМ_Key: "guid";
    readonly КассоваяСмена_Key: "guid";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Цена: "number?";
            readonly Сумма: "number?";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Склад_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Договор_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly НомерВходящегоДокумента: "string?";
    readonly ДатаВходящегоДокумента: "date?";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Характеристика_Key: "guid";
            readonly Упаковка_Key: "guid";
            readonly КоличествоУпаковок: "number?";
            readonly Количество: "number?";
            readonly Цена: "number?";
            readonly Сумма: "number?";
            readonly СтавкаНДС_Key: "guid";
            readonly СуммаНДС: "number?";
            readonly СуммаСНДС: "number?";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: "guid";
    readonly Номенклатура_Key: "guid";
    readonly Цена: "number?";
    readonly Количество: "number?";
    readonly Сумма: "number?";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly ОрганизацияПолучатель_Key: "guid";
    readonly СуммаДокумента: "number?";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number?";
            readonly Цена: "number?";
            readonly Сумма: "number?";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly СкладОтправитель_Key: "guid";
    readonly СкладПолучатель_Key: "guid";
    readonly Комментарий: "string?";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Характеристика_Key: "guid";
            readonly Упаковка_Key: "guid";
            readonly КоличествоУпаковок: "number?";
            readonly Количество: "number";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Подразделение_Key: "guid";
    readonly Склад_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly Статус: "string";
    readonly Ответственный_Key: "guid";
    readonly Комментарий: "string?";
    /** Основание в 11.5.22 — ссылка на документ… */
    readonly ДокументОснование_Key: "guid";
    /** …а в новых релизах — составная ссылка */
    readonly ДокументОснование: "string";
    readonly ДокументОснование_Type: "string";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Характеристика_Key: "guid";
            readonly Упаковка_Key: "guid";
            readonly КоличествоУпаковок: "number?";
            readonly Количество: "number";
            readonly СтатьяРасходов: "string";
            readonly СтатьяРасходов_Type: "string";
            readonly АналитикаРасходов: "string";
            readonly АналитикаРасходов_Type: "string";
        };
    };
}, "ДокументОснование" | "ДокументОснование_Key" | "ДокументОснование_Type">>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: 'guid';
    readonly Склад_Key: 'guid';
    readonly ВидЦены_Key: 'guid';
    readonly Комментарий: 'string?';
    readonly СтатьяДоходов_Key: "guid";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Цена: "number?";
            readonly Сумма: "number?";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: 'guid';
    readonly Склад_Key: 'guid';
    readonly ВидЦены_Key: 'guid';
    readonly Комментарий: 'string?';
    readonly СтатьяРасходов: "string";
    readonly СтатьяРасходов_Type: "string";
    readonly Товары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Склад_Key: "guid";
    readonly Статус: "string";
    readonly Комментарий: "string?";
    readonly ОтгружаемыеТовары: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Упаковка_Key: "guid";
        };
    };
    readonly ТоварыПоРаспоряжениям: {
        readonly table: {
            readonly Номенклатура_Key: "guid";
            readonly Количество: "number";
            readonly Распоряжение: "string";
            readonly Распоряжение_Type: "string";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Статус: "string";
    readonly Операция: "string";
    readonly Контрагент_Key: "guid";
    readonly ТранспортноеСредство: "string";
    readonly ТранспортноеСредство_Type: "string";
    readonly ВодительФИО: "string?";
    readonly ДатаВремяРейсаПланС: "date?";
    readonly Распоряжения: {
        readonly table: {
            readonly Распоряжение: "string";
            readonly Распоряжение_Type: "string";
            readonly Доставлено: "boolean";
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly БанковскийСчет_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly СуммаДокумента: "number?";
    readonly НазначениеПлатежа: "string?";
    readonly НомерВходящегоДокумента: "string?";
    readonly ДатаВходящегоДокумента: "date?";
    readonly ПроведеноБанком: "boolean";
    readonly ДатаПроведенияБанком: "date?";
    readonly Комментарий: "string?";
    readonly РасшифровкаПлатежа: {
        readonly table: {
            readonly Партнер_Key: 'guid';
            readonly СтатьяДвиженияДенежныхСредств_Key: 'guid';
            readonly ОснованиеПлатежа: 'string';
            readonly ОснованиеПлатежа_Type: 'string';
            readonly ОбъектРасчетов_Key: 'guid';
            readonly Сумма: 'number';
            readonly СуммаВзаиморасчетов: 'number?';
            readonly ВалютаВзаиморасчетов_Key: 'guid';
            readonly СтавкаНДС_Key: 'guid';
            readonly СуммаНДС: 'number?';
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Касса_Key: "guid";
    readonly КассаККМ_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly СуммаДокумента: "number?";
    readonly ПринятоОт: "string?";
    readonly Основание: "string?";
    readonly Комментарий: "string?";
    readonly РасшифровкаПлатежа: {
        readonly table: {
            readonly Партнер_Key: 'guid';
            readonly СтатьяДвиженияДенежныхСредств_Key: 'guid';
            readonly ОснованиеПлатежа: 'string';
            readonly ОснованиеПлатежа_Type: 'string';
            readonly ОбъектРасчетов_Key: 'guid';
            readonly Сумма: 'number';
            readonly СуммаВзаиморасчетов: 'number?';
            readonly ВалютаВзаиморасчетов_Key: 'guid';
            readonly СтавкаНДС_Key: 'guid';
            readonly СуммаНДС: 'number?';
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Number: 'string';
    readonly Date: 'date';
    readonly Posted: 'boolean';
    readonly DeletionMark: 'boolean';
    readonly Организация_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly ЭквайринговыйТерминал_Key: "guid";
    readonly ДоговорЭквайринга_Key: "guid";
    readonly Валюта_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly СуммаДокумента: "number?";
    readonly ОплатаВыполнена: "boolean";
    readonly КодАвторизации: "string?";
    readonly НомерПлатежнойКарты: "string?";
    readonly Комментарий: "string?";
    readonly РасшифровкаПлатежа: {
        readonly table: {
            readonly Партнер_Key: 'guid';
            readonly СтатьяДвиженияДенежныхСредств_Key: 'guid';
            readonly ОснованиеПлатежа: 'string';
            readonly ОснованиеПлатежа_Type: 'string';
            readonly ОбъектРасчетов_Key: 'guid';
            readonly Сумма: 'number';
            readonly СуммаВзаиморасчетов: 'number?';
            readonly ВалютаВзаиморасчетов_Key: 'guid';
            readonly СтавкаНДС_Key: 'guid';
            readonly СуммаНДС: 'number?';
        };
    };
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Period: "date";
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Active: "boolean";
    readonly ВидЦены_Key: "guid";
    readonly Номенклатура_Key: "guid";
    readonly Характеристика_Key: "guid";
    readonly Упаковка_Key: "guid";
    readonly Цена: "number";
    readonly Валюта_Key: "guid";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Штрихкод: "string";
    readonly Номенклатура_Key: "guid";
    readonly Упаковка_Key: "guid";
    readonly Характеристика_Key: "guid";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Номенклатура_Key: "guid";
    readonly Склад_Key: "guid";
    readonly Помещение_Key: "guid";
    readonly Ячейка_Key: "guid";
    readonly ОсновнаяЯчейка: "boolean";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Файл_Key: "guid";
    readonly ДвоичныеДанныеФайла_Base64Data: "binary";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Period: "date?";
    readonly LineNumber: "number";
    readonly ХозяйственнаяОперация: "string";
    readonly Менеджер_Key: "guid";
    readonly АналитикаУчетаНоменклатуры_Key: "guid";
    readonly АналитикаУчетаПоПартнерам_Key: "guid";
    readonly Количество: "number?";
    readonly СуммаВыручки: "number?";
    readonly СтоимостьУпр: "number?";
    readonly ДопРасходыУпр: "number?";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Period: "date";
    readonly Active: "boolean";
    readonly Сторно: "boolean";
    readonly АналитикаУчетаНоменклатуры_Key: "guid";
    readonly Организация_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly Количество: "number?";
    readonly Сумма: "number?";
    readonly СуммаБезНДС: "number?";
    readonly Стоимость: "number?";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Period: "date";
    readonly RecordType: "string";
    readonly Active: "boolean";
    readonly Номенклатура_Key: "guid";
    readonly Характеристика_Key: "guid";
    readonly Склад_Key: "guid";
    readonly Помещение_Key: "guid";
    readonly ВНаличии: "number";
    /** Собрано расходным ордером, но ещё не списано реализацией */
    readonly КОтгрузке: "number";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Номенклатура_Key: "guid";
    readonly Склад_Key: "guid";
    readonly ВНаличииBalance: "number";
    readonly КОтгрузкеBalance: "number";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly АналитикаУчетаНоменклатуры_Key: "guid";
    readonly Организация_Key: "guid";
    readonly Количество: "number";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly АналитикаУчетаНоменклатуры_Key: "guid";
    readonly Организация_Key: "guid";
    readonly КоличествоBalance: "number";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Recorder: "string";
    readonly Recorder_Type: "string";
    readonly Period: "date";
    readonly RecordType: "string";
    readonly Active: "boolean";
    readonly АналитикаУчетаПоПартнерам_Key: "guid";
    /** Объект расчётов — заказ, договор или документ, по которому считается долг */
    readonly ОбъектРасчетов_Key: "guid";
    readonly ХозяйственнаяОперация: "string";
    readonly Валюта_Key: "guid";
    readonly Сумма: "number?";
    readonly КОплате: "number?";
    readonly КОтгрузке: "number?";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Code: "string";
    readonly Артикул: "string";
    readonly Parent_Key: "guid";
    readonly IsFolder: "boolean";
    readonly ЕдиницаИзмерения_Key: "guid";
    readonly ИспользоватьУпаковки: "boolean";
    readonly НаборУпаковок_Key: "guid";
    readonly Описание: "string";
    readonly НаименованиеПолное: "string";
    readonly ВидНоменклатуры_Key: "guid";
    readonly СтавкаНДС_Key: "guid";
    readonly ТипНоменклатуры: "string";
    readonly ИспользованиеХарактеристик: "string";
    readonly Качество: "string";
    readonly ОсобенностьУчета: "string";
    readonly ВариантОформленияПродажи: "string";
    readonly ВесИспользовать: "boolean";
    readonly ВесЧислитель: "number";
    readonly ВесЗнаменатель: "number";
    readonly ВесЕдиницаИзмерения_Key: "guid";
    readonly ОбъемИспользовать: "boolean";
    readonly ОбъемЧислитель: "number";
    readonly ОбъемЗнаменатель: "number";
    readonly ОбъемЕдиницаИзмерения_Key: "guid";
    readonly ЕдиницаДляОтчетов_Key: "guid";
    readonly КоэффициентЕдиницыДляОтчетов: "number";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Parent_Key: "guid";
    readonly IsFolder: "boolean";
    readonly ТипНоменклатуры: "string";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner: "string";
    readonly Owner_Type: "string";
    readonly Числитель: "number";
    readonly Знаменатель: "number";
    readonly ЕдиницаИзмерения_Key: "guid";
    readonly ТипУпаковки: "string";
    readonly ТипИзмеряемойВеличины: "string";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Code: "string";
    readonly Parent_Key: "guid";
    readonly НаименованиеПолное: "string";
    readonly Клиент: "boolean";
    readonly Поставщик: "boolean";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Партнер_Key: "guid";
    readonly НаименованиеПолное: "string";
    readonly ИНН: "string";
    readonly КПП: "string";
    readonly ЮрФизЛицо: "string";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Номер: "string";
    readonly Дата: "date";
    readonly Организация_Key: "guid";
    readonly Контрагент_Key: "guid";
    readonly Партнер_Key: "guid";
    readonly ТипДоговора: "string";
    readonly Статус: "string";
    readonly ВалютаВзаиморасчетов_Key: "guid";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Партнер_Key: "guid";
    readonly Организация_Key: "guid";
    readonly ВидЦен_Key: "guid";
    readonly Статус: "string";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly НаименованиеПолное: "string";
    readonly ИНН: "string";
    readonly КПП: "string";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Parent_Key: "guid";
    readonly IsFolder: "boolean";
    readonly ТипСклада: "string";
    readonly Подразделение_Key: "guid";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner_Key: "guid";
    readonly ВалютаДенежныхСредств_Key: "guid";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner_Key: "guid";
    readonly Склад_Key: "guid";
    readonly ТипКассы: "string";
    readonly ВалютаДенежныхСредств_Key: "guid";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner_Key: "guid";
    readonly НомерСчета: "string";
    readonly ВалютаДенежныхСредств_Key: "guid";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Code: "string";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Ставка: "number";
    readonly ПеречислениеСтавкаНДС: "string";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Недействителен: "boolean";
    readonly Служебный: "boolean";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Code: "string";
    readonly Owner_Key: "guid";
    readonly Parent_Key: "guid";
    readonly IsFolder: "boolean";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Owner_Key: "guid";
    readonly Артикул: "string";
    readonly Штрихкод: "string";
    readonly Номенклатура_Key: "guid";
    readonly Характеристика_Key: "guid";
    readonly Упаковка_Key: "guid";
    readonly Недействителен: "boolean";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Номенклатура_Key: "guid";
    readonly Характеристика_Key: "guid";
    readonly МестоХранения: "string";
    readonly МестоХранения_Type: "string";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly Партнер_Key: "guid";
    readonly Контрагент: "string";
    readonly Организация_Key: "guid";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly IsFolder: "boolean";
    readonly ВладелецФайла_Key: "guid";
    readonly Расширение: "string";
    readonly ИндексКартинки: "number";
    readonly ФайлХранилище_Base64Data: "binary";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly IsFolder: "boolean";
}, never>>, import("./entity").OnecEntity<import("./entity").FieldsOf<{
    readonly Ref_Key: 'guid';
    readonly Description: 'string';
    readonly DeletionMark: 'boolean';
    readonly IsFolder: "boolean";
}, never>>];
