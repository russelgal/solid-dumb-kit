/** Док, как в macOS: группы, рост к мыши, плавная перестановка, вытащил — закрыл. Значками или плашками. */
export {
  DumbDock,
  type DumbDockClasses,
  type DumbDockFaceProps,
  type DumbDockGroup,
  type DumbDockItem,
  type DumbDockLeafAction,
  type DumbDockMove,
  type DumbDockProps,
  type DumbDockTool,
  type DumbDockView,
} from './DumbDock'

/** Движок без фреймворка и его арифметика — своей разметке, которой обёртка не подходит. */
export { createDockEngine, type DockEngine, type DockEngineOptions } from './dockCore'
export { centersOf, fitGroups, grow, lengthOf, nearestSlot, slotsFor, spread } from './dockMath'
