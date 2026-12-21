import { describe, it, expect } from 'vitest'
import { SUBJECTS, DEFAULT_CHILD_SETTINGS } from '@/types'
import { catalog, lesson } from '@/content/course'
import { reading } from '@/content/course/reading'
import { makeChild } from '../rewards/testing'
import { itinerary, workbook } from '../garden/logic'
import { entry } from '../course/progress'
import { setting } from '../mail/logic'

describe('Auditoría de Primaria', () => {
  const ids = SUBJECTS.map((s) => s.id)
  it('mantiene las referencias del cuaderno y los requisitos de lectura', () => {
    for (let page = 7; page <= 48; page++) {
      expect(workbook(page).length).toBeGreaterThan(0)
      for (const i of workbook(page)) expect(catalog('math', 3)[i]).toBeTruthy()
    }
    for (let t = 0; t < 3; t++)
      for (let seed = 1; seed <= 30; seed++) {
        const story = reading('math', 4, t, seed, 0)
        expect(story.questions.at(-1)?.why).not.toContain('÷')
      }
    const names = ids.flatMap((id) => Array.from({ length: 6 }, (_, n) => catalog(id, n + 1)).flat())
    expect(names.length).toBeGreaterThanOrEqual(624)
  })
  for (let grade = 1; grade <= 6; grade++) {
    it('revisa variantes de cada tema y lectura de ' + grade + 'º', () => {
      for (const id of ids) {
        const names = catalog(id, grade)
        for (const [index, name] of names.entries()) {
          const prompts = new Set<string>()
          for (let v = 0; v < 20; v++) {
            const cards = lesson(id, grade, index, v * 751 + 17, v, v % 5)
            if (cards.length !== 3 || new Set(cards.map((q) => q.prompt)).size !== 3) throw Error(name)
            for (const q of cards) {
              prompts.add(q.prompt)
              if (!q.tip || !q.answer || !q.why || !q.prompt || /undefined|NaN/.test(JSON.stringify(q)))
                throw Error(name)
              if (id === 'math') {
                if (!/^\d{1,9}$/.test(q.answer)) throw Error(name)
                const sum = /^(\d+) ([+−×÷]) (\d+)$/.exec(q.why)
                if (
                  sum &&
                  (
                    {
                      '+': +sum[1] + +sum[3],
                      '−': +sum[1] - +sum[3],
                      '×': +sum[1] * +sum[3],
                      '÷': +sum[1] / +sum[3],
                    } as Record<string, number>
                  )[sum[2]] !== Number(q.answer)
                )
                  throw Error(q.why)
              } else if (
                !q.options.includes(q.answer) ||
                new Set(q.options.map((x) => x.trim().normalize('NFC'))).size !== 3
              )
                throw Error(name)
            }
          }
          expect(prompts.size, name).toBeGreaterThanOrEqual(3)
        }
        for (let t = 0; t < 3; t++)
          for (let level = 0; level < 4; level++) {
            const story = reading(id, grade, t, 32 + t, level)
            for (const q of story.questions)
              if (
                !q.why ||
                !q.hint ||
                !q.ask ||
                new Set(q.options).size !== q.options.length ||
                (q.options.length && !q.options.includes(q.answer))
              )
                throw Error(story.title)
          }
      }
    })
    it(
      'simula 180 días de clase con tres perfiles de ' + grade + 'º',
      () => {
        const child = makeChild({ grade, settings: { ...DEFAULT_CHILD_SETTINGS, subjects: ids } })
        for (const rate of [0, 2, 1]) {
          const flags = Object.fromEntries(ids.map((id) => [setting(grade, id, true, 1234567890123), true]))
          const seen = ids.map(() => new Set<number>())
          for (let day = 0; day < 180; day++) {
            const now = new Date(2026, 8, 7 + day + 2 * Math.floor(day / 5), 11)
            const stops = itinerary(child, flags, now, 3)
            if (new Set(stops.map((s) => s.id)).size !== 3) throw Error('repetición en sesión')
            for (const s of stops) {
              seen[ids.indexOf(s.id)].add(s.index)
              flags[entry(grade, s.id, now, s.index, rate !== 0 && day % rate === 0)] = true
            }
          }
          for (const [n, id] of ids.entries())
            expect(seen[n].size, id + ' ' + grade + ' ' + rate).toBe(catalog(id, grade).length)
        }
      },
      30000,
    )
  }
})
