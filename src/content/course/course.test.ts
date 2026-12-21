import { describe, it, expect } from 'vitest'
import { SUBJECTS } from '@/types'
import { catalog, lesson, projects } from './index'
import { entry, plan, priority } from '@/world/course/progress'

describe('Temario de Primaria', () => {
  for (let g = 1; g <= 6; g++)
    for (const { id, name } of SUBJECTS) {
      it(g + 'º ' + name + ' tiene tres trimestres y actividades resolubles', () => {
        const list = catalog(id, g)
        expect(list).toHaveLength(id === 'math' ? (g >= 5 ? 36 : 30) : 18)
        expect(new Set(list).size).toBe(list.length)
        expect(projects[id][g - 1].filter(Boolean)).toHaveLength(3)
        list.forEach((title, i) => {
          for (let j = 0; j < (id === 'math' ? 10 : 5); j++) {
            const cards = lesson(id, g, i, j * 973, j, j % 5)
            expect(new Set(cards.map((q) => q.prompt)).size, title).toBe(3)
            for (const q of cards) {
              expect(q.title).toBe(title)
              expect([q.prompt, q.tip, q.answer, q.why].every((x) => x?.trim() && !/undefined|NaN/.test(x))).toBe(true)
              if (id === 'math') expect(q.answer).toMatch(/^\d+$/)
              else {
                expect(q.options).toContain(q.answer)
                expect(new Set(q.options).size).toBe(3)
              }
            }
          }
        })
      })
    }
  it('separa día, materia, proyecto y curso y respeta una elección familiar una vez', () => {
    const date = (d: number) => new Date(2026, 1, d, 12)
    const event = (d: number, ok = true, i = 1) => entry(2, 'science', date(d), i, ok)
    const flags: Record<string, boolean> = {
      [priority(2, 'science', 1, date(1).getTime())]: true,
      [event(1, false, -1)]: true,
    }
    const read = (d: number) => plan(flags, 2, 'science', 18, date(d))
    expect(read(1).next.index).toBe(1)
    flags[event(2)] = true
    flags[entry(2, 'science', new Date(2026, 1, 2, 13), 1, true)] = true
    expect(read(2).next.index).toBe(0)
    expect(read(2).recalled).toBe(0)
    expect(read(3).review).toBe(true)
    flags[event(3)] = true
    expect(read(4).recalled).toBe(1)
    expect(read(4).projects).toEqual([true, false, false])
    expect(read(5).review).toBe(false)
    expect(read(6).review).toBe(true)
    flags[event(6, false)] = true
    expect(read(7).recalled).toBe(0)
    expect(plan(flags, 3, 'science', 18, date(7)).done).toBe(0)
    expect(plan(flags, 2, 'history', 18, date(7)).done).toBe(0)
  })
})
