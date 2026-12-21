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
  stats,
  week,
  workbook,
  suggestions,
} from './logic'
import { activity, orchard, experiments, controls } from './workshops'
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
        for (let index = 0; index < 3; index++) expect(activity(grade, id, 42, index).pieces.length).toBeGreaterThan(1)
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
