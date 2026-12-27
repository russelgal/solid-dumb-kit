// Арифметика дока: ни DOM, ни фреймворка.
//
// Док — последовательность элементов вдоль одной оси: значки, плашки разной длины и
// черты между группами. Всё считается от их длин, места в окне здесь не нужны.

import type { EdgeSide } from '@solid-dumb-kit/edge-panel'

/** Прибавка роста на расстоянии `d` от мыши: `zoom` под ней, ноль дальше `reach` */
export const grow = (d: number, zoom: number, reach: number) =>
  Math.abs(d) >= reach ? 0 : ((zoom - 1) * (1 + Math.cos((Math.PI * d) / reach))) / 2

/** Сумма прибавок на пути `d` — насколько сдвинуть соседа. Точка под мышью неподвижна */
export const spread = (d: number, zoom: number, reach: number) => {
  const near = Math.max(-reach, Math.min(reach, d))
  return ((zoom - 1) * (near + (reach / Math.PI) * Math.sin((Math.PI * near) / reach))) / 2
}

export type Track = { sizes: readonly number[]; gap: number; pad: number }

/** Длина дока с полями */
export const lengthOf = ({ sizes, gap, pad }: Track) =>
  pad * 2 + sizes.reduce((sum, s) => sum + s, 0) + gap * Math.max(0, sizes.length - 1)

/**
 * Середины элементов. `held` — вынут из ряда: `to` — перед каким из оставшихся для него
 * раздвинулось место; без `to` ряд сомкнут, будто его нет.
 */
export function centersOf({ sizes, gap, pad }: Track, held = -1, to?: number): number[] {
  const out: number[] = []
  let at = pad
  let k = 0
  const hole = () => {
    if (to !== k || held < 0) return
    out[held] = at + sizes[held]! / 2
    at += sizes[held]! + gap
  }
  for (let i = 0; i < sizes.length; i++) {
    if (i === held) continue
    hole()
    out[i] = at + sizes[i]! / 2
    at += sizes[i]! + gap
    k++
  }
  hole()
  return out
}

/** Ближайшее к `x` из разрешённых мест: сравниваются середины, где элемент встал бы */
export function nearestSlot(track: Track, held: number, slots: readonly number[], x: number): number {
  const others = track.sizes.filter((_, i) => i !== held)
  let best = slots[0] ?? held
  let least = Infinity
  let at = track.pad + track.sizes[held]! / 2
  for (let k = 0; k <= others.length; k++) {
    const d = Math.abs(at - x)
    if (d < least && slots.includes(k)) {
      least = d
      best = k
    }
    at += (others[k] ?? 0) + track.gap
  }
  return best
}

export type SlotEntry = {
  /** группа; у черты — `null` */
  group: string | null
  /** стоит на месте: другие его не сдвигают */
  fixed?: boolean
}

/**
 * Куда можно поставить элемент `from`: номера мест в ряду без него. В своей группе — между
 * закреплёнными по бокам, в чужой, если она принимает, — после последнего закреплённого.
 * `into` отвечает, пускает ли группа: своя — сортируется ли, чужая — принимает ли.
 */
export function slotsFor(seq: readonly SlotEntry[], from: number, into: (group: string) => boolean, groups: readonly string[]): number[] {
  const own = seq[from]?.group
  if (own == null) return []
  const rest = seq.filter((_, i) => i !== from)
  const slots = new Set<number>([from])
  for (const id of groups) {
    if (!into(id) || (id === own && seq[from]!.fixed)) continue
    let lo = rest.findIndex((e) => e.group === id)
    if (lo < 0) {
      // пустая группа: она там, где её черта, — или на месте, откуда взяли единственный
      if (id === own) lo = from
      else {
        const before = groups.indexOf(id)
        const next = rest.findIndex((e) => e.group !== null && groups.indexOf(e.group) > before)
        // перед чертой, за которой начинается следующая группа
        lo = next < 0 ? rest.length : next && rest[next - 1]!.group === null ? next - 1 : next
      }
      slots.add(lo)
      continue
    }
    let hi = lo
    while (hi < rest.length && rest[hi]!.group === id) hi++
    for (let i = lo; i < hi; i++) {
      if (!rest[i]!.fixed) continue
      if (id === own && i >= from) {
        hi = i
        break
      }
      lo = i + 1
    }
    for (let k = lo; k <= hi; k++) slots.add(k)
  }
  return [...slots].sort((a, b) => a - b)
}

export type FitGroup = { items: ReadonlyArray<{ id: string; size: number; keep?: boolean }> }

/**
 * Что показать, когда всё не влезло: с конца самой длинной группы, чтобы одна не выжила
 * другую. `keep` — остаётся всегда: открытое на экране, закреплённое.
 */
export function fitGroups(groups: readonly FitGroup[], gap: number, room: number): Set<string> {
  const left = groups.map((g) => [...g.items])
  const extent = (items: ReadonlyArray<{ size: number }>) => items.reduce((sum, i) => sum + i.size + gap, 0)
  let total = left.reduce((sum, g) => sum + extent(g), 0)
  while (total > room) {
    const [longest] = left
      .filter((g) => g.some((i) => !i.keep))
      .sort((a, b) => extent(b) - extent(a))
    if (!longest) break
    const at = longest.findLastIndex((i) => !i.keep)
    total -= longest[at]!.size + gap
    longest.splice(at, 1)
  }
  return new Set(left.flatMap((g) => g.map((i) => i.id)))
}

type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number }
type Size = { width: number; height: number }
/** Поле до края окна и зазор между значком и папкой — ровно хвостик, px */
const EDGE = 8
export const TAIL = 12

/**
 * Где встать папке: напротив значка, но целиком в окне; `tail` — куда смотрит хвостик.
 * Поперёк — от края дока или значка, выросшего над ним; спрятанный док ещё едет, поэтому
 * берём место, где он встанет.
 */
export function folderPlace(side: EdgeSide, face: Box, dock: Box, folder: Size, screen: Size): { left: number; top: number; tail: number } {
  const inside = (at: number, size: number, room: number) => Math.max(EDGE, Math.min(at - size / 2, room - size - EDGE))
  if (side === 'left' || side === 'right') {
    const at = face.top + face.height / 2
    const top = inside(at, folder.height, screen.height)
    const left =
      side === 'left'
        ? Math.max(face.right, dock.right, dock.width + EDGE) + TAIL
        : Math.min(face.left, dock.left, screen.width - dock.width - EDGE) - TAIL - folder.width
    return { left, top, tail: at - top }
  }
  const at = face.left + face.width / 2
  const left = inside(at, folder.width, screen.width)
  const top =
    side === 'top'
      ? Math.max(face.bottom, dock.bottom, dock.height + EDGE) + TAIL
      : Math.min(face.top, dock.top, screen.height - dock.height - EDGE) - TAIL - folder.height
  return { left, top, tail: at - left }
}
