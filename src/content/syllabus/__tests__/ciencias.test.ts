/* El temario de Ciencias: un bloque, dos temas, los dos disponibles (el ciclo del agua y las capas de la atmósfera). */
import { describe, expect, it } from 'vitest'
import { parseSkill, SCIENCE_SKILLS, subjectOfSkill } from '@/engine'
import { allTopics, availableTopics, CIENCIAS_SYLLABUS, subjectOfTopic, syllabusFor, teachingOrder } from '@/content/syllabus'

describe('temario de Ciencias', () => {
  it('is the same temario for every course', () => {
    for (const g of [undefined, 1, 2, 3, 4, 5, 6]) expect(syllabusFor('science', g).id, String(g)).toBe('ciencias-4')
    expect(CIENCIAS_SYLLABUS.course).toBe(4)
  })

  it('has one block with the two topics, their ids belong to science', () => {
    expect(CIENCIAS_SYLLABUS.blocks.map((b) => b.id)).toEqual(['cie-tierra'])
    expect(CIENCIAS_SYLLABUS.blocks[0].name).toBe('La Tierra')
    expect(allTopics(CIENCIAS_SYLLABUS).map((t) => t.id)).toEqual(['cie-agua', 'cie-atm'])
    expect(subjectOfTopic('cie-agua')).toBe('science')
    expect(subjectOfTopic('cie-atm')).toBe('science')
  })

  it('teaches water first, one stage per topic, in term 1', () => {
    expect(teachingOrder(CIENCIAS_SYLLABUS).map((t) => t.id)).toEqual(['cie-agua', 'cie-atm'])
    expect(CIENCIAS_SYLLABUS.stages?.map((s) => [s.term, s.topics])).toEqual([[1, ['cie-agua']], [1, ['cie-atm']]])
  })

  it('topics are not ordered, and both are available', () => {
    const [agua, atm] = allTopics(CIENCIAS_SYLLABUS)
    expect(agua.name).toBe('El ciclo del agua')
    expect(atm.name).toBe('Las capas de la atmósfera')
    expect(agua.ordered).toBeUndefined()
    expect(atm.ordered).toBeUndefined()
    expect(agua.status).toBe('disponible')
    expect(atm.status).toBe('disponible')
    expect(atm.pendingNote).toBeUndefined()
    expect(availableTopics(CIENCIAS_SYLLABUS).map((t) => t.id)).toEqual(['cie-agua', 'cie-atm'])
  })

  it('its skills are the 13 science skills, valid and of the science subject', () => {
    const skills = allTopics(CIENCIAS_SYLLABUS).flatMap((t) => t.skills)
    expect(skills).toEqual(SCIENCE_SKILLS)
    for (const s of skills) {
      expect(parseSkill(s)?.type).toBe('ciencias')
      expect(subjectOfSkill(s)).toBe('science')
    }
  })
})
