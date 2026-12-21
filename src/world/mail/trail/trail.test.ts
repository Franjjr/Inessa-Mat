import { it, expect } from 'vitest'
import { SUBJECTS } from '@/types'
import { round, maths, scrambled, swap } from './logic'
import { eventKey, attempts, track } from './progress'
it('builds three playable challenges per grade and subject without starting in the right order', () => {
  for (let grade = 1; grade <= 6; grade++)
    for (const { id } of SUBJECTS)
      for (let i = 0; i < 3; i++)
        for (let seed = 0; seed < 8; seed++) {
          const r = round(grade, id, i, seed)
          expect(new Set(r.pieces).size).toEqual(r.pieces.length)
          expect(r.pieces.length).toBeGreaterThanOrEqual(2)
          expect(r.tiles).not.toEqual(r.pieces)
          expect([...r.tiles].sort()).toEqual([...r.pieces].sort())
          expect(r.options.filter((x) => x === r.answer)).toHaveLength(1)
          expect(r.why.length).toBeGreaterThan(10)
          expect(JSON.stringify(r)).not.toMatch(/undefined|NaN/)
        }
})
it('generates comparable times, amounts, equivalent units and rational numbers', () => {
  function read(t: string) {
    if (t.includes('●')) return t.length
    if (t.includes(':')) {
      const [h, m] = t.split(':').map(Number)
      expect(m).toBeLessThan(60)
      return h * 60 + m
    }
    if (t.includes('/')) {
      const [a, b] = t.split('/').map(Number)
      return a / b
    }
    const [x, o, y] = t.replace(',', '.').split(' ')
    const a = +x
    if (o === '×') return a * Number(y)
    if (o === '+') return a + Number(y)
    if (o === '−') return a - Number(y)
    return o === '%' || o === 'cm' ? a / 100 : a
  }
  for (let grade = 1; grade <= 6; grade++)
    for (let idx = 0; idx < 3; idx++)
      for (let seed = 0; seed < 120; seed++) {
        const r = maths(grade, idx, seed)
        const a = r.pieces.map(read)
        const step = a[1] - a[0]
        expect(step).toBeGreaterThan(0)
        for (let j = 2; j < a.length; j++) expect(a[j] - a[j - 1]).toBeCloseTo(step)
        const expected =
          grade === 6 && idx === 0
            ? a[0] - 1
            : grade === 6 && idx === 1
              ? a.at(-1)!
              : grade === 5 && idx === 1
                ? 0.5
                : a.at(-1)! + step
        expect(read(r.answer)).toBeCloseTo(expected)
        expect(read(r.other)).not.toBeCloseTo(expected)
      }
})
it('keeps assistance, recall and suggestions separate across local dates, grades and subjects', () => {
  const flags: Record<string, boolean> = {}
  function add(day: number, index: number, order = true, reason = true) {
    flags[eventKey(2, 'science', new Date(2026, 11, day, 10, Object.keys(flags).length), index, order, reason)] = true
  }
  const route = (day: number) => track(attempts(flags, 2, 'science'), '2026-12-' + day)
  add(20, 0)
  add(20, 0)
  expect(route(20).positions[0].box).toBe(1)
  expect(route(20).next.index).toBe(1)
  expect(route(21).next.index).toBe(0)
  add(21, 0)
  expect(route(21).positions[0].box).toBe(2)
  expect(route(23).review).toBe(false)
  expect(route(24).review).toBe(true)
  add(24, 0, true, false)
  expect(route(24).positions[0].box).toBe(0)
  add(24, 0)
  expect(route(24).positions[0].box).toBe(0)
  expect(route(25).review).toBe(true)
  expect(attempts(flags, 2, 'math')).toEqual([])
  expect(attempts(flags, 3, 'science')).toEqual([])
})

it('reverses a single swap without changing the saved sequence', () => {
  for (let seed = 0; seed < 60; seed++) {
    const order = round(2, 'science', 0, seed).pieces
    const tiles = scrambled(order, seed)
    const diff = tiles.flatMap((t, i) => (t !== order[i] ? [i] : []))
    expect(diff).toHaveLength(2)
    expect(swap(tiles, diff[0], diff[1])).toEqual(order)
  }
})
