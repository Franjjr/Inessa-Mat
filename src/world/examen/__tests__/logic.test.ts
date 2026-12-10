import { describe, expect, it } from 'vitest'
import '@/content'
import { allTopics, syllabusFor } from '@/content/syllabus'
import { createRng } from '@/engine'
import type { SchoolExam } from '@/types'
import {
  buildMixedExam, buildPractice, buildSchoolExam, buildTablesExam, countdownText, daysUntil, examNotice, examsOf, examTables,
  examTopics, excellentCount, mixedExamLength, PRACTICE_LENGTH, practiceExams, practisedWell, readinessFlags, readinessText, tableOf,
  MAX_EXAMS_CHARS, TABLES_EXAM_LENGTH, topicChoices, upcomingExams, withExam, withoutExam,
} from '../logic'

const NOW = new Date(2026, 11, 10, 18, 30) // jueves 10 de diciembre de 2026, por la tarde
const lengua: SchoolExam = { id: 'l1', subject: 'language', date: '2026-12-16', topicIds: ['lng-c-qu', 'lng-signos', 'lng-sustantivo', 'lng-adjetivo'] }
const tablas: SchoolExam = { id: 't1', subject: 'math', date: '2026-12-15', topicIds: ['tabla-6', 'tabla-7'] }
const topicOf = (subject: 'math' | 'language', id: string) => allTopics(syllabusFor(subject, 3)).find((t) => t.id === id)!

describe('fechas', () => {
  it('cuenta los días del calendario, no las horas', () => {
    expect(daysUntil('2026-12-10', NOW)).toBe(0)
    expect(daysUntil('2026-12-11', NOW)).toBe(1)
    expect(daysUntil('2026-12-16', NOW)).toBe(6)
    expect(daysUntil('2026-12-09', NOW)).toBe(-1)
  })

  it('el aviso dice el día de la semana y lo que queda', () => {
    expect(examNotice(lengua, NOW)).toBe('📝 Examen de Lengua el miércoles · quedan 6 días')
    expect(examNotice(tablas, new Date(2026, 11, 14, 9))).toBe('📝 Examen de Matemáticas el martes · es mañana')
    expect(examNotice(tablas, new Date(2026, 11, 15, 8))).toContain('hoy')
    expect(countdownText('2026-12-15', new Date(2026, 11, 15, 23, 59))).toBe('es hoy')
    // Más de una semana: con el número del día.
    expect(examNotice({ ...tablas, date: '2026-12-23' }, NOW)).toBe('📝 Examen de Matemáticas el miércoles 23 · quedan 13 días')
  })

  it('un examen pasado se oculta a partir del día siguiente; un perfil antiguo no tiene exámenes', () => {
    const settings = { exams: [lengua, tablas] }
    expect(upcomingExams(settings, NOW).map((e) => e.id)).toEqual(['t1', 'l1'])
    expect(upcomingExams(settings, new Date(2026, 11, 15, 22)).map((e) => e.id)).toEqual(['t1', 'l1'])
    expect(upcomingExams(settings, new Date(2026, 11, 16, 0, 5)).map((e) => e.id)).toEqual(['l1'])
    expect(upcomingExams(settings, new Date(2026, 11, 17)).map((e) => e.id)).toEqual([])
    expect(upcomingExams({}, NOW)).toEqual([])
    expect(examsOf(undefined)).toEqual([])
    expect(examsOf({ exams: [{ id: 'x', subject: 'math', date: 'mañana', topicIds: [] }] })).toEqual([])
  })

  it('añadir y borrar: los muy pasados se van al guardar otro', () => {
    const old: SchoolExam = { ...tablas, id: 'viejo', date: '2026-09-01' }
    const next = withExam({ exams: [old, lengua] }, tablas, NOW)!
    expect(next.map((e) => e.id)).toEqual(['t1', 'l1'])
    expect(withoutExam({ exams: next }, 't1').map((e) => e.id)).toEqual(['l1'])
  })

  it('la lista cabe en los ajustes (el servidor rechaza 4 KB o más): primero se van los pasados; si no cabe, null', () => {
    // Un examen con todos los temas de la asignatura cabe de sobra.
    for (const subject of ['math', 'language'] as const) {
      const all = topicChoices(subject, 3).flatMap((b) => b.topics.map((t) => t.id))
      const exam: SchoolExam = { id: crypto.randomUUID(), subject, date: '2026-12-16', topicIds: all }
      expect(JSON.stringify([exam]).length, subject).toBeLessThan(MAX_EXAMS_CHARS)
    }
    // Exámenes de unos 1000 caracteres (con todos los temas de Matemáticas, 1260): caben dos, no tres.
    const mathIds = topicChoices('math', 3).flatMap((b) => b.topics.map((t) => t.id))
    const big = (id: string, date: string): SchoolExam => ({ id: `${id}-0000-0000-0000-000000000000`, subject: 'math', date, topicIds: mathIds })
    expect(JSON.stringify([big('a', '2026-12-15')]).length).toBeGreaterThan(MAX_EXAMS_CHARS / 3)
    const past = big('pasado', '2026-12-01')
    const a = withExam({ exams: [past, big('a', '2026-12-15')] }, big('b', '2026-12-16'), NOW)!
    expect(a.map((e) => e.id.split('-')[0])).toEqual(['a', 'b'])
    expect(JSON.stringify(a).length).toBeLessThanOrEqual(MAX_EXAMS_CHARS)
    expect(withExam({ exams: a }, big('c', '2026-12-17'), NOW)).toBeNull()
  })
})

