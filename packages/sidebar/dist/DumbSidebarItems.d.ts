import type { JSX } from '@solidjs/web';
export type DumbSidebarRowApi = {
    /** начало перестановки: `onPointerDown={press}` своей ссылке или кнопке, `onPress={press}` группе */
    press: (event: PointerEvent) => void;
};
export type DumbSidebarItemsProps<T extends {
    id: string;
}> = {
    /** показанные пункты по порядку */
    items: readonly T[];
    /** переставили: места среди `items`; не задан — перестановки нет */
    onMove?: (from: number, to: number) => void;
    /** содержимое строки; `item` — функция, как у `<For keyed>` со своим ключом */
    children: (item: () => T, row: DumbSidebarRowApi) => JSX.Element;
};
export declare function DumbSidebarItems<T extends {
    id: string;
}>(props: DumbSidebarItemsProps<T>): JSX.Element;
/**
 * Бросок пункта не открывает раздел. Щелчок после удержания со сдвигом гасится на пути вниз,
 * до обработчиков ссылок и кнопок, — поэтому свой слушатель с capture, а не onClick
 */
export declare function swallowDropClick(el: HTMLElement): void;
