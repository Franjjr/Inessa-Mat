import { describe, expect, it } from 'vitest'
import { initialProgress } from '@/content'
import type { MasteryMap, ProgressState, SkillMastery } from '@/types'
import { nextScienceStep, SCIENCE_STEPS, stepFlag, stepsState } from '../logic'

const NOW = new Date('2026-12-05T10:00:00.000Z')
const withFlags = (...flags: string[]): ProgressState => ({
  ...initialProgress('child-1', NOW),
  flags: Object.fromEntries(flags.map((f) => [f, true])),
})
const row = (skill: string, dueAt: string | null): SkillMastery => ({
  skill, box: 2, attempts: 3, correct: 2, streak: 1, avgMs: null, lastSeenAt: null, dueAt, updatedAt: NOW.toISOString(),
})

describe('stepFlag y los pasos', () => {
  it('las banderas llevan el tema corto', () => {
    expect(SCIENCE_STEPS).toEqual(['cuento', 'juegos', 'contado', 'examen'])
    expect(stepFlag('agua', 'cuento')).toBe('cie:agua:cuento')
    expect(stepFlag('agua', 'contado')).toBe('cie:agua:contado')
  })
})

describe('stepsState', () => {
  it('sin banderas solo el cuento está abierto', () => {
    expect(stepsState(withFlags(), 'agua')).toEqual({ cuento: 'abierto', juegos: 'cerrado', contado: 'cerrado', examen: 'cerrado' })
  })
  it('con el cuento se abren los juegos y el cuéntalo', () => {
    expect(stepsState(withFlags('cie:agua:cuento'), 'agua')).toEqual({ cuento: 'hecho', juegos: 'abierto', contado: 'abierto', examen: 'cerrado' })
  })
  it('con los juegos se abre el examen', () => {
    expect(stepsState(withFlags('cie:agua:cuento', 'cie:agua:juegos'), 'agua')).toEqual({ cuento: 'hecho', juegos: 'hecho', contado: 'abierto', examen: 'abierto' })
  })
  it('una bandera de otro tema no cuenta', () => {
    expect(stepsState(withFlags('cie:atm:cuento'), 'agua').cuento).toBe('abierto')
  })
})

describe('nextScienceStep', () => {
  const none: MasteryMap = {}
  it('con nada hecho lleva al cuento del agua', () => {
    expect(nextScienceStep(withFlags(), none, NOW)).toEqual({ to: '/play/ciencias/cie-agua/cuento', title: expect.stringContaining('El ciclo del agua') })
  })
  it('después del cuento, los juegos', () => {
    expect(nextScienceStep(withFlags('cie:agua:cuento'), none, NOW).to).toBe('/play/ciencias/cie-agua/juegos')
  })
  it('con cuento y juegos, lo que falta es el cuéntalo y luego el examen', () => {
    expect(nextScienceStep(withFlags('cie:agua:cuento', 'cie:agua:juegos'), none, NOW).to).toBe('/play/ciencias/cie-agua/cuentalo')
    expect(nextScienceStep(withFlags('cie:agua:cuento', 'cie:agua:juegos', 'cie:agua:contado'), none, NOW).to).toBe('/play/ciencias/cie-agua/examen')
  })
  const all = ['cie:agua:cuento', 'cie:agua:juegos', 'cie:agua:contado', 'cie:agua:examen']
  it('con el agua toda hecha, el cuento de la atmósfera', () => {
    expect(nextScienceStep(withFlags(...all), none, NOW)).toEqual({ to: '/play/ciencias/cie-atm/cuento', title: 'El cuento: Las capas de la atmósfera' })
    expect(nextScienceStep(withFlags(...all, 'cie:atm:cuento'), none, NOW).to).toBe('/play/ciencias/cie-atm/juegos')
  })
  const both = [...all, ...all.map((f) => f.replace(':agua:', ':atm:'))]
  it('con los dos temas hechos y nada vencido, la estantería', () => {
    expect(nextScienceStep(withFlags(...both), none, NOW).to).toBe('/play/ciencias')
  })
  it('con todo hecho y algo vencido, el repaso', () => {
    const due: MasteryMap = { 'cie:agua:orden': row('cie:agua:orden', '2026-12-01T00:00:00.000Z') }
    expect(nextScienceStep(withFlags(...both), due, NOW).to).toBe('/play/ciencias/repaso')
  })
})
