import { describe, it, expect } from 'vitest'
import { DEFAULT_CHILD_SETTINGS, SUBJECTS } from '@/types'
import { makeChild } from '../rewards/testing'
import { setting } from '../mail/logic'
import { catalog } from '@/content/course'
import { entry } from '../course/progress'
import {
  garden,
  subjectsFor,
  itinerary,
  startKey,
  stepKey,
  bloom,
  blank,
  contributed,
  teamStory,
  nextExam,
  decoration,
  chapters,
  stats,
  week,
  workbook,
  suggestions,
} from './logic'
import { workshop, orchard, experiments, controls } from './workshops'
const date = new Date(2026, 11, 21, 11)
const ids = SUBJECTS.map((s) => s.id)
describe('El jardín de Lumi', () => {
  for (let grade = 1; grade <= 6; grade++) {
    const child = makeChild({ grade, settings: { ...DEFAULT_CHILD_SETTINGS, subjects: ids } })
    const flags = Object.fromEntries(ids.map((id) => [setting(grade, id, true, 1234567890123), true]))
    it('admite las cinco materias y los cuatro tiempos de ' + grade + 'º', () => {
      expect(subjectsFor(child, flags)).toEqual(ids)
      for (const id of ids) {
        for (let length = 1; length <= 4; length++) {
          const stops = itinerary(child, flags, date, length, id)
          expect(stops).toHaveLength(length)
          expect(new Set(stops.map((p) => p.index)).size).toBe(length)
          for (const stop of stops) {
            expect(stop.id).toBe(id)
            expect(catalog(id, grade)[stop.index]).toBeTruthy()
          }
          const key = startKey(grade, +date, stops, 1)
          const f = { ...flags, [key]: true, [stepKey(grade, +date, 0) + 'ok']: true }
          expect(garden(f, grade, ids).results).toEqual(['ok'])
          expect(
            garden(
              f,
              grade,
              ids.filter((x) => x !== id),
            ).active,
          ).toBe(false)
          expect(garden(f, grade + 1, ids).active).toBe(false)
          expect(garden({ ...f, [bloom(grade, +date) + '2026-12-21:1']: true }, grade, ids).active).toBe(false)
        }
        for (const [index, title] of catalog(id, grade).entries())
          for (const visits of [0, 1, 2, 3]) {
            const w = workshop(grade, { id, index, level: visits, visits }, 42 + visits)
            expect(w.title).toBe(title)
            if (w.kind === 'order') expect([...w.tiles].sort()).toEqual([...w.pieces].sort())
            if (w.kind === 'pairs') {
              expect(new Set(w.choices).size).toBe(w.rows.length)
              expect(w.rows.every((row) => w.choices.includes(row[1]))).toBe(true)
            }
            if (w.kind === 'plot') expect(w.field.start + w.field.target).toBeLessThanOrEqual(w.field.count)
            if (w.kind === 'lab') expect(controls[w.lab - 1].length).toBeGreaterThan(0)
          }
      }
      for (let seed = 0; seed < 100; seed++) {
        const field = orchard(grade, seed)
        expect(field.target > 0 && field.target <= field.count).toBe(true)
      }
      expect(experiments[grade - 1][4]).not.toBe(experiments[grade - 1][5])
      expect(controls[grade - 1].length).toBeGreaterThan(0)
    })
  }
  it('prioriza exámenes próximos y rota los contenidos del libro', () => {
    const child = makeChild({
      grade: 4,
      settings: {
        ...DEFAULT_CHILD_SETTINGS,
        garden: { 4: { science: { ...blank(), topics: [6, 8], exam: '2026-12-28' } } },
      },
    })
    expect(itinerary(child, {}, date, 2)[0]).toMatchObject({ id: 'science', index: 6 })
    expect(itinerary(child, { [entry(4, 'science', date, 6, true)]: true }, date, 1)[0].index).toBe(8)
    expect(itinerary(child, {}, new Date(2026, 11, 29), 1)[0].id).toBe('math')
  })
  it('las semanas empiezan el lunes y distinguen días de intentos', () => {
    const f = {
      [entry(3, 'math', date, 0, true)]: true,
      [entry(3, 'math', date, 2, false)]: true,
      [entry(3, 'math', new Date(2026, 11, 20), 1, false)]: true,
    }
    expect(week(date)).toBe('2026-12-21')
    expect(stats(f, 3, 'math', date).weekly).toBe(1)
    expect(stats(f, 3, 'math', date).current).toEqual({ clean: 1, total: 3 })
    expect(contributed({ 'flor:2:123:2026-12-20:0': true }, date)).toBe(false)
    expect(contributed({ 'flor:2:123:2026-12-21:1': true }, date)).toBe(true)
  })
  it('sugiere temas sin exigir que el índice tenga tildes', () => {
    expect(suggestions('Los angulos', ['Tienda', 'Ángulos'])).toEqual([1])
    expect(workbook(6)).toEqual([])
    expect(workbook(46)).toContain(9)
  })
})

it('al pedir ayuda a diario hay variedad, repaso y un tema nuevo en cada curso', () => {
  for (let grade = 1; grade <= 6; grade++) {
    const child = makeChild({ grade, settings: { ...DEFAULT_CHILD_SETTINGS, subjects: ids } })
    const flags = Object.fromEntries(ids.map((id) => [setting(grade, id, true, 1234567890123), true]))
    const seen = new Map(ids.map((id) => [id, [] as number[]]))
    for (let i = 0; i < 15; i++) {
      const today = new Date(2026, 11, 21 + i, 11)
      const [stop] = itinerary(child, flags, today, 1)
      seen.get(stop.id)!.push(stop.index)
      flags[entry(grade, stop.id, today, stop.index, false)] = true
    }
    for (const list of seen.values()) {
      expect(list.length).toBeGreaterThanOrEqual(3)
      expect(list[0]).toBe(list[1])
      expect(list[2]).not.toBe(list[1])
    }
  }
})
it('exige tres fechas para sugerir más dificultad', () => {
  const flags = Object.fromEntries(
    [0, 1, 2].map((n) => [entry(4, 'science', new Date(2026, 11, n === 0 ? 20 : 21, 8 + n), n, true), true]),
  )
  expect(stats(flags, 4, 'science', date).easy).toBe(false)
})
it('conserva los adornos por curso y combina las dos elecciones de la semana', () => {
  const sol = { 'flor:3:1630000000000:2026-12-21:0': true }
  const luna = { 'flor:4:1630000000001:2026-12-21:1': true }
  expect(teamStory(sol, luna, date)).toContain('sol y la luna')
  expect(teamStory(luna, sol, date)).toBe(teamStory(sol, luna, date))
  expect(teamStory(sol, {}, date)).toBe('')
  expect(teamStory(sol, luna, new Date(2026, 11, 28))).toBe('')
  expect(decoration({ 'adorno:3:1630000000000:1': true, 'adorno:4:1630000000001:2': true }, 3)).toBe(1)
  expect(new Set(chapters.map((c) => c[0])).size).toBe(18)
})
it('prioriza el examen del cole sin duplicar la fecha en el plan', () => {
  const child = makeChild({
    grade: 3,
    settings: {
      ...DEFAULT_CHILD_SETTINGS,
      subjects: ids,
      exams: [{ id: 'uno', subject: 'language', date: '2026-12-22', topicIds: [] }],
    },
  })
  expect(nextExam(child, 'language', date)).toBe('2026-12-22')
  expect(itinerary(child, {}, date, 1)[0].id).toBe('language')
  expect(nextExam(child, 'language', new Date(2026, 11, 23))).toBe('')
})
