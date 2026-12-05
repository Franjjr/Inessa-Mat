import { describe, expect, it } from 'vitest'
import { newMastery } from '@/engine'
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

  it('ignores an exam of another subject, an exam left half way and a session with no exam', () => {
    const r = run({
      sessions: [
        session('m', '2026-12-04T10:00:00.000Z', 9, { subject: undefined }),
        session('half', '2026-12-04T11:00:00.000Z', 3, { attempts: 4 }),
        session('play', '2026-12-04T12:00:00.000Z', 8, { exam: undefined }),
      ],
    })
    expect(water(r).exams).toEqual([])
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
})
