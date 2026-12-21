import { describe, expect, it } from 'vitest'
import { newMastery } from '@/engine/mastery'
import { games, plan, weeklyGuide, playKey, schoolKey } from './plan'
import { fits, generate, sum } from './tasks'

describe('La plaza', () => {
  it('offers attainable tasks and one distinct answer for both courses and all levels', () => {
    for (const grade of [3, 4])
      for (const game of games)
        for (let level = 0; level < 4; level++) {
          const stories = new Set<string>()
          for (let seed = 0; seed < 70; seed++) {
            const t = generate(game, grade, level, seed, [])
            stories.add(t.story)
            expect(t.answer).toBeGreaterThanOrEqual(0)
            expect(t.choices).toContain(t.answer)
            expect(new Set(t.choices).size).toBe(3)
            expect(fits(t, t.start)).toBe(false)
            expect(fits(t, game === 'pizza' ? t.start.map((_, i) => Number(i < t.target[0])) : t.target)).toBe(true)
            if (t.tools) expect(t.target[0] % t.tools[0]).toBe(0)
            if (game === 'reparto') {
              expect(t.stock! - sum(t.target)).toBeLessThan(t.target.length)
              expect(t.target.every((n) => n === Math.floor(t.stock! / t.target.length))).toBe(true)
            }
            if (game === 'torre')
              expect(sum(t.target)).toBe(t.border ? 2 * (t.width! + t.height!) : t.width! * t.height!)
            expect(JSON.stringify(t)).not.toMatch(/NaN|undefined/)
          }
          expect(stories.size).toBeGreaterThan(2)
        }
  })
  it('separates same-day challenge level from delayed recall; two assisted attempts restore support', () => {
    const flags: Record<string, boolean> = {}
    const date = (day: number, i = 0) => new Date(2026, 1, day, 10, 0, i)
    function add(day: number, i: number, explain = true) {
      flags[playKey(4, date(day, i), { game: 'huerto', build: true, explain, variant: 'demo'+i })] = true
    }
    const view = (day: number) => plan(flags, 4, {}, date(day))
    const status = (day: number) => view(day).order.find((o) => o.game === 'huerto')!
    for (let i = 0; i < 3; i++) add(1, i)
    expect(status(1)).toMatchObject({ level: 1, box: 1 })
    expect(view(2).order[0].game).toBe('huerto')
    add(2, 1)
    expect(status(2).box).toBe(2)
    expect(weeklyGuide(view(2).week)?.step).toBe('recall')
    expect(view(3).order[0].game).not.toBe('huerto')
    expect(view(4).order[0].game).toBe('huerto')
    add(4, 1, false)
    expect(weeklyGuide(view(4).week)).toBeUndefined()
    add(4, 2, false)
    expect(weeklyGuide(view(4).week)?.step).toBe('explain')
    expect(view(5).order[0].reason).toContain('otra manera')
    expect(status(4)).toMatchObject({ level: 0, box: 0 })
    expect(view(8).week).toHaveLength(3)
    expect(plan(flags, 3, {}, date(4)).week).toHaveLength(0)
  })
  it('links due school skills and honors the latest family preference without leaking it to another grade', () => {
    const now = new Date()
    const m = { ...newMastery('money:change', now), attempts: 1 }
    const flags: Record<string, boolean> = {}
    const read = (grade = 3) => plan(flags, grade, { [m.skill]: m }, now).order[0].game
    expect(read()).toBe('mercado')
    flags[schoolKey(3, 'pizza', 100)] = true
    expect(read()).toBe('pizza')
    expect(read(4)).toBe('mercado')
    flags[schoolKey(3, 'auto', 101)] = true
    expect(read()).toBe('mercado')
  })
})
