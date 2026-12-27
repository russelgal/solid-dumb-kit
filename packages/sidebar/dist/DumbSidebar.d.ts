import type { JSX } from '@solidjs/web';
/** Класс строки меню — своей ссылке или кнопке; внутрь кладётся `DumbSidebarFace` */
export declare const DUMB_SIDE_ROW = "dumb-side-row";
/** Класс «гаснет в рейке» — своему содержимому нижнего блока и строк */
export declare const DUMB_SIDE_FADE = "dumb-side-fade";
export type DumbSidebarLabels = {
    /** подпись кнопки у развёрнутого меню */
    collapse?: string;
    /** подпись кнопки у свёрнутого */
    pin?: string;
    /** подсказка кнопки у развёрнутого меню */
    collapseTitle?: string;
    /** подсказка кнопки у свёрнутого */
    pinTitle?: string;
};
export type DumbSidebarProps = {
    /** меню свёрнуто до значков */
    rail?: boolean;
    /** нажали «Свернуть» или «Закрепить»; не задан — кнопки нет */
    onRail?: (rail: boolean) => void;
    /**
     * свёрнутое меню под курсором: `peek` (по умолчанию) раскрывается поверх страницы, `dock` стоит на месте —
     * значок подрастает, сбоку его подпись, а у группы окошко с её пунктами плиткой. Кнопка закрепления — внизу
     */
    hover?: 'peek' | 'dock';
    /** название навигации для программ чтения с экрана */
    label?: string;
    /** тексты кнопки */
    labels?: DumbSidebarLabels;
    /** класс значка кнопки; не задан — три линии */
    toggleIcon?: string;
    /** «жидкое стекло» вместо плотной пластины; светлое или тёмное — по `color-scheme` темы */
    glass?: boolean;
    /**
     * знак приложения в начале верхней строки — обычно ссылка на главную. С ним кнопка сворачивания становится значком
     * справа и в рейке гаснет: в рейке виден один знак, раскрытое меню кнопку возвращает
     */
    brand?: JSX.Element;
    /** своё в верхней строке, справа от кнопки; в рейке гаснет */
    top?: JSX.Element;
    /** блок, прижатый к низу */
    bottom?: JSX.Element;
    /** правый клик где угодно по меню: открыть своё контекстное */
    onContextMenu?: (event: MouseEvent) => void;
    /** класс и стиль корня — распорки: здесь же переопределяются переменные `--dumb-side-*` */
    class?: JSX.HTMLAttributes<HTMLDivElement>['class'];
    style?: JSX.CSSProperties;
    /** пункты: свои `<li>` или `DumbSidebarItems` */
    children: JSX.Element;
};
export declare function DumbSidebar(props: DumbSidebarProps): JSX.Element;
export type DumbSidebarFaceProps = {
    /** класс значка (`icon-[solar--box-bold]`) или готовый узел: картинка, свой svg */
    icon: JSX.Element;
    label: JSX.Element;
    /** счётчик у значка; пусто и ноль — кружка нет, числа больше 99 — «99+» */
    badge?: number | string;
};
/** Лицо строки: значок, счётчик и подпись — внутрь своей ссылки */
export declare function DumbSidebarFace(props: DumbSidebarFaceProps): JSX.Element;
export type DumbSidebarGroupProps = DumbSidebarFaceProps & {
    /** группа раскрыта */
    open?: boolean;
    /** нажали заголовок */
    onToggle?: (open: boolean) => void;
    /** внутри текущая страница: свёрнутая группа отмечена */
    active?: boolean;
    /** подсказка заголовка: в рейке подписи не видно */
    title?: string;
    /** класс шеврона; не задан — свой рисунок */
    chevronIcon?: string;
    /** нажали на заголовок: сюда — `press` из `DumbSidebarItems`, чтобы переставлять и группы */
    onPress?: (event: PointerEvent) => void;
    /** пункты группы: свои `<li>` или `DumbSidebarItems` */
    children: JSX.Element;
};
export declare function DumbSidebarGroup(props: DumbSidebarGroupProps): JSX.Element;
