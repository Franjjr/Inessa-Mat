import { describe, expect, it } from 'vitest'
import '@/content' // registers the real banks: the terms of a topic come from them
import { examMark, newMastery } from '@/engine'
import type { AttemptRecord, MasteryMap, ProgressState, SessionRecord } from '@/types'
import { scienceAdvice, scienceReport } from '../report'

const NOW = new Date('2026-12-05T10:00:00.000Z')
const PROGRESS = { flags: {} } as unknown as ProgressState

const attempt = (over: Partial<AttemptRecord> & Pick<AttemptRecord, 'id'>): AttemptRecord => ({
  childId: 'c1', sessionId: 's1', skill: 'cie:agua:condensacion', kind: 'sci-choice', correct: false, given: 'condensación', expected: 'evaporación',
  ms: 3000, inputMode: 'touch', hintsUsed: 0, errorType: 'sci-confusion', context: {}, createdAt: '2026-12-04T10:00:00.000Z', ...over,
} as AttemptRecord)

const session = (id: string, startedAt: string, correct: number, over: Partial<SessionRecord['summary'] & object> = {}, minutes = 6): SessionRecord => ({
  id, childId: 'c1', startedAt, endedAt: startedAt, minutes,
  summary: { attempts: 10, correct, starsEarned: 2, nodesCompleted: [], subject: 'science', exam: 'cie-agua', ...over },
})

const run = (over: Partial<Parameters<typeof scienceReport>[0]> = {}) =>
  scienceReport({ progress: PROGRESS, mastery: {}, attempts: [], sessions: [], now: NOW, ...over })
const water = (r: ReturnType<typeof scienceReport>) => r.topics.find((t) => t.topicId === 'cie-agua')!

