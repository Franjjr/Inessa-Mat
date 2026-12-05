/* Destrezas de Ciencias (`cie:<tema>:<idea>`): su clave, su lectura y sus textos para los adultos. */
import { describe, expect, it } from 'vitest'
import { describeSkill, describeSkillShort, parseSkill, scienceSkill, SCIENCE_SKILLS } from '@/engine'
import { SCIENCE_SKILL_TEXT, scienceTopicOf } from '@/engine/ciencias/skills'

describe('destrezas de Ciencias', () => {
  it('scienceSkill builds cie:<tema>:<idea> and parseSkill reads it back', () => {
    expect(scienceSkill('agua', 'evaporacion')).toBe('cie:agua:evaporacion')
    expect(parseSkill('cie:agua:evaporacion')).toEqual({ type: 'ciencias', topic: 'agua', idea: 'evaporacion' })
    expect(parseSkill('cie:atm:mesosfera')).toEqual({ type: 'ciencias', topic: 'atm', idea: 'mesosfera' })
  })

  it('rejects an unknown topic or a malformed key', () => {
    expect(parseSkill('cie:sol:x')).toBeNull()
    expect(parseSkill('cie:agua')).toBeNull()
    expect(parseSkill('cie:agua:')).toBeNull()
  })

  it('SCIENCE_SKILLS are the 13 of the spec, in order, and all parse', () => {
    expect(SCIENCE_SKILLS).toEqual([
      'cie:agua:orden', 'cie:agua:evaporacion', 'cie:agua:condensacion', 'cie:agua:precipitacion', 'cie:agua:recogida', 'cie:agua:ideas',
      'cie:atm:orden', 'cie:atm:troposfera', 'cie:atm:estratosfera', 'cie:atm:mesosfera', 'cie:atm:termosfera', 'cie:atm:exosfera', 'cie:atm:ideas',
    ])
    expect(SCIENCE_SKILLS).toHaveLength(13)
    for (const s of SCIENCE_SKILLS) expect(parseSkill(s)?.type, s).toBe('ciencias')
  })

  it('every skill has a short and a long text', () => {
    expect(Object.keys(SCIENCE_SKILL_TEXT).sort()).toEqual([...SCIENCE_SKILLS].sort())
    for (const s of SCIENCE_SKILLS) {
      expect(SCIENCE_SKILL_TEXT[s].short.length, s).toBeGreaterThan(0)
      expect(SCIENCE_SKILL_TEXT[s].long.length, s).toBeGreaterThan(SCIENCE_SKILL_TEXT[s].short.length)
    }
  })

  it('describes the skills for adults', () => {
    expect(describeSkillShort('cie:atm:mesosfera')).toBe('Mesosfera')
    expect(describeSkill('cie:agua:orden')).toBe('El orden de los pasos del ciclo del agua')
    for (const s of SCIENCE_SKILLS) expect(describeSkill(s), s).not.toBe(s)
  })

  it('scienceTopicOf maps a topic id to its short topic', () => {
    expect(scienceTopicOf('cie-agua')).toBe('agua')
    expect(scienceTopicOf('cie-atm')).toBe('atm')
    expect(scienceTopicOf('eng-colores')).toBeNull()
    expect(scienceTopicOf('cie-sol')).toBeNull()
  })
})
