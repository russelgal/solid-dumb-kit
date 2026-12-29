import type { Accessor } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { type CloseSideOption } from '@solid-dumb-kit/shared';
/** Часть окна: готовая разметка или — у окна с `when` — функция от значения. */
export type DumbModalPart<T> = JSX.Element | ((value: Accessor<T>) => JSX.Element);
export type DumbModalProps<T = unknown> = {
    /** открыто ли; либо это, либо `when` */
    open?: () => boolean;
    /**
     * Что показывает окно: запись, день, вопрос. Есть значение — окно открыто,
     * пусто — закрывается. Дети, заголовок и низ функцией получают значение
     * аксессором, и оно не гаснет, пока окно доигрывает закрытие.
     */
    when?: T | false | null | undefined;
    onClose: () => void;
    /** заголовок; не задан — шапки нет вовсе */
    title?: DumbModalPart<T>;
    /** низ окна: кнопки */
    footer?: DumbModalPart<T>;
    children: DumbModalPart<T>;
    /**
     * Спросить перед закрытием. Вернул `false` — окно остаётся. Сюда вешают
     * «есть несохранённое»: браузер закрывает по Esc молча, и правка теряется.
     */
    onBeforeClose?: () => boolean | Promise<boolean>;
    /** не закрывать по клику на подложку; по умолчанию закрывает */
    keepOnBackdrop?: boolean;
    /** не закрывать по Esc; по умолчанию закрывает */
    keepOnEsc?: boolean;
    /** ширина окна, css; по умолчанию `min(560px, 92vw)` */
    width?: string;
    /**
     * С какой стороны крестик. По умолчанию решает платформа: в macOS слева, в
     * Windows и Linux справа — там, где рука его и ищет.
     */
    closeSide?: CloseSideOption;
    /** анимировать; по умолчанию да, но не при prefers-reduced-motion */
    animate?: boolean;
    class?: string;
    style?: JSX.CSSProperties;
};
export declare function DumbModal<T = unknown>(props: DumbModalProps<T>): JSX.Element;
