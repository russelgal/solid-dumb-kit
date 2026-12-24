/** Панель у края окна: прячется и выезжает к мыши, как Dock macOS; булавка закрепляет. */
export { DumbEdgePanel, type DumbEdgePanelProps, type EdgePanelApi } from './DumbEdgePanel';
/** Движок автоскрытия без фреймворка — своей разметке, которой обёртка не подходит. */
export { createEdgeWatch, createExitPoint, type EdgeOptions, type EdgeSide, type EdgeWatch } from './edgeCore';
