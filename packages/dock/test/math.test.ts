import { describe, expect, it } from 'vitest'
import { centersOf, fitGroups, folderPlace, grow, lengthOf, nearestSlot, slotsFor, spread, type SlotEntry } from '../src/dockMath'

describe('рост к мыши', () => {
  it('сдвиг — сумма роста: значки раздвигаются ровно настолько, насколько выросли', () => {
    let sum = 0
    for (let d = 0; d < 200; d += 0.5) {
      expect(spread(d, 1.85, 109)).toBeCloseTo(sum, 1)
      sum += grow(d + 0.25, 1.85, 109) * 0.5
    }
    expect(spread(0, 1.85, 109)).toBe(0)
    expect(spread(-60, 1.85, 109)).toBeCloseTo(-spread(60, 1.85, 109))
  })
})

describe('места в ряду', () => {
  const track = { sizes: [100, 40, 60], gap: 10, pad: 5 }
  it('середины и длина при разных длинах', () => {
    expect(lengthOf(track)).toBe(230)
    expect(centersOf(track)).toEqual([55, 135, 195])
  })
  it('взяли: место раздвигается там, где держат; вытащили — ряд сомкнут', () => {
    expect(centersOf(track, 0, 0)).toEqual(centersOf(track))
    expect(centersOf(track, 0, 2)).toEqual([175, 25, 85])
    expect(centersOf(track, 0)).toEqual([undefined, 25, 85])
  })
  it('ближайшее место — по серединам и только из разрешённых', () => {
    expect(nearestSlot(track, 0, [0, 1, 2], 55)).toBe(0)
    expect(nearestSlot(track, 0, [0, 1, 2], 400)).toBe(2)
    expect(nearestSlot(track, 0, [0, 1], 400)).toBe(1)
  })
})

describe('куда можно поставить', () => {
  const t = (group: string, fixed = false): SlotEntry => ({ group, fixed })
  const sep: SlotEntry = { group: null }
  // [Дашборд, a] | [b, c] | [d]
  const seq = [t('pin', true), t('pin'), sep, t('sec'), t('sec'), sep, t('doc')]
  const groups = ['pin', 'sec', 'doc']
  it('внутри своей группы, закреплённое не сдвинуть', () => {
    expect(slotsFor(seq, 1, (g) => g === 'pin', groups)).toEqual([1])
    expect(slotsFor(seq, 3, (g) => g === 'sec', groups)).toEqual([3, 4])
    expect(slotsFor(seq, 0, () => true, groups)).toContain(0)
  })
  it('в чужую — если принимает, после неподвижного', () => {
    expect(slotsFor(seq, 3, (g) => g === 'sec' || g === 'pin', groups)).toEqual([1, 2, 3, 4])
  })
  it('в пустую — у её черты', () => {
    // [] | [b, c]
    expect(slotsFor([sep, t('sec'), t('sec')], 1, () => true, ['pin', 'sec'])).toEqual([0, 1, 2])
  })
  it('не сортируется и никуда не пускают — только своё место; черта не берётся', () => {
    expect(slotsFor(seq, 4, () => false, groups)).toEqual([4])
    expect(slotsFor(seq, 2, () => true, groups)).toEqual([])
  })
})

it('не влезло: прячется конец самой длинной группы, нужное остаётся', () => {
  const g = (ids: string[], keep = '') => ({ items: ids.map((id) => ({ id, size: 40, keep: id === keep })) })
  const shown = fitGroups([g(['a', 'b', 'c', 'd'], 'd'), g(['x', 'y'])], 10, 200)
  expect([...shown]).toEqual(['a', 'd', 'x', 'y'])
  expect(fitGroups([g(['a'], 'a')], 10, 5).has('a')).toBe(true)
})

describe('folderPlace', () => {
  const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height })
  const screen = { width: 1000, height: 800 }
  const folder = { width: 200, height: 300 }

  it('напротив значка, зазор — хвостик; у края окна папка сдвинута, хвостик остаётся на значке', () => {
    const dock = box(100, 732, 800, 60)
    expect(folderPlace('bottom', box(480, 740, 40, 40), dock, folder, screen)).toEqual({ left: 400, top: 420, tail: 100 })
    expect(folderPlace('bottom', box(20, 740, 40, 40), dock, folder, screen)).toEqual({ left: 8, top: 420, tail: 32 })
    expect(folderPlace('right', box(948, 380, 40, 40), box(932, 100, 60, 600), folder, screen)).toEqual({ left: 720, top: 250, tail: 150 })
  })

  it('спрятанный док ещё едет — место там, где он встанет', () => {
    expect(folderPlace('bottom', box(480, 808, 40, 40), box(100, 800, 800, 60), folder, screen).top).toBe(420)
    expect(folderPlace('left', box(-60, 380, 40, 40), box(-68, 100, 60, 600), folder, screen).left).toBe(80)
  })
})
