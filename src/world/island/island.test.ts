import { describe, it, expect } from 'vitest'
import { SUBJECTS } from '@/types'
import { lesson, catalog } from '@/content/course'
import { makeChild } from '../rewards/testing'
import { diagnose } from '../course/tutor'
import { puzzle } from './content'
import { depart, prefix, progress, voyage, records, journal, report } from './progress'
import { designText } from './design'
describe('Expediciones', () => {
  for (let g = 1; g <= 6; g++) {
    it('ofrece retos resolubles y separa los recuerdos de ' + g + 'º', () => {
      const date = new Date(2026, 8, 7, 10)
      const trip = { stamp: date.getTime(), story: g % 3, path: g % 2 }
      const flags: Record<string, boolean> = { [depart(g, trip)]: true }
      expect(voyage(flags, g)).toEqual(trip)
      expect(voyage(flags, g + 1)).toBeUndefined()
      for (const { id } of SUBJECTS) {
        for (let t = 0; t < 3; t++)
          for (let seed = 1; seed <= 24; seed++) {
            const q = puzzle(id, g, t, seed, seed % 3 === 0, seed % 2)
            if (
              q.lines.filter((x) => x === q.evidence).length !== 1 ||
              q.right === q.other ||
              q.why === q.mistake ||
              new Set(q.pieces).size !== q.pieces.length
            )
              throw Error(q.title)
            if (q.mode === 'count') {
              const n = Number(q.solution[0]) / q.units!
              if (!Number.isInteger(n) || n < 1 || n > q.groups! * 5) throw Error(q.reason)
            } else if (!q.solution.every((x) => q.pieces.includes(x))) throw Error(q.reason)
            expect(designText(id, seed)).not.toMatch(/NaN|undefined/)
          }
        const base = prefix(g, trip.stamp, id)
        flags[base + '0:detail'] = true
        flags[base + '2:ok'] = true
        expect(progress(flags, g, trip.stamp, id)).toEqual(['detail'])
        flags[base + '1:ok'] = true
        flags[base + '3:ok'] = true
        flags[journal(g, id, trip, date, progress(flags, g, trip.stamp, id), 2, 7)] = true
        expect(records(flags, g, id)).toMatchObject([{ design: 7, token: 2, signals: ['detail', 'ok', 'ok', 'ok'] }])
        const summary = report(makeChild({ grade: g }), id, flags, date)
        expect(summary.problem).toBe('Localizar la evidencia')
        expect(summary.map.length).toBe(catalog(id, g).length)
        expect(summary.independent).toBe(0)
        expect(report(makeChild({ grade: g }), id, flags, new Date(2026, 8, 14)).week).toHaveLength(0)
      }
      expect(records(flags, g + 1)).toEqual([])
    })
  }
  it('distingue la elección de operación de un desliz al calcular', () => {
    const q = { ...lesson('math', 4, 0, 1, 0)[0], why: '34 − 12', answer: '22' }
    expect(diagnose(q, '46', false).signal).toBe('strategy')
    expect(diagnose(q, '21', false).signal).toBe('calculate')
  })
})
