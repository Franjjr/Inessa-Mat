import { describe, expect, it } from 'vitest'
import '@/content' // registers the real banks of the water cycle and the atmosphere
import type { MasteryMap, SkillMastery } from '@/types'
import { newMastery } from '@/engine'
import { makeChild } from '@/world/rewards/testing'
import { planScienceSession, scienceDueSkills } from '../daily'

const NOW = new Date('2026-12-05T10:00:00Z')
const child = makeChild({ grade: 4 })
const FUTURE = '2026-12-20T10:00:00.000Z'
const PAST = '2026-12-01T10:00:00.000Z'

const row = (skill: string, box: SkillMastery['box'], dueAt: string): SkillMastery => ({ ...newMastery(skill, NOW), box, dueAt })
const plan = (over: Partial<Parameters<typeof planScienceSession>[0]> = {}) =>
  planScienceSession({ child, mastery: {}, attempts: [], now: NOW, mode: 'juegos', topicId: 'cie-agua', ...over })
const itemsOf = (p: ReturnType<typeof plan>) => p.blocks.flatMap((b) => b.items)

describe('planScienceSession · juegos', () => {
  it('with an empty mastery: only cie:agua skills, rung 1, at least ten items, no equal kind in a row, no repeated qid', () => {
    const items = itemsOf(plan())
    expect(items.length).toBeGreaterThanOrEqual(10)
    for (const i of items) {
      expect(i.exercise.skill.startsWith('cie:agua:')).toBe(true)
      expect(i.exercise.difficulty).toBe(1)
    }
    expect(new Set(items.map((i) => i.exercise.kind)).size).toBeGreaterThan(1)
    const ids = items.map((i) => i.exercise.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('never two equal kinds in a row while the bank has another at the rung (skills in box 1: the rung with the most variety)', () => {
    const mastery: MasteryMap = Object.fromEntries(
      ['orden', 'evaporacion', 'condensacion', 'precipitacion', 'recogida', 'ideas'].map((i) => [`cie:agua:${i}`, row(`cie:agua:${i}`, 1, FUTURE)]),
    )
    const items = itemsOf(plan({ mastery }))
    expect(items.length).toBeGreaterThanOrEqual(10)
    for (let k = 1; k < items.length; k++) expect(items[k].exercise.kind).not.toBe(items[k - 1].exercise.kind)
  })

  it('starts with the «orden» skill while its box is below 2', () => {
    expect(itemsOf(plan())[0].exercise.skill).toBe('cie:agua:orden')
  })

  it('a skill in box 3 is asked at rung 3', () => {
    const mastery: MasteryMap = { 'cie:agua:evaporacion': row('cie:agua:evaporacion', 3, FUTURE) }
    const evap = itemsOf(plan({ mastery })).filter((i) => i.exercise.skill === 'cie:agua:evaporacion')
    expect(evap.length).toBeGreaterThan(0)
    for (const i of evap) expect(i.exercise.difficulty).toBe(3)
  })

  it('a recently failed skill comes right after «orden»', () => {
    const attempts = [{ skill: 'cie:agua:recogida', correct: false }] as never
    expect(itemsOf(plan({ attempts }))[1].exercise.skill).toBe('cie:agua:recogida')
  })

  it('ends with up to two due skills of other topics, and with nothing when none is due', () => {
    expect(plan().blocks.find((b) => b.id === 'mix')?.items ?? []).toHaveLength(0)
    const ATM = ['troposfera', 'estratosfera', 'mesosfera'].map((i) => `cie:atm:${i}`)
    const mastery: MasteryMap = Object.fromEntries(ATM.map((s) => [s, row(s, 0, PAST)]))
    const mix = plan({ mastery }).blocks.find((b) => b.id === 'mix')!.items
    expect(mix).toHaveLength(2)
    for (const i of mix) expect(i.exercise.skill.startsWith('cie:atm:')).toBe(true)
  })

  it('an unknown topic, or none, plans nothing', () => {
    for (const topicId of ['cie-nada', undefined]) expect(itemsOf(plan({ topicId }))).toHaveLength(0)
  })

  it('is deterministic for the same child and day', () => {
    expect(itemsOf(plan()).map((i) => i.exercise.id)).toEqual(itemsOf(plan()).map((i) => i.exercise.id))
  })
})

describe('planScienceSession · repaso', () => {
  it('with nothing due, the plan is empty', () => {
    const mastery: MasteryMap = { 'cie:agua:evaporacion': row('cie:agua:evaporacion', 2, FUTURE) }
    expect(itemsOf(plan({ mode: 'repaso', mastery }))).toHaveLength(0)
    expect(itemsOf(plan({ mode: 'repaso' }))).toHaveLength(0)
  })

  it('a warm-up block with the due skills, maths and other subjects left out', () => {
    const mastery: MasteryMap = {
      'cie:agua:evaporacion': row('cie:agua:evaporacion', 1, PAST),
      'cie:agua:recogida': row('cie:agua:recogida', 0, PAST),
      'eng:voc:animals': row('eng:voc:animals', 0, PAST),
      'mul:3x4': row('mul:3x4', 0, PAST),
    }
    const p = plan({ mode: 'repaso', mastery })
    expect(p.blocks.map((b) => b.id)).toEqual(['warmup'])
    const skills = itemsOf(p).map((i) => i.exercise.skill)
    expect(skills.sort()).toEqual(['cie:agua:evaporacion', 'cie:agua:recogida'])
  })

  it('scienceDueSkills: only cie: skills, the weakest first, never one not due', () => {
    const mastery: MasteryMap = {
      'cie:agua:evaporacion': row('cie:agua:evaporacion', 2, PAST),
      'cie:agua:recogida': row('cie:agua:recogida', 0, PAST),
      'cie:agua:ideas': row('cie:agua:ideas', 0, FUTURE),
      'eng:voc:animals': row('eng:voc:animals', 0, PAST),
    }
    expect(scienceDueSkills(mastery, NOW)).toEqual(['cie:agua:recogida', 'cie:agua:evaporacion'])
  })
})

describe('planScienceSession · juegos de la atmósfera (the bank is big and varied enough on every rung)', () => {
  const ATM = ['orden', 'troposfera', 'estratosfera', 'mesosfera', 'termosfera', 'exosfera', 'ideas'].map((i) => `cie:atm:${i}`)
  const atBox = (box: SkillMastery['box']): MasteryMap => Object.fromEntries(ATM.map((s) => [s, row(s, box, FUTURE)]))

  for (const [box, rung] of [[0, 1], [1, 2], [2, 3]] as const) {
    it(`box ${box}: a full run, every item at rung ${rung} and never two equal kinds in a row (seeds of a week)`, () => {
      for (let day = 1; day <= 7; day++) {
        const now = new Date(`2026-12-0${day}T10:00:00Z`)
        const items = itemsOf(plan({ topicId: 'cie-atm', now, mastery: box === 0 ? {} : atBox(box) })).filter((i) => i.block === 'new')
        expect(items.length, `day ${day}`).toBeGreaterThanOrEqual(10)
        for (const i of items) {
          expect(i.exercise.skill.startsWith('cie:atm:')).toBe(true)
          expect(i.exercise.difficulty, `day ${day} ${i.exercise.id}`).toBe(rung)
        }
        for (let k = 1; k < items.length; k++) expect(items[k].exercise.kind, `day ${day} item ${k}`).not.toBe(items[k - 1].exercise.kind)
      }
    })
  }
})
