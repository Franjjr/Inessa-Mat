import { describe, expect, it } from 'vitest'
import { advice, history, operations, challenge, evidence, evidenceKey, levels, solution, visitInfo, type Evidence } from './logic'
import { scenes } from './scenes'
import { GRADE4_CLASSES } from '@/content/classes/grade4'
import { createRng, generate } from '@/engine'
import { classForTopic, markClassDone, isClassDone } from '@/content/classes'
import { initialProgress } from '@/content/progression'

describe('Detectives', () => {
  it('every setting can ask any operation, and no position always wins', () => {
    const examples = new Set<string>()
    const explanations = new Set<number>()
    const positions = new Set<number>()
    for (let seed = 0; seed < 1800; seed++) {
      const t = challenge(4, [], seed)
      examples.add(t.scene + t.op)
      positions.add(t.options.indexOf(t.op))
      explanations.add(t.explanations.indexOf(t.reason))
    }
    expect(examples.size).toBe(scenes.length * 3)
    expect(positions.size).toBe(3)
    expect(explanations.size).toBe(2)
  })

  it('keeps three independent staircases for each operation and steps down after repeated help', () => {
    const task = challenge(4, [], 80)
    const good = evidence(task, '2026-12-20', [true, true, true], false)
    const withHelp = { ...good, calc: false, choose: false }
    const past = Array.from({length:6},(_,scene)=>({...good,scene,a:scene+7}))
    expect(levels(Array(9).fill(good), task.op)).toEqual({choose:0,why:0,calc:0})
    expect(levels(past, task.op)).toEqual({ choose: 2, why: 2, calc: 2 })
    expect(levels([...past, withHelp, withHelp], task.op)).toEqual({ choose: 1, why: 2, calc: 1 })
    expect(levels(past, operations.find(op => op !== task.op)!)).toEqual({ choose: 0, why: 0, calc: 0 })
    expect(levels(Array.from({length:9},(_,scene)=>({...withHelp,scene})), task.op)).toEqual({ choose: 0, why: 3, calc: 0 })
  })

  it('mixes operations, rotates settings and varies the unknown and distractors in both grades', () => {
    for (const grade of [3, 4]) {
      const past: Evidence[] = []
      const forms = new Set<string>()
      const twoSteps = new Set<string>()
      let repeated = false, extra = false
      for (let seed = 0; seed < 300; seed++) {
        const t = challenge(grade, past, seed)
        expect(past.filter(e => e.form !== 'second').slice(-12).some(e => e.scene === t.scene)).toBe(false)
        if (past.at(-1)?.op === t.op) repeated = true
        if (t.noise) {
          expect(new Set(t.quantities)).toEqual(new Set([t.a, t.b, t.noise]))
          expect(t.quantities).toHaveLength(3)
          expect(t.noise).not.toBe(t.a)
          expect(t.noise).not.toBe(t.b)
          extra = true
        }
        if (t.follow) {
          expect(t.follow.a).toBe(solution(t))
          expect(t.follow.story).toBe(t.story)
          twoSteps.add(t.op)
        }
        for (const step of t.follow ? [t, t.follow] : [t]) {
          forms.add(step.form)
          expect(step.story + step.question).not.toMatch(/undefined|NaN|\b[ABN]\b/)
          expect(new Set(step.options)).toEqual(new Set(operations))
          expect(new Set(step.explanations).size).toBe(step.explanations.length)
          expect(step.explanations).toContain(step.reason)
          expect(solution(step)).toBeGreaterThan(0)
          expect(solution(step)).toBeLessThan(100)
          past.push(evidence(step, '2026-12-20', [true, true, true], false))
        }
      }
      expect(forms).toEqual(new Set(['measure', 'direct', 'before', 'more', 'fewer', 'gap', 'rows', 'copies', 'double', 'second']))
      expect(twoSteps.size).toBe(3)
      expect(extra && repeated).toBe(true)
    }
  })

  it('keeps attempts across replays and reads legacy data without mixing grades', () => {
    const day = '2026-12-20'
    const date = new Date(2026, 11, 20, 0, 5)
    const task = challenge(4, [], 21)
    const first = evidence(task, day, [false, true, false], false)
    const last = evidence(task, day, [true, true, true], true)
    const flags = { [evidenceKey(4, 101, last)]: true, [evidenceKey(4, 100, first)]: true }
    expect(history(flags, 4)).toEqual([first, last])
    expect(visitInfo(flags, 4, date).done).toBe(true)
    expect(visitInfo(flags, 4, new Date(2026, 11, 21)).done).toBe(false)
    expect(history(flags, 3)).toEqual([])
    expect(advice(flags, 4).detail).toContain('Calcular 1')
    expect(advice({ 'misterio:4:2026-12-20:110110': true }, 4).detail).toContain('restar')
  })

  it('fourth-grade lessons generate exercises and do not finish a third-grade class with the same topic id', () => {
    for (const cls of GRADE4_CLASSES) {
      expect(classForTopic(cls.topicId, 4)).toBe(cls)
      for (const step of cls.lesson.steps) {
        if (step.trySelector) expect(generate(step.trySelector, 1, { rng: createRng(7), now: new Date() })).toHaveLength(1)
      }
    }
    const p = markClassDone(initialProgress('test'), classForTopic('prob-multiplicar', 4)!, 'lesson')
    expect(isClassDone(p, classForTopic('prob-multiplicar', 3)!)).toBe(false)
  })
})
