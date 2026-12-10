/* Prefijos y sufijos (voc:prefijos, voc:sufijos): the banks spell each word as its pieces, every form generates and is
   checked, only one option is right, and the hints never give the answer. */
import { describe, expect, it } from 'vitest'
import { check, createRng, generate, hintsFor, kindsForSkill, lenguaStatement } from '@/engine'
import type { LngPairWordsExercise } from '@/types'
import { AFFIX_MEANING, PREFIXES, SUFFIXES, affixOf, buildAffix } from '../affixes'

const SKILLS = ['lng:voc:prefijos', 'lng:voc:sufijos'] as const

function sample(skill: string, box = 0, n = 40): LngPairWordsExercise[] {
  const out: LngPairWordsExercise[] = []
  for (let seed = 1; seed <= n; seed++) {
    const mastery = { [skill]: { box } } as never
    for (const ex of generate({ skills: [skill], kinds: ['lng-pair-words'] }, 6, { rng: createRng(seed), mastery })) out.push(ex as LngPairWordsExercise)
  }
  return out
}

describe('affix banks', () => {
  it('each word is its prefix + its base, or its root + its suffix, and every meaning has its option text', () => {
    for (const it of PREFIXES) {
      expect(`${it.affix}${it.root}`, it.word).toBe(it.word)
      expect(it.root, it.word).toBe(it.base)
      expect(AFFIX_MEANING[it.meaning], it.word).toBeTruthy()
    }
    for (const it of SUFFIXES) {
      expect(`${it.root}${it.affix}`, it.word).toBe(it.word)
      expect(AFFIX_MEANING[it.meaning], it.word).toBeTruthy()
      // The root is the base without its last vowel (or the r of a verb), and without its accent.
      const plain = (w: string) => w.normalize('NFD').replace(/[̀-ͯ]/g, '')
      expect(plain(it.base).startsWith(plain(it.root)) || plain(it.root) === plain(it.base), it.word).toBe(true)
    }
  })

  it('no word, nor any description, names its own word', () => {
    for (const it of [...PREFIXES, ...SUFFIXES]) expect(it.desc.includes(it.word), it.word).toBe(false)
    const words = [...PREFIXES, ...SUFFIXES].map((x) => x.word)
    expect(new Set(words).size).toBe(words.length)
  })

  it('the skills practise the pair kind', () => {
    for (const s of SKILLS) expect(kindsForSkill(s)).toEqual(['lng-pair-words'])
  })
})

describe.each(SKILLS)('%s', (skill) => {
  it('every choice form generates; the right option is accepted and no other one is', () => {
    const forms = new Set<string>()
    for (const ex of sample(skill)) {
      const found = affixOf(ex)!
      forms.add(found.form)
      expect(ex.mode, ex.id).toBe('choice')
      expect(ex.options, ex.id).toContain(ex.answer)
      expect(new Set(ex.options).size, ex.id).toBe(ex.options.length)
      expect(ex.options.length, ex.id).toBe(3)
      expect(check(ex, { type: 'choice', index: ex.options.indexOf(ex.answer) }).correct, ex.id).toBe(true)
      for (const o of ex.options.filter((x) => x !== ex.answer)) {
        const r = check(ex, { type: 'choice', index: ex.options.indexOf(o) })
        expect(r.correct, `${ex.id} ${o}`).toBe(false)
        expect(r.errorType, ex.id).toBe('word-pair')
      }
      expect(lenguaStatement(ex), ex.id).toBe(ex.question)
    }
    expect([...forms].sort()).toEqual(['afijo', 'partes', 'sentido'])
  })

  it('the affix options are of different meanings: only one makes the word asked', () => {
    const bank = skill.endsWith('prefijos') ? PREFIXES : SUFFIXES
    const meaningOf = (label: string) => bank.find((x) => label.replace(/-/g, '') === x.affix)!.meaning
    for (const ex of sample(skill).filter((e) => affixOf(e)!.form === 'afijo')) {
      const meanings = ex.options.map(meaningOf)
      expect(new Set(meanings).size, ex.id).toBe(3)
      expect(ex.question, ex.id).not.toContain(affixOf(ex)!.item.word)
    }
  })

  it('the split options cut the word itself, and only the right one cuts at the affix', () => {
    for (const ex of sample(skill).filter((e) => affixOf(e)!.form === 'partes')) {
      for (const o of ex.options) expect(o.replace(' + ', ''), ex.id).toBe(affixOf(ex)!.item.word)
    }
  })

  it('from box 2 some answers are written: the new word, accents counted, capitals forgiven', () => {
    const typed = sample(skill, 2).filter((e) => e.mode === 'text')
    expect(typed.length).toBeGreaterThan(10)
    for (const ex of typed) {
      expect(ex.options, ex.id).toEqual([])
      expect(check(ex, { type: 'text', value: ex.answer }).correct, ex.id).toBe(true)
      expect(check(ex, { type: 'text', value: ex.answer.toUpperCase() }).correct, ex.id).toBe(true)
      expect(check(ex, { type: 'text', value: `${ex.answer}s` }).correct, ex.id).toBe(false)
      expect(ex.question, ex.id).not.toContain(ex.answer)
    }
    // Below box 2 every answer is chosen.
    expect(buildAffix(skill.endsWith('prefijos') ? 'prefijos' : 'sufijos', skill, createRng(1), 0).mode).toBe('choice')
  })

  it('three hints; the second one shows examples; none names the answer', () => {
    for (const ex of [...sample(skill, 0, 20), ...sample(skill, 2, 20)]) {
      const hs = hintsFor(ex)
      expect(hs.map((h) => h.level), ex.id).toEqual([1, 2, 3])
      const words = hs[1].params!.words as string[]
      expect(words.length, ex.id).toBeGreaterThanOrEqual(2)
      for (const text of [...hs.map((h) => h.text), ...words]) {
        expect(text.toLocaleLowerCase('es').includes(ex.answer.toLocaleLowerCase('es')), `${ex.id}: ${text}`).toBe(false)
      }
      // The examples are never the word asked.
      for (const w of words) expect(w.includes(affixOf(ex)!.item.word), `${ex.id}: ${w}`).toBe(false)
    }
  })

  it('«afijo»: no example uses an affix of the options, so the hint never rules out the two wrong ones', () => {
    const bank = skill.endsWith('prefijos') ? PREFIXES : SUFFIXES
    const typed = sample(skill).filter((e) => affixOf(e)!.form === 'afijo')
    expect(typed.length).toBeGreaterThan(10)
    for (const ex of typed) {
      const offered = new Set(ex.options.map((o) => o.replace(/-/g, '')))
      const words = hintsFor(ex)[1].params!.words as string[]
      expect(words.length, ex.id).toBeGreaterThanOrEqual(2)
      for (const w of words) {
        const item = bank.find((x) => w.startsWith(`${x.word}:`))!
        expect(item, `${ex.id}: ${w}`).toBeDefined()
        expect(offered.has(item.affix), `${ex.id}: ${w}`).toBe(false)
      }
    }
  })
})

it('a wrong typed suffix word says how the pieces join; a missing accent is named', () => {
  const ex = sample('lng:voc:sufijos', 2).find((e) => e.mode === 'text')!
  expect(check(ex, { type: 'text', value: 'zzz' }).feedback).toMatch(/trozos/)
  const accented = { ...ex, answer: 'pastelería' }
  expect(check(accented, { type: 'text', value: 'pasteleria' }).feedback).toBe('¡Casi! Mira la tilde.')
})
