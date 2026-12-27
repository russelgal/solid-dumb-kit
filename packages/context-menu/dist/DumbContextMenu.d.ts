import type { JSX } from '@solidjs/web';
export type MenuItem = {
    kind: 'separator';
} | {
    kind?: 'item';
    /** что написано */
    label: string;
    /** класс значка — свой набор даёт потребитель */
    icon?: string;
    /** выбран ли: задан — слева от значка колонка под галку, у невыбранного она пустая */
    checked?: boolean;
    /** подсказка справа: сочетание клавиш */
    hint?: string;
    disabled?: boolean;
    /** опасный пункт красится и стоит внизу: удаление, сброс */
    danger?: boolean;
    /**
     * Вложенное меню. Пункт с `items` раскрывает подменю вбок и сам ничего не
     * делает — `run` у него не нужен и не вызывается. Вложенность любая:
     * панель рекурсивна.
     */
    items?: Array<MenuItem>;
    run?: () => void;
};
export type DumbContextMenuProps = {
    /** пункты; пересчитываются на каждое открытие — можно зависеть от выделения */
    items: () => Array<MenuItem>;
    /** внутри чего ловим правый клик; не задан — весь документ */
    target?: () => HTMLElement | null;
    /** не открывать: правый клик по полю ввода лучше отдать браузеру */
    disabled?: () => boolean;
    /** меню открылось/закрылось */
    onToggle?: (open: boolean) => void;
    /**
     * Открывать самому — из своего `onContextMenu`. С `ref` меню окно не слушает
     * (`target` не нужен): правый клик ловит тот, кому он положен, и зовёт `open`.
     */
    ref?: (api: ContextMenuApi) => void;
    class?: string;
};
export type ContextMenuApi = {
    /** открыть в точке события; браузерное меню гасится */
    open: (ev: MouseEvent) => void;
    close: () => void;
};
export declare function DumbContextMenu(props: DumbContextMenuProps): JSX.Element;
