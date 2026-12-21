import { it, expect, describe } from 'vitest'
import { SUBJECTS } from '@/types'
import { reading } from './index'
import { catalog, lesson } from '..'
import { transfer } from '../transfer'
import { challenge, coaching, trace } from '@/world/course/coaching'
describe('Razonamiento en todo el temario', () => {
  for (let g = 1; g <= 6; g++)
    for (const { id, name } of SUBJECTS) {
      it(name + ' ' + g + 'º · tres lecturas, pistas y pruebas', () => {
        const titles = new Set()
        for (let term = 0; term < 3; term++) {
          const variants = new Set()
          for (let seed = 0; seed < (id === 'math' ? 60 : 1); seed++) {
            const r = reading(id, g, term, seed, seed % 5)
            titles.add(r.title)
            variants.add(r.lines.join())
            expect(r.questions).toHaveLength(id === 'math' ? 4 : 3)
            expect(new Set(r.lines).size).toBe(3)
            expect(r.lines).toContain(r.questions[2].answer)
            expect(r.talk?.endsWith('?') || r.talk?.endsWith('.')).toBe(true)
            for (const q of r.questions) {
              expect(
                [q.answer, q.ask, q.hint, q.why, ...q.options].every((x) => x?.trim() && !/undefined|NaN/.test(x)),
              ).toBe(true)
              if (q.options.length) {
                expect(q.options).toContain(q.answer)
                expect(new Set(q.options).size).toBe(q.options.length)
              } else expect(q.answer).toMatch(/^\d+$/)
            }
          }
          if (id === 'math') expect(variants.size).toBeGreaterThan(30)
        }
        if (id !== 'math') expect(titles.size).toBe(3)
      })
      it(name + ' ' + g + 'º · rotación y reconstrucción', () => {
        const topics = catalog(id, g)
        if (id !== 'math') expect(transfer[id][g - 1].split('|')).toHaveLength(topics.length)
        for (const [i, title] of topics.entries()) {
          const first = lesson(id, g, i, i, 0)[0]
          const modes = new Set()
          for (let visit = 1; visit <= 5; visit++) {
            const card = lesson(id, g, i, i * 9 + visit, visit, 2)[2]
            if (id !== 'math' && visit === 1) expect(card.answer, title).not.toBe(first.prompt)
            const task = challenge(card, visit, 2, visit * 51 + i)
            modes.add(task.mode)
            if (task.check) expect(task.check.options).toContain(task.check.answer)
            if (task.mode === 'range') {
              const [lo, hi] = task.check!.answer.split(' – ').map(Number)
              expect(+card.answer >= lo && +card.answer <= hi).toBe(true)
            }
            const tiles = task.tiles.slice()
            for (const piece of task.spacer ? card.answer.split(' ') : Array.from(card.answer)) {
              expect(tiles, title).toContain(piece)
              tiles.splice(tiles.indexOf(piece), 1)
            }
            expect(challenge(card, visit, 2, 1, 'recall').mode).toBe('plain')
          }
          expect(modes.size).toBe(5)
        }
      })
    }
  it('mantiene separadas lectura, unidades, cursos y materias y ajusta la próxima ayuda', () => {
    const d = (i: number) => new Date(2026, 1, i, 13)
    const flags: Record<string, boolean> = {
      [trace(4, 'science', d(1), -1, ['ok', 'deduce', 'proof'])]: true,
      [trace(4, 'science', d(1), 0, ['link', 'ok'])]: true,
    }
    const get = () => coaching(flags, 4, 'science', d(2))
    expect(get().latest(-1)).toBe('deduce')
    expect(get().latest(0)).toBe('link')
    expect(get().schedule.review).toBe(true)
    expect(get().counts.length).toBe(3)
    expect(coaching(flags, 3, 'science', d(2)).recent).toHaveLength(0)
    expect(coaching(flags, 4, 'history', d(2)).recent).toHaveLength(0)
    flags[trace(4, 'science', d(2), -1, ['ok', 'ok', 'ok'])] = true
    expect(get().latest(-1)).toBeUndefined()
    expect(get().schedule.positions[0].box).toBe(1)
  })
})