describe('temas', () => {
  it('se eligen del temario del curso, por bloques, sin temas pendientes', () => {
    const math = topicChoices('math', 3)
    expect(math.flatMap((b) => b.topics.map((t) => t.id))).toEqual(expect.arrayContaining(['tabla-6', 'tabla-7']))
    const lang = topicChoices('language', 3)
    const ids = lang.flatMap((b) => b.topics.map((t) => t.id))
    expect(ids).toEqual(expect.arrayContaining(['lng-c-qu', 'lng-signos', 'lng-sustantivo', 'lng-adjetivo']))
    expect(lang.every((b) => b.topics.every((t) => t.status === 'disponible'))).toBe(true)
  })

  it('los temas de un examen salen del temario; uno que ya no está se deja fuera', () => {
    expect(examTopics({ ...lengua, topicIds: ['lng-c-qu', 'lng-no-existe'] }, 3).map((t) => t.id)).toEqual(['lng-c-qu'])
  })

  it('reconoce las tablas por sus destrezas, sin lista fija', () => {
    expect(tableOf(topicOf('math', 'tabla-6'))).toBe(6)
    expect(tableOf(topicOf('math', 'tabla-7'))).toBe(7)
    expect(examTables(examTopics(tablas, 3))).toEqual([6, 7])
    expect(examTables(examTopics(lengua, 3))).toBeNull()
  })
})

describe('practicar', () => {
  it('una tanda de unos diez ejercicios solo de las destrezas del tema, distinta cada vez', () => {
    for (const [subject, id] of [['math', 'tabla-7'], ['language', 'lng-c-qu'], ['language', 'lng-signos'], ['language', 'lng-sustantivo'], ['language', 'lng-adjetivo']] as const) {
      const topic = topicOf(subject, id)
      const a = buildPractice(topic, createRng(1))
      const b = buildPractice(topic, createRng(2))
      expect(a.length, id).toBe(PRACTICE_LENGTH)
      expect(a.every((ex) => topic.skills.includes(ex.skill)), id).toBe(true)
      expect(a.map((e) => e.id).join(), id).not.toBe(b.map((e) => e.id).join())
    }
  })

  it('los temas nuevos de Lengua (prefijos y sufijos, z/c, clases de sustantivo, concordancia) se practican y entran en el examen', () => {
    const ids = ['lng-prefijos-sufijos', 'lng-clases-sustantivo', 'lng-concordancia', 'lng-z-c', 'lng-c-qu', 'lng-signos']
    const offered = topicChoices('language', 3).flatMap((b) => b.topics.map((t) => t.id))
    expect(offered).toEqual(expect.arrayContaining(ids))
    for (const id of ids.slice(0, 4)) {
      const topic = topicOf('language', id)
      const exs = buildPractice(topic, createRng(11))
      expect(exs.length, id).toBe(PRACTICE_LENGTH)
      expect(exs.every((ex) => topic.skills.includes(ex.skill)), id).toBe(true)
      // Las dos destrezas de los temas que tienen dos salen en la tanda.
      expect(new Set(exs.map((ex) => ex.skill)).size, id).toBe(topic.skills.length)
    }
    const topics = examTopics({ id: 'x', subject: 'language', date: '2026-12-16', topicIds: ids }, 3)
    expect(topics.map((t) => t.id)).toEqual(ids)
    const exam = buildSchoolExam(topics, createRng(12))
    expect(exam.length).toBe(12)
    for (const t of topics) expect(exam.filter((ex) => t.skills.includes(ex.skill)).length, t.id).toBe(2)
    expect(exam.every((ex) => topics.some((t) => t.skills.includes(ex.skill)))).toBe(true)
  })

  it('practicado bien: 8 aciertos a la primera', () => {
    expect(practisedWell([...Array(8).fill(true), false, false])).toBe(true)
    expect(practisedWell([...Array(7).fill(true), false, false, false])).toBe(false)
    expect(practisedWell([])).toBe(false)
  })
})

