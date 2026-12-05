import { describe, expect, it } from 'vitest'
import type { MasteryMap, SkillMastery } from '@/types'
import { newMastery } from '@/engine'
import { activitySubjectOfSession, activitySubjectOfSkill } from '@/data/summary'
import { masteryOf, minutesOfSubject, placementFlags, subjectOfSession, subjectOfSkill, subjectOffered } from '../subjects'

const now = new Date('2026-12-05T10:00:00.000Z')
const m = (skill: string): SkillMastery => ({ ...newMastery(skill, now), box: 2, attempts: 3, correct: 2 })
const summary = (subject?: 'science' | 'english') => ({ attempts: 1, correct: 1, starsEarned: 0, nodesCompleted: [], ...(subject ? { subject } : {}) })

describe('Ciencias como asignatura', () => {
  it('reconoce las destrezas cie:', () => {
    expect(subjectOfSkill('cie:agua:orden')).toBe('science')
    expect(subjectOfSkill('mul:6x7')).toBe('math')
  })

  it('masteryOf science solo contiene las cie:', () => {
    const map: MasteryMap = { 'cie:agua:orden': m('cie:agua:orden'), 'eng:voc:saludos': m('eng:voc:saludos'), 'mul:6x7': m('mul:6x7') }
    expect(Object.keys(masteryOf(map, 'science'))).toEqual(['cie:agua:orden'])
    expect(Object.keys(masteryOf(map, 'english'))).toEqual(['eng:voc:saludos'])
  })

  it('la sesión marcada science es de ciencias', () => {
    expect(subjectOfSession({ summary: summary('science') })).toBe('science')
  })

  it('se ofrece a 2.º y a 6.º', () => {
    expect(subjectOffered('science', 2)).toBe(true)
    expect(subjectOffered('science', 6)).toBe(true)
  })

  it('minutesOfSubject cuenta una sesión science', () => {
    const sessions = [{ summary: summary('science'), minutes: 8 }, { summary: summary(), minutes: 5 }]
    expect(minutesOfSubject(sessions, 'science')).toBe(8)
    expect(minutesOfSubject(sessions, 'math')).toBe(5)
  })

  it('el resumen clasifica destreza cie: y sesión science como science', () => {
    expect(activitySubjectOfSkill('cie:atm:capas')).toBe('science')
    expect(activitySubjectOfSession({ summary: summary('science') })).toBe('science')
  })

  it('placementFlags(science) solo completa el Record', () => {
    expect(placementFlags('science')).toEqual({ done: 'placementCiencias', requested: 'placementCienciasRequested' })
  })
})
