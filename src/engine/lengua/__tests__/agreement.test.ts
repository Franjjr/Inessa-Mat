/* Concordancia (gram:concordancia): the groups are right, every form generates, only one option is right (the wrong ones
   really do not agree), the invariable adjectives change only in number (feliz → felices), and the hints never give the
   answer. */
import { describe, expect, it } from 'vitest'
import { check, createRng, generate, hintsFor, kindsForSkill, lenguaStatement } from '@/engine'
import type { LngPairWordsExercise } from '@/types'
import { AGREEMENT_GROUPS, adjectiveFor, articleFor, phraseOf } from '../agreement'

const SKILL = 'lng:gram:concordancia'

function sample(box = 0, n = 40): LngPairWordsExercise[] {
  const out: LngPairWordsExercise[] = []
  for (let seed = 1; seed <= n; seed++) {
    const mastery = { [SKILL]: { box } } as never
    for (const ex of generate({ skills: [SKILL], kinds: ['lng-pair-words'] }, 6, { rng: createRng(seed), mastery })) out.push(ex as LngPairWordsExercise)
  }
  return out
}

/** Every right group of the bank, singular and plural. */
const RIGHT = new Set(AGREEMENT_GROUPS.flatMap((g) => [phraseOf(g, false), phraseOf(g, true)]))
const formOf = (ex: LngPairWordsExercise) => ex.id.split(':')[2]

describe('agreement groups', () => {
  it('the skill practises the pair kind, and the groups agree in gender and number', () => {
    expect(kindsForSkill(SKILL)).toEqual(['lng-pair-words'])
    const felices = AGREEMENT_GROUPS.find((g) => g.adj.m === 'feliz')!
    expect(phraseOf(felices, true)).toBe('los perros felices')
    expect(phraseOf(AGREEMENT_GROUPS.find((g) => g.noun.sg === 'casa')!, true)).toBe('las casas blancas')
    expect(adjectiveFor(felices.adj, 'f', false)).toBe('feliz')
    expect(articleFor('f', true)).toBe('las')
    // Invariable in gender: grande, verde, feliz, alegre have the same masculine and feminine.
    for (const m of ['grande', 'verde', 'feliz', 'alegre']) {
      const g = AGREEMENT_GROUPS.find((x) => x.adj.m === m)!
      expect(g.adj.f, m).toBe(m)
    }
    const nouns = AGREEMENT_GROUPS.map((g) => g.noun.sg)
    expect(new Set(nouns).size).toBe(nouns.length)
  })
})

describe('concordancia exercises', () => {
  it('the four forms generate; the right option is the only right one', () => {
    const forms = new Set<string>()
    for (const ex of [...sample(0), ...sample(2)]) {
      forms.add(formOf(ex))
      if (ex.mode === 'text') {
        expect(check(ex, { type: 'text', value: ex.answer }).correct, ex.id).toBe(true)
        expect(check(ex, { type: 'text', value: ex.answer.toUpperCase() }).correct, ex.id).toBe(true)
        const r = check(ex, { type: 'text', value: 'zzz' })
        expect(r.correct, ex.id).toBe(false)
        expect(r.errorType, ex.id).toBe('word-form')
        continue
      }
      expect(new Set(ex.options).size, ex.id).toBe(ex.options.length)
      expect(ex.options.length, ex.id).toBeGreaterThanOrEqual(2)
      expect(check(ex, { type: 'choice', index: ex.options.indexOf(ex.answer) }).correct, ex.id).toBe(true)
      for (const o of ex.options.filter((x) => x !== ex.answer)) {
        const r = check(ex, { type: 'choice', index: ex.options.indexOf(o) })
        expect(r.correct, `${ex.id} ${o}`).toBe(false)
        expect(r.errorType, ex.id).toBe('word-form')
      }
      expect(lenguaStatement(ex), ex.id).toBe(ex.question)
    }
    expect([...forms].sort()).toEqual(['bien', 'elige', 'escribe', 'mal'])
  })

  it('«mal»: the answer is the one group that does not agree; the other two do', () => {
    for (const ex of sample().filter((e) => formOf(e) === 'mal')) {
      expect(RIGHT.has(ex.answer), ex.id).toBe(false)
      for (const o of ex.options.filter((x) => x !== ex.answer)) expect(RIGHT.has(o), `${ex.id} ${o}`).toBe(true)
    }
  })

  it('«bien»: the answer is the right group; the others do not agree', () => {
    for (const ex of sample().filter((e) => formOf(e) === 'bien')) {
      expect(RIGHT.has(ex.answer), ex.id).toBe(true)
      for (const o of ex.options.filter((x) => x !== ex.answer)) expect(RIGHT.has(o), `${ex.id} ${o}`).toBe(false)
    }
  })

  it('«elige» and «escribe»: the answer is the form of the adjective for the article and the noun shown', () => {
    for (const ex of [...sample(0), ...sample(2)].filter((e) => formOf(e) === 'elige' || formOf(e) === 'escribe')) {
      const m = /«(\S+) (\S+) ___» \((\p{L}+)\)/u.exec(ex.question)!
      const [, art, noun, base] = m
      expect(RIGHT.has(`${art} ${noun} ${ex.answer}`), ex.id).toBe(true)
      if (formOf(ex) === 'escribe') expect(ex.answer, ex.id).not.toBe(base)
      // Adjectives in -z: the plural is written with c, and the slip with z is one of the options.
      if (formOf(ex) === 'elige' && base.endsWith('z')) expect(ex.options, ex.id).toContain(`${base}es`)
    }
  })

  it('three hints; no hint nor example names the answer', () => {
    for (const ex of [...sample(0, 20), ...sample(2, 20)]) {
      const hs = hintsFor(ex)
      expect(hs.map((h) => h.level), ex.id).toEqual([1, 2, 3])
      const words = hs[1].params!.words as string[]
      expect(words.length, ex.id).toBeGreaterThanOrEqual(2)
      for (const text of [...hs.map((h) => h.text), ...words]) {
        expect(new RegExp(`(?<![\\p{L}])${ex.answer}(?![\\p{L}])`, 'u').test(text), `${ex.id}: ${text}`).toBe(false)
      }
    }
  })
})