describe('scienceReport', () => {
  it('lists the topics available, with no activity: no steps, no exams, nothing confused', () => {
    const r = run()
    expect(r.topics.map((t) => t.topicId)).toEqual(['cie-agua', 'cie-atm'])
    expect(water(r)).toMatchObject({ title: expect.any(String), exams: [], confusions: [] })
    expect(Object.values(water(r).steps)).toEqual([false, false, false, false])
    expect(r.minutes).toBe(0)
  })

  it('reads the steps from the short-topic flags', () => {
    const r = run({ progress: { flags: { 'cie:agua:cuento': true, 'cie:agua:juegos': true, 'cie:atm:examen': true } } as unknown as ProgressState })
    expect(water(r).steps).toEqual({ cuento: true, juegos: true, contado: false, examen: false })
    expect(r.topics[1].steps.examen).toBe(true)
  })

  it('counts two sci-confusion attempts with the same pair once, times 2, most frequent first', () => {
    const r = run({
      attempts: [
        attempt({ id: 'a1' }), attempt({ id: 'a2' }),
        attempt({ id: 'a3', given: 'recogida', expected: 'precipitación', skill: 'cie:agua:precipitacion' }),
        attempt({ id: 'a4', errorType: 'dont-know' }),
      ],
    })
    expect(water(r).confusions).toEqual([
      { given: 'condensación', expected: 'evaporación', times: 2 },
      { given: 'recogida', expected: 'precipitación', times: 1 },
    ])
  })

  it('keeps only pairs of terms of the topic: no true/false, no sentences, no pairs, no lists of names', () => {
    const r = run({
      attempts: [
        attempt({ id: 'tf', given: 'Falso', expected: 'Verdadero', kind: 'sci-choice' }),
        attempt({ id: 'sentence', given: 'porque pesan demasiado', expected: 'porque el sol las empuja' }),
        attempt({ id: 'match', kind: 'sci-match', given: 'Sol → condensación, nube → evaporación', expected: 'Sol → evaporación, nube → condensación' }),
        attempt({ id: 'list', kind: 'sci-label', given: 'condensación, evaporación, recogida', expected: 'evaporación, condensación, precipitación' }),
        attempt({ id: 'ok' }),
      ],
    })
    expect(water(r).confusions).toEqual([{ given: 'condensación', expected: 'evaporación', times: 1 }])
  })

  it('ignores confusions older than 30 days, retry rows and other topics', () => {
    const r = run({
      attempts: [
        attempt({ id: 'old', createdAt: '2026-10-01T10:00:00.000Z' }),
        attempt({ id: 'retry', graded: false }),
        attempt({ id: 'atm', skill: 'cie:atm:troposfera', given: 'mesosfera', expected: 'troposfera' }),
      ],
    })
    expect(water(r).confusions).toEqual([])
    expect(r.topics[1].confusions).toEqual([{ given: 'mesosfera', expected: 'troposfera', times: 1 }])
  })

  it('orders the exams of a topic newest first, with the mark out of 10', () => {
    const r = run({ sessions: [session('e1', '2026-12-01T10:00:00.000Z', 7), session('e2', '2026-12-04T10:00:00.000Z', 9)] })
    expect(water(r).exams).toEqual([{ at: '2026-12-04T10:00:00.000Z', mark: 9 }, { at: '2026-12-01T10:00:00.000Z', mark: 7 }])
  })

  it('ignores an exam of another subject and a session with no exam (an exam left half way has none)', () => {
    const r = run({
      sessions: [
        session('m', '2026-12-04T10:00:00.000Z', 9, { subject: undefined }),
        session('half', '2026-12-04T11:00:00.000Z', 3, { attempts: 4, exam: undefined }),
        session('play', '2026-12-04T12:00:00.000Z', 8, { exam: undefined }),
      ],
    })
    expect(water(r).exams).toEqual([])
  })

  it('counts every session that carries the exam: it is only written when the exam is finished', () => {
    const r = run({ sessions: [session('short', '2026-12-04T10:00:00.000Z', 6, { attempts: 8 })] })
    expect(water(r).exams).toEqual([{ at: '2026-12-04T10:00:00.000Z', mark: 7.5 }])
  })

  it('gives each idea of the topic its level, learning ones first', () => {
    const mastery: MasteryMap = { 'cie:agua:orden': { ...newMastery('cie:agua:orden'), box: 3 }, 'cie:agua:recogida': { ...newMastery('cie:agua:recogida'), box: 1 } }
    const ideas = water(run({ mastery })).ideas
    expect(ideas).toHaveLength(6)
    expect(ideas[0]).toMatchObject({ skill: 'cie:agua:recogida', level: 'learning' })
    expect(ideas[0].text).toMatch(/^Recogida/)
    expect(ideas.find((i) => i.skill === 'cie:agua:orden')?.level).toBe('known')
    expect(ideas.find((i) => i.skill === 'cie:agua:ideas')?.level).toBe('unseen')
  })

  it('puts first the ideas that fail most in the last 30 days, then by level', () => {
    const mastery: MasteryMap = { 'cie:agua:orden': { ...newMastery('cie:agua:orden'), box: 1 } }
    const ideas = water(run({
      mastery,
      attempts: [
        attempt({ id: 'm1', skill: 'cie:agua:recogida', errorType: 'other' }), attempt({ id: 'm2', skill: 'cie:agua:recogida', errorType: 'other' }),
        attempt({ id: 'm3', skill: 'cie:agua:ideas', errorType: 'other' }),
      ],
    })).ideas
    expect(ideas.map((i) => i.skill).slice(0, 3)).toEqual(['cie:agua:recogida', 'cie:agua:ideas', 'cie:agua:orden'])
    expect(ideas[0].misses).toBe(2)
  })

  it('the mark is examMark of the exam: 10 answers with a «No lo sé» among the failures', () => {
    const results = [...Array(8).fill(true), false, false].map((correct) => ({ correct }))
    const r = run({ sessions: [session('e', '2026-12-04T10:00:00.000Z', 8)] })
    expect(water(r).exams[0].mark).toBe(examMark(results))
    expect(water(r).exams[0].mark).toBe(8)
  })

  it('adds the minutes of science of the last 7 days only', () => {
    const r = run({ sessions: [session('a', '2026-12-04T10:00:00.000Z', 5, {}, 8), session('b', '2026-11-01T10:00:00.000Z', 5, {}, 20)] })
    expect(r.minutes).toBe(8)
  })
})

describe('scienceAdvice', () => {
  const base = run()
  it('sends a child with nothing done to the story', () => {
    expect(scienceAdvice(water(base))).toMatch(/cuento/i)
  })
  it('talks about the confusion when there is one', () => {
    const r = run({ attempts: [attempt({ id: 'a1' })] })
    expect(scienceAdvice(water(r))).toMatch(/condensación/)
    expect(scienceAdvice(water(r))).toMatch(/evaporación/)
  })
  const done = { ...PROGRESS, flags: { 'cie:agua:cuento': true, 'cie:agua:juegos': true, 'cie:agua:contado': true, 'cie:agua:examen': true } }
  it('with every step done but the topic not mastered, asks for more exams until two of 9 or more', () => {
    const t = water(run({ progress: done }))
    expect(t).toMatchObject({ excellent: 0, mastered: false })
    expect(scienceAdvice(t)).toMatch(/9 o más/)
  })
  it('a mastered topic says so', () => {
    const t = water(run({ progress: { ...done, flags: { ...done.flags, 'cie:agua:sobresaliente': true, 'cie:agua:dominado': true } } }))
    expect(t).toMatchObject({ excellent: 2, mastered: true })
    expect(scienceAdvice(t)).toMatch(/^Domina el tema/)
  })
})
