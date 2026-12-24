export type EdgeSide = 'top' | 'bottom' | 'left' | 'right';
export type EdgeOptions = {
    side: () => EdgeSide;
    /** показать или спрятать */
    onChange: (shown: boolean) => void;
    /** не прятать и без мыши: открыто меню, тащат плашку */
    busy?: () => boolean;
    /** дальше стольких px от края мышь «ушла вглубь» */
    deep?: () => number | undefined;
    /** сколько мышь держится у края до показа, мс: пролёт мимо — не просьба */
    showDelay?: () => number | undefined;
    /** через сколько после ухода прятать, мс */
    hideDelay?: () => number | undefined;
};
export type EdgeWatch = {
    /** панель: наведение и фокус внутри неё держат её на экране */
    attach: (el: HTMLElement) => () => void;
    /** показать сейчас; спрячется сама: мышь уйдёт вглубь или страницу пролистнут вниз */
    show: () => void;
    destroy: () => void;
};
export declare const DEEP = 96;
export declare const SHOW_DELAY = 120;
export declare const HIDE_DELAY = 450;
type Point = {
    clientX: number;
    clientY: number;
};
/**
 * Где мышь вышла из окна. За окном браузер молчит, а в событии выхода при рывке
 * может прийти место, где она ещё не дошла до края: сотня пикселей за кадр —
 * обычное дело. Поэтому последний шаг продолжаем по прямой до границы окна.
 *
 * Продолжаем не дальше двух таких шагов: мышь могла уйти и в середине окна — на
 * чужое окно поверх нашего, и к краю её тогда никто не вёл.
 */
export declare function createExitPoint(): {
    /** каждое движение внутри окна */
    move: (e: Point) => void;
    /** событие выхода → точка на границе; не дотянуться — место из события */
    leave(e: Point, width: number, height: number): Point;
};
/** С чего панель начинает: без мыши — видимой */
export declare const startsShown: () => boolean;
export declare function createEdgeWatch(opts: EdgeOptions): EdgeWatch;
export {};
