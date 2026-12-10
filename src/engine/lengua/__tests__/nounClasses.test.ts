/* Clases de sustantivos (gram:sustantivo:colectivo, gram:sustantivo:abstracto): the banks have no doubtful word, the
   classify and pair exercises generate and are checked, only one option is right, and the hints never give the answer. */
import { describe, expect, it } from 'vitest'
import { check, createRng, generate, hintsFor, kindsForSkill, lenguaStatement } from '@/engine'
import type { LenguaExercise, LngClassifyExercise, LngPairWordsExercise } from '@/types'
import { ABSTRACT_NOUNS, COLLECTIVES, CONCRETE_NOUNS } from '../nounClasses'

const COLECTIVO = 'lng:gram:sustantivo:colectivo'
const ABSTRACTO = 'lng:gram:sustantivo:abstracto'

function sample(skill: string, kind: 'lng-classify' | 'lng-pair-words', n = 40): LenguaExercise[] {
  const out: LenguaExercise[] = []
  for (let seed = 1; seed <= n; seed++) {
    for (const ex of generate({ skills: [skill], kinds: [kind] }, 6, { rng: createRng(seed) })) out.push(ex as LenguaExercise)
  }
  return out
}

describe('noun class banks', () => {
  it('no word is in two lists, and every group and member is different', () => {
    const ones = COLLECTIVES.map((c) => c.one)
    const groups = COLLECTIVES.map((c) => c.group)
    expect(new Set(ones).size).toBe(ones.length)
    expect(new Set(groups).size).toBe(groups.length)
    for (const g of groups) expect(ones, g).not.toContain(g)
    for (const w of CONCRETE_NOUNS) expect(ABSTRACT_NOUNS, w).not.toContain(w)
    expect(new Set(CONCRETE_NOUNS).size).toBe(CONCRETE_NOUNS.length)
    expect(new Set(ABSTRACT_NOUNS).size).toBe(ABSTRACT_NOUNS.length)
  })

  it('the skills classify and pair', () => {
    expect(kindsForSkill(COLECTIVO)).toEqual(['lng-classify', 'lng-pair-words'])
    expect(kindsForSkill(ABSTRACTO)).toEqual(['lng-classify', 'lng-pair-words'])
  })
})

describe('classify: individual o colectivo, concreto o abstracto', () => {
  it('the right option follows the bank, and a group that also names one thing (banco, ramo, equipo) is never classified', () => {
    for (const ex of sample(COLECTIVO, 'lng-classify') as LngClassifyExercise[]) {
      expect(ex.options.slice().sort(), ex.id).toEqual(['colectivo', 'individual'])
      const pair = COLLECTIVES.find((c) => c.one === ex.word || c.group === ex.word)!
      expect(ex.options[ex.answer], ex.id).toBe(pair.group === ex.word ? 'colectivo' : 'individual')
      if (pair.group === ex.word) expect(pair.ambiguous, ex.id).toBeUndefined()
    }
    for (const ex of sample(ABSTRACTO, 'lng-classify') as LngClassifyExercise[]) {
      expect(ex.options.slice().sort(), ex.id).toEqual(['abstracto', 'concreto'])
      expect(ex.options[ex.answer], ex.id).toBe(ABSTRACT_NOUNS.includes(ex.word) ? 'abstracto' : 'concreto')
    }
  })

  it('right is accepted, wrong is a word-class slip, three hints, a statement line', () => {
    for (const skill of [COLECTIVO, ABSTRACTO]) {
      for (const ex of sample(skill, 'lng-classify') as LngClassifyExercise[]) {
        expect(check(ex, { type: 'choice', index: ex.answer }).correct, ex.id).toBe(true)
        const r = check(ex, { type: 'choice', index: 1 - ex.answer })
        expect(r.correct, ex.id).toBe(false)
        expect(r.errorType, ex.id).toBe('word-class')
        expect(hintsFor(ex).map((h) => h.level), ex.id).toEqual([1, 2, 3])
        expect(lenguaStatement(ex), ex.id).toContain(ex.word)
      }
    }
  })

  it('the example cards never show the word asked', () => {
    for (const skill of [COLECTIVO, ABSTRACTO]) {
      for (const ex of sample(skill, 'lng-classify', 20) as LngClassifyExercise[]) {
        const words = hintsFor(ex)[1].params!.words as string[]
        expect(words.length, ex.id).toBeGreaterThanOrEqual(2)
        for (const w of words) expect(w.split(/[ :→]+/), `${ex.id}: ${w}`).not.toContain(ex.word)
      }
    }
  })
})

describe('pairs: el grupo de cada uno, y la palabra de una clase', () => {
  it('only one option is right: the others come from other worlds or other classes', () => {
    const forms = new Set<string>()
    for (const skill of [COLECTIVO, ABSTRACTO]) {
      for (const ex of sample(skill, 'lng-pair-words') as LngPairWordsExercise[]) {
        const form = ex.id.split(':')[2]
        forms.add(form)
        expect(ex.mode, ex.id).toBe('choice')
        expect(ex.options.length, ex.id).toBe(3)
        expect(new Set(ex.options).size, ex.id).toBe(3)
        expect(check(ex, { type: 'choice', index: ex.options.indexOf(ex.answer) }).correct, ex.id).toBe(true)
        for (const o of ex.options.filter((x) => x !== ex.answer)) {
          const r = check(ex, { type: 'choice', index: ex.options.indexOf(o) })
          expect(r.correct, `${ex.id} ${o}`).toBe(false)
          expect(r.errorType, ex.id).toBe('word-class')
        }
        const worldOf = (w: string) => COLLECTIVES.find((c) => c.group === w || c.many === w)?.world
        if (form === 'grupo' || form === 'forman') {
          const worlds = ex.options.map(worldOf)
          expect(new Set(worlds).size, ex.id).toBe(3)
        }
        if (form === 'elige') {
          expect(COLLECTIVES.some((c) => c.group === ex.answer && !c.ambiguous), ex.id).toBe(true)
          for (const o of ex.options.filter((x) => x !== ex.answer)) expect(COLLECTIVES.some((c) => c.one === o), `${ex.id} ${o}`).toBe(true)
        }
        if (form === 'abstracto') for (const o of ex.options) expect(ABSTRACT_NOUNS.includes(o), `${ex.id} ${o}`).toBe(o === ex.answer)
        if (form === 'concreto') for (const o of ex.options) expect(CONCRETE_NOUNS.includes(o), `${ex.id} ${o}`).toBe(o === ex.answer)
      }
    }
    expect([...forms].sort()).toEqual(['abstracto', 'concreto', 'elige', 'forman', 'grupo'])
  })

  it('three hints, and no hint nor example names the answer or an option', () => {
    for (const skill of [COLECTIVO, ABSTRACTO]) {
      for (const ex of sample(skill, 'lng-pair-words', 20) as LngPairWordsExercise[]) {
        const hs = hintsFor(ex)
        expect(hs.map((h) => h.level), ex.id).toEqual([1, 2, 3])
        const words = hs[1].params!.words as string[]
        expect(words.length, ex.id).toBeGreaterThanOrEqual(2)
        for (const text of [...hs.map((h) => h.text), ...words]) {
          for (const o of ex.options) expect(text.split(/[^\p{L}]+/u), `${ex.id}: ${text}`).not.toContain(o)
        }
      }
    }
  })
})
