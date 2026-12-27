import { type JSX } from '@solidjs/web';
import type { EdgeSide } from '@solid-dumb-kit/edge-panel';
import { type CloseSideOption } from '@solid-dumb-kit/shared';
export type DumbDockItem = {
    id: string;
    label: string;
    /** Вторая строка смысла: клиент, дата. В подписи и подсказке — бледнее */
    hint?: string;
    /** Класс значка */
    icon?: string;
    /** Картинка вместо значка: логотип программы */
    image?: string;
    /** Две-четыре буквы под значком: пять одинаковых документов иначе не различить */
    caption?: string;
    /** Счётчик на углу */
    badge?: string | number;
    /** Классы цвета значка */
    tone?: string;
    href?: string;
    /** Точка под значком: запущено. Не задано — точка у `active` */
    open?: boolean;
    /** Не двигается и не закрывается, другие его не сдвигают: Finder в macOS */
    fixed?: boolean;
    /** Закреплён: остаётся в доке и закрытым. Крестика нет, вытащили — открепился */
    pinned?: boolean;
    /** `false` — не закрыть: ни крестика, ни вытаскивания */
    closable?: boolean;
    /** Подпрыгивает: просит внимания */
    attention?: boolean;
    /**
     * Подпункты: значок становится папкой. Она раскрывается щелчком и долгим нажатием, ссылка
     * самого значка остаётся для новой вкладки. Их число — листами стопки (верхний — сам значок) и в подписи
     */
    items?: readonly DumbDockItem[];
};
export type DumbDockGroup = {
    id: string;
    /** Имя группы — для скринридера и списка непоместившегося */
    label?: string;
    items: readonly DumbDockItem[];
    /** `false` — порядок задан, руками не меняется */
    sortable?: boolean;
    /** Из каких групп сюда можно перетащить: `true` — из любых */
    accepts?: boolean | readonly string[];
};
export type DumbDockTool = {
    id: string;
    label: string;
    icon?: string;
    pressed?: boolean;
    onClick?: () => void;
    /** Своя кнопка вместо готовой: с выпадающим списком, например. Рисуется один раз */
    render?: () => JSX.Element;
};
/** Кнопка в углу плитки подпункта: закрепить в доке, скрыть */
export type DumbDockLeafAction = {
    icon: string;
    label: string;
    /** Видна и без мыши: уже закреплён */
    pressed?: boolean;
    onClick: () => void;
};
export type DumbDockMove = {
    id: string;
    /** Группы: откуда и куда; одинаковые — сменился порядок */
    from: string;
    to: string;
    /** Новый порядок группы `to` целиком, вместе с непоместившимися */
    order: string[];
};
export type DumbDockView = 'icons' | 'labels';
export type DumbDockFaceProps = {
    item: DumbDockItem;
    view: DumbDockView;
    class: string;
    'aria-label': string;
    /** У папки: передать ссылке как есть */
    'aria-haspopup'?: 'dialog';
    'aria-expanded'?: 'true' | 'false';
    title?: string;
    children: JSX.Element;
};
export type DumbDockClasses = Partial<Record<'root' | 'plate' | 'tile' | 'body' | 'face' | 'icon' | 'name' | 'label' | 'close' | 'badge' | 'sep' | 'tool' | 'folder' | 'leaf', string>>;
export type DumbDockProps = {
    groups: readonly DumbDockGroup[];
    /** `icons` — значки, `labels` — плашки с названиями, `auto` — плашки, пока все помещаются */
    view?: DumbDockView | 'auto';
    /** Край окна, у которого стоит; у `left` и `right` ряд вертикальный */
    side?: EdgeSide;
    /** Ключ открытого сейчас */
    active?: string;
    /** Щёлкнули по значку или подпункту папки. У `href` переход делает браузер */
    onOpen?: (item: DumbDockItem, e: MouseEvent) => void;
    /**
     * Значок держат на месте, как в Dock macOS: открыть своё меню или папку. `true` — забрали нажатие: щелчка
     * и перетаскивания не будет
     */
    onLongPress?: (item: DumbDockItem, e: PointerEvent) => boolean | void;
    /** Крестик, средняя кнопка, Delete или вытащили из дока. Не задан — ничего не закрывается */
    onClose?: (item: DumbDockItem) => void;
    /** Вытащили закреплённый или нажали на нём Delete: открепить. Закрепляют перетаскиванием — это `onMove` в группу, где `accepts` */
    onUnpin?: (item: DumbDockItem) => void;
    /** Переставили. Не задан — порядок руками не меняется */
    onMove?: (move: DumbDockMove) => void;
    onContextMenu?: (item: DumbDockItem, e: MouseEvent) => void;
    /** Взяли или отпустили (`null`): панель вокруг не должна прятаться */
    onDrag?: (id: string | null) => void;
    /** Кнопка у подпункта папки, видна под мышью; нажали — папка закрывается. Без неё — ничего не возвращать */
    leafAction?: (item: DumbDockItem) => DumbDockLeafAction | undefined;
    /** Открыли папку или закрыли (`null`): панель вокруг не должна прятаться */
    onFolder?: (id: string | null) => void;
    /** Служебное в конце ряда: не двигается и не закрывается */
    tools?: readonly DumbDockTool[];
    /**
     * Непоместившееся: по умолчанию списком, `folder` — папкой, `false` — не показывать.
     * Функция — своя кнопка, стоит всегда
     */
    more?: false | 'folder' | ((hidden: () => DumbDockItem[]) => JSX.Element);
    /** Подпись кнопки «ещё» */
    moreLabel?: string;
    /** Закреплённая плашка — один значок без названия, как вкладка браузера; по умолчанию название остаётся */
    compactPinned?: boolean;
    /** Сторона значка, px; по умолчанию 48 */
    size?: number;
    /** До скольких ужимать значки, когда все не влезают, px; не задан — не ужимать, лишнее уходит под «ещё» */
    minSize?: number;
    /** Между значками и по краям, px; по умолчанию 8 */
    gap?: number;
    /** Во сколько раз растёт под мышью; по умолчанию 1.85 у значков и 1 у плашек */
    zoom?: number;
    /** Сколько места у дока, px, или счёт от стороны окна, вдоль которой он стоит; по умолчанию — окно без полей по 64 px */
    room?: number | ((screen: number) => number);
    /** Рядом открыто меню: `true` — не увеличивать, `hold` — замереть как есть, пока оно открыто */
    still?: boolean | 'hold';
    /** `false` — без движения; не задан — по системной настройке */
    animate?: boolean;
    closeSide?: CloseSideOption;
    /** Чем рисовать ссылку: `Link` своего роутера в обёртке */
    face?: (props: DumbDockFaceProps) => JSX.Element;
    /** Классы ВМЕСТО оформления кита — по частям */
    classes?: DumbDockClasses;
    labels?: {
        close?: string;
        unpin?: string;
        more?: string;
    };
    class?: JSX.HTMLAttributes<HTMLDivElement>['class'];
    'aria-label'?: string;
};
export declare function DumbDock(props: DumbDockProps): JSX.Element;
