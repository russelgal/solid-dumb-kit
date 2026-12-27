import { type EdgeSide } from '@solid-dumb-kit/edge-panel';
/** Длина черты между группами вместе с её полями, px */
export declare const SEP = 9;
export type DockEngineOptions = {
    side: () => EdgeSide;
    /** Длина значка и толщина ряда, px */
    size: () => number;
    gap: () => number;
    pad: () => number;
    /** Во сколько раз растёт значок под мышью; 1 — не растёт */
    zoom: () => number;
    /** Длины у элементов разные (плашки с названиями) — снимать их наблюдателем */
    measured: () => boolean;
    /** Подписывать значок под мышью */
    named: () => boolean;
    /** `false` — без движения; не задан — по системной настройке */
    animate: () => boolean | undefined;
    /** Куда можно поставить элемент: номера мест в ряду без него. Пусто — его не взять */
    slots: (index: number) => readonly number[];
    removable: (index: number) => boolean;
    /** Держат на месте; `true` — нажатие забрали: ни перетаскивания, ни щелчка */
    onLong: (index: number, e: PointerEvent) => boolean;
    /** Взяли или отпустили (`null`) */
    onHold: (index: number | null) => void;
    /** `to` — место в ряду без самого элемента */
    onMove: (from: number, to: number) => void;
    onRemove: (index: number) => void;
    /** Длины сменились: в кадре, до отрисовки */
    onMeasure?: (sizes: ReadonlyArray<readonly [HTMLElement, number]>) => void;
};
export type DockEngine = {
    attach: (root: HTMLElement) => () => void;
    /** Разметка сменилась: порядок, состав, размеры, край */
    sync: () => void;
    /** Открыт список или меню: `true` — не увеличивать, `hold` — замереть как есть */
    still: (value: boolean | 'hold') => void;
    destroy: () => void;
};
export declare function createDockEngine(o: DockEngineOptions): DockEngine;
