import { type JSX } from '@solidjs/web';
import type { EdgeSide } from '@solid-dumb-kit/edge-panel';
import type { DumbDockFaceProps, DumbDockItem, DumbDockLeafAction } from './DumbDock';
export declare const FOLDER_STYLES: string;
/**
 * Тело значка: растёт к мыши. Есть подпункты — щелчок открывает папку, а не ссылку.
 * CSS-якоря у папки нет: значок стоит на `transform`, а якорь его не видит, — место
 * снимается один раз, на открытии.
 */
export declare function DockBody(props: {
    id: string;
    title: string;
    side: EdgeSide;
    class?: string;
    /** Подпункты; нет — обычный значок */
    items?: readonly DumbDockItem[];
    /** Показать их слоями под значком */
    stack?: boolean;
    shown: boolean;
    /** Сюда кладётся «открыть»: о долгом нажатии знает движок */
    folders: Map<string, () => void>;
    onToggle: (open: boolean) => void;
    onOpen?: (item: DumbDockItem, e: MouseEvent) => void;
    action: (item: DumbDockItem) => DumbDockLeafAction | undefined;
    face: (props: DumbDockFaceProps) => JSX.Element;
    classes: {
        folder: string;
        leaf: string;
    };
    children: JSX.Element;
}): JSX.Element;
