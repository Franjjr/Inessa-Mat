import { it, expect } from 'vitest'
import { makeChild } from '../rewards/testing'
import { playKey, plan } from '../plaza/plan'
import { allowed, alternative, deck, level, recommend, record, resultKey, same, setting, value } from './logic'
import { shelves } from './letters'
import { DEFAULT_CHILD_SETTINGS } from '@/types'

it('offers one unambiguous partner for every clue, including reverse and advanced play across all six grades', () => {
  for (const years of Object.values(shelves)) {
    expect(years).toHaveLength(6)
    for (const year of years) {
      expect(year.length).toBeGreaterThanOrEqual(2)
      for (const letter of year) {
        expect(letter.pairs).toHaveLength(4)
        for (const pair of letter.pairs) expect(pair).toHaveLength(2)
        for (const i of [0, 1]) expect(new Set(letter.pairs.map((p) => p[i])).size, letter.title).toBe(4)
        const past = []
        for (let i = 0; i < 6; i++) {
          const round = deck(letter, past, 0, i)
          expect(round.questions).toHaveLength(Math.min(4, 2 + Math.floor(i / 2)))
          for (const q of round.questions) expect(q.options.filter((x) => x === q.answer)).toHaveLength(1)
          past.push({ index: i % 2, clean: true, day: '2026-01-10', host: 1 })
        }
      }
    }
  }
})
it('honours enabled courses, extra workshop switches, and grade isolation', () => {
  const flags = {
    [setting(2, 'language', true, 101)]: true,
    [setting(2, 'language', false, 100)]: true,
    [setting(2, 'history', true, 100)]: true,
  }
  const profile = (grade: number) =>
    makeChild({ grade, settings: { ...DEFAULT_CHILD_SETTINGS, subjects: ['science'], subjectsChosen: true } })
  expect(allowed(profile(2), flags).map((s) => s.id)).toEqual(['language', 'science', 'history'])
  expect(allowed(profile(3), flags).map((s) => s.id)).toEqual(['science'])
  expect(allowed(profile(2), { ...flags, [setting(2, 'language', false, 102)]: true }).map((s) => s.id)).toEqual([
    'science',
    'history',
  ])
})
it('suggests a missed letter the next day and requires different letters to level up', () => {
  const flags: Record<string, boolean> = {}
  for (let i = 0; i < 4; i++) flags[resultKey(2, 'science', 0, true, 0, new Date(2026, 1, 1, 12, i))] = true
  expect(level(record(flags, 2, 'science'))).toBe(0)
  flags[resultKey(2, 'science', 1, true, 1, new Date(2026, 1, 1, 13))] = true
  expect(level(record(flags, 2, 'science'))).toBe(1)
  for (let i = 0; i < 2; i++) flags[resultKey(2, 'science', 1, false, 0, new Date(2026, 1, 1, 14, i))] = true
  const past = record(flags, 2, 'science')
  expect(level(past)).toBe(0)
  expect(recommend(past, 4, '2026-02-02')).toBe(1)
  expect(record(flags, 3, 'science')).toHaveLength(0)
  expect(record(flags, 2, 'language')).toHaveLength(0)
})
it('never accepts just swapping addends, gives a real alternative and keeps first grade additive', () => {
  for (let g = 1; g <= 6; g++) {
    const p = { a: Math.min(g + 2, 5), b: 2, op: '+' as const }
    const alt = alternative(p, g)!
    expect(same(p, { ...p, a: p.b, b: p.a })).toBe(true)
    expect(value(alt)).toBe(value(p))
    expect(same(alt, p)).toBe(false)
    if (g === 1) expect(alt.op).not.toBe('×')
  }
})
it('does not increase plaza difficulty by replaying the same board', () => {
  const flags: Record<string, boolean> = {}
  for (let i = 0; i < 5; i++)
    flags[playKey(3, new Date(2026, 1, 1, 12, i), { game: 'reparto', variant: 'same', build: true, explain: true })] =
      true
  expect(plan(flags, 3, {}, new Date()).order.find((o) => o.game === 'reparto')?.level).toBe(0)
})
