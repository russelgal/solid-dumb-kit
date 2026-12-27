export type DumbSidebarDock = {
    /** меню свёрнуто и работает доком */
    on: () => boolean;
    /** чьё окошко открыто */
    opened: () => string | null;
    /** открыть через паузу или сразу, если соседнее уже открыто */
    enter: (id: string) => void;
    /** закрыть через паузу: курсор успевает дойти до окошка */
    leave: () => void;
    /** открыть или закрыть сейчас же */
    show: (id: string | null) => void;
};
export declare const DockContext: import("solid-js").Context<DumbSidebarDock | null>;
/** Список внутри группы: в окошке он плиткой, и перестановка столбиком там не работает */
export declare const InGroupContext: import("solid-js").Context<boolean>;
/** Очередь показа: одно окошко на всё меню */
export declare function dockTimer(opened: () => string | null, set: (id: string | null) => void): {
    show: (id: string | null) => void;
    enter: (id: string) => void;
    leave: () => void;
    stop: () => void;
};
/**
 * Подпись у значка и рост значка под курсором. Узел подписи один на меню, место ему даёт якорь —
 * строка с атрибутом `data-dumb-tip`; сигналов нет, меню на движение мыши не пересчитывается
 */
export declare function dockTip(tip: () => HTMLElement | undefined): {
    point: (target: EventTarget | null) => void;
    hide: () => void;
};