describe('examen de prueba', () => {
  it('de tablas: 20 multiplicaciones escritas de esas tablas, mezcladas y distintas de un examen a otro', () => {
    const first = buildTablesExam([6, 7], createRng(3))
    expect(first).toHaveLength(TABLES_EXAM_LENGTH)
    expect(first.every((ex) => ex.kind === 'fact-mul')).toBe(true)
    for (const ex of first) {
      if (ex.kind !== 'fact-mul') continue
      expect([ex.a, ex.b].some((n) => n === 6 || n === 7)).toBe(true)
    }
    // Las 19 multiplicaciones distintas de la tabla del 6 y del 7 (6 × 7 está en las dos) salen todas.
    const facts = new Set(first.map((ex) => (ex.kind === 'fact-mul' ? `${Math.min(ex.a, ex.b)}x${Math.max(ex.a, ex.b)}` : '')))
    expect(facts.size).toBe(19)
    const second = buildTablesExam([6, 7], createRng(4), new Set(first.map((e) => e.id)))
    expect(second.map((e) => e.id).join()).not.toBe(first.map((e) => e.id).join())
    // Con el examen anterior delante, casi todas salen en el otro orden (6 × 6 y 7 × 7 solo tienen uno, y la que se repite
    // ya salió en los dos).
    expect(second.filter((e) => first.some((f) => f.id === e.id)).length).toBeLessThanOrEqual(4)
    expect(buildSchoolExam(examTopics(tablas, 3), createRng(5)).every((e) => e.kind === 'fact-mul')).toBe(true)
  })

  it('con más tablas, primero las que no son × 1 ni × 10', () => {
    const exs = buildTablesExam([6, 7, 8], createRng(9))
    expect(exs).toHaveLength(20)
    expect(exs.some((ex) => ex.kind === 'fact-mul' && (ex.a === 1 || ex.b === 1 || ex.a === 10 || ex.b === 10))).toBe(false)
  })

  it('de Lengua: 10-12 preguntas repartidas entre las destrezas de todos los temas', () => {
    const topics = examTopics(lengua, 3)
    const exs = buildMixedExam(topics, createRng(7))
    expect(exs.length).toBe(mixedExamLength(topics.length))
    expect(exs.length).toBeGreaterThanOrEqual(10)
    expect(exs.length).toBeLessThanOrEqual(12)
    for (const topic of topics) expect(exs.some((ex) => topic.skills.includes(ex.skill)), topic.id).toBe(true)
    expect(exs.some((ex) => ex.kind === 'lng-dictation' || ex.kind === 'lng-guided')).toBe(false)
    expect(new Set(exs.map((e) => e.id)).size).toBe(exs.length)
    const again = buildMixedExam(topics, createRng(8), new Set(exs.map((e) => e.id)))
    expect(again.filter((e) => exs.some((x) => x.id === e.id)).length).toBeLessThanOrEqual(3)
  })
})

describe('notas y banderas', () => {
  it('dos 9 o más: preparada; las banderas se suman', () => {
    const one = readinessFlags({}, 'e', 9.5)
    expect(excellentCount(one, 'e')).toBe(1)
    expect(readinessFlags(one, 'e', 8)).toEqual({})
    const two = { ...one, ...readinessFlags(one, 'e', 9) }
    expect(excellentCount(two, 'e')).toBe(2)
    expect(readinessText(9, 2)).toContain('¡{cg:Preparada|Preparado} para el examen!')
  })

  it('lee las notas de los exámenes de prueba de las sesiones', () => {
    const session = (id: string, at: string, attempts: number, correct: number, exam?: string) => ({
      id, childId: 'c', startedAt: at, endedAt: at, minutes: 5, summary: { attempts, correct, starsEarned: 0, nodesCompleted: [], ...(exam ? { exam } : {}) },
    })
    const list = [session('a', '2026-12-09T10:00:00Z', 20, 18, 'cole:t1'), session('b', '2026-12-10T10:00:00Z', 20, 20, 'cole:t1'), session('c', '2026-12-10T11:00:00Z', 10, 3, 'cie-agua'), session('d', '2026-12-10T12:00:00Z', 10, 3)]
    expect(practiceExams(list as never, 't1')).toEqual([{ at: '2026-12-10T10:00:00Z', mark: 10 }, { at: '2026-12-09T10:00:00Z', mark: 9 }])
  })
})
