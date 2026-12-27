import type { EdgeSide } from '@solid-dumb-kit/edge-panel';
/** Прибавка роста на расстоянии `d` от мыши: `zoom` под ней, ноль дальше `reach` */
export declare const grow: (d: number, zoom: number, reach: number) => number;
/** Сумма прибавок на пути `d` — насколько сдвинуть соседа. Точка под мышью неподвижна */
export declare const spread: (d: number, zoom: number, reach: number) => number;
export type Track = {
    sizes: readonly number[];
    gap: number;
    pad: number;
};
/** Длина дока с полями */
export declare const lengthOf: ({ sizes, gap, pad }: Track) => number;
/**
 * Середины элементов. `held` — вынут из ряда: `to` — перед каким из оставшихся для него
 * раздвинулось место; без `to` ряд сомкнут, будто его нет.
 */
export declare function centersOf({ sizes, gap, pad }: Track, held?: number, to?: number): number[];
/** Ближайшее к `x` из разрешённых мест: сравниваются середины, где элемент встал бы */
export declare function nearestSlot(track: Track, held: number, slots: readonly number[], x: number): number;
export type SlotEntry = {
    /** группа; у черты — `null` */
    group: string | null;
    /** стоит на месте: другие его не сдвигают */
    fixed?: boolean;
};
/**
 * Куда можно поставить элемент `from`: номера мест в ряду без него. В своей группе — между
 * закреплёнными по бокам, в чужой, если она принимает, — после последнего закреплённого.
 * `into` отвечает, пускает ли группа: своя — сортируется ли, чужая — принимает ли.
 */
export declare function slotsFor(seq: readonly SlotEntry[], from: number, into: (group: string) => boolean, groups: readonly string[]): number[];
export type FitGroup = {
    items: ReadonlyArray<{
        id: string;
        size: number;
        keep?: boolean;
    }>;
};
/**
 * Что показать, когда всё не влезло: с конца самой длинной группы, чтобы одна не выжила
 * другую. `keep` — остаётся всегда: открытое на экране, закреплённое.
 */
export declare function fitGroups(groups: readonly FitGroup[], gap: number, room: number): Set<string>;
type Box = {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
};
type Size = {
    width: number;
    height: number;
};
export declare const TAIL = 12;
/**
 * Где встать папке: напротив значка, но целиком в окне; `tail` — куда смотрит хвостик.
 * Поперёк — от края дока или значка, выросшего над ним; спрятанный док ещё едет, поэтому
 * берём место, где он встанет.
 */
export declare function folderPlace(side: EdgeSide, face: Box, dock: Box, folder: Size, screen: Size): {
    left: number;
    top: number;
    tail: number;
};
export {};
