import { describe, expect, it } from 'vitest'
import '@/content'
import { createRng } from '@/engine'
import { scienceBank } from '../bank'
import { buildScienceExam } from '../exam'
import { buildScience, hintsScience } from '../exercises'
import { normalizeScienceText } from '../text'

describe('arreglos de la revisión de Ciencias', () => {
  it('un artículo delante no hace fallar la respuesta («las auroras», «un ciclo»)', () => {
    for (const [given, want] of [['las auroras', 'auroras'], ['Un ciclo', 'ciclo'], ['los vapores', 'vapores'], ['una nube', 'nube']]) {
      expect(normalizeScienceText(given)).toBe(want)
    }
  })

  it('ninguna pista de nivel 2 dice la respuesta, en ninguna pregunta del banco', () => {
    for (const [skill, qs] of Object.entries(scienceBank())) {
      for (const q of qs) {
        const avoid = qs.filter((r) => r.qid !== q.qid).map((r) => r.qid)
        const ex = buildScience(q.kind, skill, createRng(1), { rung: q.rung, avoid })
        if (ex.kind !== 'sci-complete') continue
        const h2 = hintsScience(ex).find((h) => h.level === 2)!
        const said = normalizeScienceText(h2.text)
        for (const t of [ex.answer, ...ex.alts]) expect(said, `${skill}#${q.qid}`).not.toMatch(new RegExp(`\\b${normalizeScienceText(t)}\\b`))
        expect(ex.focus, `${skill}#${q.qid}`).not.toBe('sol')
      }
    }
  })

  it('un examen no trae dos frases de la misma idea con la misma palabra que rellenar', () => {
    for (const topic of ['cie-agua', 'cie-atm']) {
      for (let seed = 0; seed < 300; seed++) {
        const completes = buildScienceExam(topic, createRng(seed)).flatMap((e) => (e.kind === 'sci-complete' ? [`${e.skill}|${e.answer}`] : []))
        expect(new Set(completes).size, `${topic} ${seed}`).toBe(completes.length)
      }
    }
  })
})
