import type { JSX } from '@solidjs/web';
import { type EdgeSide } from './edgeCore';
export type EdgePanelApi = {
    /** на экране ли панель: закреплена или выехала */
    shown: () => boolean;
    pinned: () => boolean;
    /** закрепить или открепить */
    toggle: () => void;
};
export type DumbEdgePanelProps = {
    /** у какого края стоит; по умолчанию — снизу */
    side?: EdgeSide;
    /** закреплена — видна всегда */
    pinned?: boolean;
    /** нажали булавку; не задан — булавки нет */
    onPinnedChange?: (pinned: boolean) => void;
    /** не прятать, даже если мышь ушла: открыто меню вне панели, тащат плашку. Открытое внутри панели она видит сама */
    busy?: () => boolean;
    /** панель выехала или спряталась */
    onToggle?: (shown: boolean) => void;
    /** дальше стольких px от края мышь считается ушедшей вглубь; по умолчанию 96 */
    deep?: number;
    /** сколько мышь держится у края до показа, мс; по умолчанию 120 */
    showDelay?: number;
    /** через сколько после ухода мыши прятать, мс; по умолчанию 450 */
    hideDelay?: number;
    /** за сколько панель выезжает, мс; по умолчанию 260 */
    showDuration?: number;
    /** за сколько уезжает, мс; по умолчанию 390 — уход мягче появления: плавный разгон вместо рывка в первых кадрах */
    hideDuration?: number;
    /** `false` — без движения; не задан — по системной настройке */
    animate?: boolean;
    /** классы значков булавки — свой набор даёт потребитель */
    icons?: {
        pin?: string;
        unpin?: string;
    };
    /** подписи булавки */
    labels?: {
        pin?: string;
        unpin?: string;
    };
    role?: JSX.HTMLAttributes<HTMLDivElement>['role'];
    'aria-label'?: string;
    class?: JSX.HTMLAttributes<HTMLDivElement>['class'];
    style?: JSX.CSSProperties;
    /** содержимое; функцией — если своей разметке нужны состояние и булавка */
    children: JSX.Element | ((api: EdgePanelApi) => JSX.Element);
};
export declare function DumbEdgePanel(props: DumbEdgePanelProps): JSX.Element;
