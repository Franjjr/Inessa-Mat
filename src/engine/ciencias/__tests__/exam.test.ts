import { describe, expect, it } from 'vitest'
import '@/content' // registers the real banks of the water cycle and the atmosphere
import { createRng } from '@/engine'
import { SCIENCE_SKILLS } from '@/engine/skills'
import { buildScienceExam, examMark, examMasteryFlags, examToReview } from '../exam'

const WATER = SCIENCE_SKILLS.filter((s) => s.startsWith('cie:agua:'))
const qidOf = (id: string) => id.split('#')[1]

describe('buildScienceExam', () => {
  for (const seed of [1, 2, 3, 42, 99]) {
    it(`seed ${seed}: 10 questions, all 6 skills, a written label, an order, rung 2-3, varied kinds, no repeated qid`, () => {
      const exs = buildScienceExam('cie-agua', createRng(seed))
      expect(exs).toHaveLength(10)
      expect(new Set(exs.map((e) => e.skill))).toEqual(new Set(WATER))
      expect(exs.some((e) => e.kind === 'sci-label' && e.bank === null)).toBe(true)
      expect(exs.some((e) => e.kind === 'sci-order')).toBe(true)
      for (const e of exs) expect(e.difficulty).toBeGreaterThanOrEqual(2)
      expect(new Set(exs.map((e) => e.kind)).size).toBeGreaterThanOrEqual(3)
      const ids = exs.map((e) => e.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(new Set(exs.map((e) => `${e.skill}#${qidOf(e.id)}`)).size).toBe(10)
    })
  }

  it('the same seed gives the same exam', () => {
    const a = buildScienceExam('cie-agua', createRng(7)).map((e) => e.id)
    const b = buildScienceExam('cie-agua', createRng(7)).map((e) => e.id)
    expect(a).toEqual(b)
  })

  it('an unknown topic gives no exam', () => {
    expect(buildScienceExam('cie-nada', createRng(1))).toEqual([])
  })

  for (const seed of [1, 2, 3, 42, 99]) {
    it(`the atmosphere, seed ${seed}: 10 questions of its 7 skills, a written label and an order`, () => {
      const exs = buildScienceExam('cie-atm', createRng(seed))
      expect(exs).toHaveLength(10)
      expect(new Set(exs.map((e) => e.skill))).toEqual(new Set(SCIENCE_SKILLS.filter((s) => s.startsWith('cie:atm:'))))
      expect(exs.some((e) => e.kind === 'sci-label' && e.bank === null)).toBe(true)
      expect(exs.some((e) => e.kind === 'sci-order')).toBe(true)
      for (const e of exs) expect(e.difficulty).toBeGreaterThanOrEqual(2)
      expect(new Set(exs.map((e) => e.kind)).size).toBeGreaterThanOrEqual(3)
      expect(new Set(exs.map((e) => e.id)).size).toBe(10)
    })
  }
})

describe('«Otro examen»: preguntas nuevas', () => {
  for (const topic of ['cie-agua', 'cie-atm']) {
    for (const seed of [1, 5, 42]) {
      it(`${topic}, seed ${seed}: the next exam repeats none of the last one and still has a written label and an order`, () => {
        const first = buildScienceExam(topic, createRng(seed))
        const second = buildScienceExam(topic, createRng(seed + 1000), new Set(first.map((e) => e.id)))
        expect(second).toHaveLength(10)
        expect(second.filter((e) => first.some((f) => f.id === e.id))).toEqual([])
        expect(second.some((e) => e.kind === 'sci-label' && e.bank === null)).toBe(true)
        expect(second.some((e) => e.kind === 'sci-order')).toBe(true)
      })
    }
  }
  it('with every question avoided it still gives a full exam (the bank repeats rather than fall short)', () => {
    const all = new Set<string>()
    for (let seed = 0; seed < 200; seed++) for (const e of buildScienceExam('cie-agua', createRng(seed))) all.add(e.id)
    expect(buildScienceExam('cie-agua', createRng(3), all)).toHaveLength(10)
  })
})

describe('examMasteryFlags', () => {
  it('a 9 or more is a «sobresaliente»; the second one masters the topic; below 9 adds nothing', () => {
    expect(examMasteryFlags({}, 'agua', 8.9)).toEqual({})
    expect(examMasteryFlags({}, 'agua', 9)).toEqual({ 'cie:agua:sobresaliente': true })
    expect(examMasteryFlags({ 'cie:agua:sobresaliente': true }, 'agua', 10)).toEqual({ 'cie:agua:dominado': true })
    expect(examMasteryFlags({ 'cie:atm:sobresaliente': true }, 'agua', 9.5)).toEqual({ 'cie:agua:sobresaliente': true })
  })
})

describe('examMark', () => {
  const marks = (right: number, total: number) => examMark(Array.from({ length: total }, (_, i) => ({ correct: i < right })))
  it('is out of 10 with one decimal', () => {
    expect(marks(7, 10)).toBe(7)
    expect(marks(3, 4)).toBe(7.5)
    expect(marks(10, 10)).toBe(10)
    expect(marks(0, 10)).toBe(0)
    expect(marks(2, 3)).toBe(6.7)
  })
  it('an empty exam is 0', () => expect(examMark([])).toBe(0))
})

describe('examToReview', () => {
  it('lists the failed skills once each, in skill order', () => {
    const exs = buildScienceExam('cie-agua', createRng(5))
    const results = exs.map((e) => ({ correct: !['cie:agua:ideas', 'cie:agua:orden'].includes(e.skill) }))
    expect(examToReview(exs, results)).toEqual(['cie:agua:orden', 'cie:agua:ideas'])
    expect(examToReview(exs, exs.map(() => ({ correct: true })))).toEqual([])
  })
})
