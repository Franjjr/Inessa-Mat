/* La estructura de cada tema de Ciencias (vale para todos los de SCIENCE_TOPICS): el banco cubre cada destreza en los tres
   escalones, cada pregunta está bien formada y explica su porqué, y los cuentos pasan la misma validación que los demás. */
import { describe, expect, it } from 'vitest'
import { ATM_LABEL_ZONES, WATER_LABEL_ZONES } from '@/art/science'
import { scienceBank } from '@/engine/ciencias/bank'
import { normalizeScienceText } from '@/engine/ciencias/text'
import { SCIENCE_SKILLS } from '@/engine/skills'
import type { StoryDef } from '@/types'
import { SCIENCE_TOPICS, scienceTopic, termLabels } from '..'
import { TEMPLATE_PLACEHOLDERS } from '../../template'
import { wordCount } from '../../__tests__/helpers'

const ZONES = { agua: WATER_LABEL_ZONES as string[], atm: ATM_LABEL_ZONES as string[] }
/** Every zone of the drawings (the ones with a label and the scenery): a `focus` or a `show` names one of them. */
const ALL_ZONES = {
  agua: ['sol', 'mar', 'montana', 'rio', 'subterranea', ...WATER_LABEL_ZONES],
  atm: ['tierra', ...ATM_LABEL_ZONES],
}
const CHARACTERS = ['lumi', 'companion', 'borron', 'owl', 'frog', 'ladybug', 'polarbear', 'octopus', 'fairy', 'dragon', 'queen', 'narrator']
const POSES = ['idle', 'talk', 'happy', 'cheer', 'sad', 'worried', 'scared', 'think', 'surprised', 'sleep']
const FORBIDDEN = [/sin publicidad/i, /las nubes son vapor/i, /la nube es vapor/i]

const n = normalizeScienceText
const dupes = (list: readonly string[]) => list.map(n).filter((x, i, all) => all.indexOf(x) !== i)

/** Little words that say nothing of an answer. */
const STOPWORDS = new Set(['del', 'los', 'las', 'una', 'uno', 'unos', 'unas', 'que', 'por', 'con', 'sin', 'muy', 'mas', 'más', 'como',
  'para', 'porque', 'hasta', 'otra', 'otro', 'vez', 'sus', 'esta', 'este', 'eso', 'esto', 'solo', 'todo', 'toda'])
/** The words of a text that carry meaning: normalized, 3 letters or more, not a little word. */
const contentWords = (text: string): string[] =>
  n(text).split(/[^\p{L}]+/u).filter((w) => w.length >= 3 && !STOPWORDS.has(w))
/** Two words of the same root: equal, or the same first five letters (gotita / gotitas, calienta / calor no). */
const sameRoot = (a: string, b: string): boolean => a === b || (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5))

/** Every text of a story a child reads: the lines, the options of a stop and what it reveals. */
const storyTexts = (s: StoryDef): { where: string; text: string }[] =>
  s.scenes.flatMap((sc, i) => sc.lines.flatMap((l, j) => [
    { where: `${s.id}/s${i}/l${j}`, text: l.text },
    ...(l.predict ? [...l.predict.options, l.predict.reveal].map((text, k) => ({ where: `${s.id}/s${i}/l${j}/predict${k}`, text })) : []),
  ]))

describe.each(SCIENCE_TOPICS.map((t) => [t.id, t] as const))('Ciencias %s', (_id, def) => {
  const skills = SCIENCE_SKILLS.filter((s) => s.startsWith(`cie:${def.topic}:`))
  const questions = Object.values(def.bank).flat()
  const termNames = def.terms.map((t) => t.name)

  it('is found by its id and registers its bank in the engine', () => {
    expect(scienceTopic(def.id)).toBe(def)
    expect(def.story.id).toBe(`${def.id}-cuento`)
    for (const skill of skills) expect(scienceBank()[skill], skill).toBe(def.bank[skill])
  })

  it('has its terms once each, every one on a zone of the drawing with its idea', () => {
    expect(dupes(termNames)).toEqual([])
    expect(def.terms.map((t) => t.zone)).toEqual(ZONES[def.art])
    for (const t of def.terms) expect(t.idea.length, t.id).toBeGreaterThan(10)
    expect(Object.keys(termLabels(def))).toEqual(ZONES[def.art])
  })

  it('has ≥ 40 questions and every skill has questions on every rung', () => {
    expect(questions.length).toBeGreaterThanOrEqual(40)
    expect(Object.keys(def.bank).sort()).toEqual([...skills].sort())
    for (const skill of skills) {
      for (const rung of [1, 2, 3]) expect(def.bank[skill].filter((q) => q.rung === rung).length, `${skill} rung ${rung}`).toBeGreaterThanOrEqual(1)
    }
  })

  it('every question: unique qid, its skill and topic, a real why, a zone as focus', () => {
    const qids = questions.map((q) => q.qid)
    expect(qids.filter((q, i) => qids.indexOf(q) !== i)).toEqual([])
    for (const [skill, list] of Object.entries(def.bank)) {
      for (const q of list) {
        const where = `${skill}#${q.qid}`
        expect(q.skill, where).toBe(skill)
        expect(q.topic, where).toBe(def.topic)
        expect(q.why.trim().length, where).toBeGreaterThan(20)
        if (q.focus !== undefined) expect(ALL_ZONES[def.art], where).toContain(q.focus)
      }
    }
  })

  it('every question is well formed: no repeated option, the answer in range, the rung of its format', () => {
    for (const q of questions) {
      const where = `${q.skill}#${q.qid}`
      switch (q.kind) {
        case 'sci-choice':
          expect(q.rung, where).toBe(1)
          expect(q.options.length, where).toBeGreaterThanOrEqual(2)
          expect(q.options.length, where).toBeLessThanOrEqual(4)
          expect(dupes(q.options), where).toEqual([])
          expect(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, where).toBe(true)
          break
        case 'sci-match':
          expect(q.rung, where).toBe(1)
          expect(q.left.length, where).toBeGreaterThanOrEqual(3)
          expect(q.right.length, where).toBe(q.left.length)
          expect(dupes(q.left), where).toEqual([])
          expect(dupes(q.right), where).toEqual([])
          expect([...q.answer].sort(), where).toEqual(q.right.map((_, i) => i))
          break
        case 'sci-order':
          expect(q.rung, where).toBe(2)
          expect(dupes(q.cards), where).toEqual([])
          expect([...q.answer].sort(), where).toEqual(q.cards.map((_, i) => i))
          // A hint of an ordering never names a card (it would put it in its place).
          if (q.hint) for (const c of q.cards) expect(n(q.hint), where).not.toContain(n(c))
          break
        case 'sci-label':
          expect(q.rung, where).toBe(q.bank ? 2 : 3)
          expect(q.zones.length, where).toBe(q.answer.length)
          expect(dupes(q.zones), where).toEqual([])
          for (const z of q.zones) expect(ZONES[def.art], where).toContain(z)
          // The term of a zone is the term the topic gives it.
          q.zones.forEach((z, i) => expect(q.answer[i], where).toBe(def.terms.find((t) => t.zone === z)?.name))
          if (q.bank) {
            expect(dupes(q.bank), where).toEqual([])
            for (const a of q.answer) expect(q.bank, where).toContain(a)
            for (const w of q.bank) expect(termNames, where).toContain(w)
          }
          break
        case 'sci-complete':
          expect(q.rung, where).toBe(q.options ? 2 : 3)
          expect(q.sentence, where).toContain('___')
          expect(q.sentence.split('___').length, where).toBe(2)
          if (q.options) {
            expect(dupes(q.options), where).toEqual([])
            expect(q.options, where).toContain(q.answer)
            expect(q.options.length, where).toBeGreaterThanOrEqual(3)
          }
          // A step or layer is always written as the topic names it.
          for (const t of def.terms) if (n(q.answer) === n(t.name)) expect(q.answer, where).toBe(t.name)
          break
      }
    }
  })

  it('no hint gives the answer away: not the answer, nor any word of it (nor a word of the same root)', () => {
    const leaks: string[] = []
    for (const q of questions) {
      if (!q.hint) continue
      const where = `${q.skill}#${q.qid}: «${q.hint}»`
      const answers = q.kind === 'sci-label' ? q.answer : q.kind === 'sci-complete' ? [q.answer, ...q.alts]
        : q.kind === 'sci-choice' ? [q.options[q.answer]] : []
      const hint = contentWords(q.hint)
      for (const a of answers) {
        if (n(q.hint).includes(n(a))) leaks.push(`${where} says «${a}»`)
        for (const w of contentWords(a)) if (hint.some((h) => sameRoot(h, w))) leaks.push(`${where} says «${w}»`)
      }
    }
    expect(leaks).toEqual([])
  })

  it('the stories pass the validation of every story: cast, speakers, poses, templates, punctuation, short lines', () => {
    for (const s of [def.story, def.explain]) {
      expect(s.scenes.length, s.id).toBeGreaterThanOrEqual(2)
      for (const [i, sc] of s.scenes.entries()) {
        const where = `${s.id}/s${i}`
        expect(sc.diagram?.art, where).toBe(def.art)
        const shown = sc.diagram!.show
        if (shown !== 'all') for (const z of shown) expect(ALL_ZONES[def.art], where).toContain(z)
        for (const z of Object.keys(sc.diagram!.labels ?? {})) expect(ZONES[def.art], where).toContain(z)
        expect(sc.lines.length, where).toBeGreaterThanOrEqual(1)
        const pos = sc.cast.map((c) => c.position)
        expect(new Set(pos).size, where).toBe(pos.length)
        const ids = sc.cast.map((c) => c.id)
        expect(new Set(ids).size, where).toBe(ids.length)
        for (const c of sc.cast) {
          expect(CHARACTERS, where).toContain(c.id)
          expect(POSES, where).toContain(c.pose)
        }
        for (const l of sc.lines) {
          if (l.speaker !== 'narrator') expect(ids, `${where}: ${l.speaker} speaks off stage`).toContain(l.speaker)
          if (l.pose) expect(POSES, where).toContain(l.pose)
          // A line starting with a dash is the child speaking: these stories never put words in her mouth.
          expect(l.text.startsWith('—'), where).toBe(false)
          expect(wordCount(l.text), `${where}: "${l.text}"`).toBeLessThanOrEqual(20)
          if (l.predict) {
            expect(l.text.trim().endsWith('?'), where).toBe(true)
            expect(dupes(l.predict.options), where).toEqual([])
            expect(l.predict.answer >= 0 && l.predict.answer < l.predict.options.length, where).toBe(true)
          }
        }
      }
      for (const { where, text } of storyTexts(s)) {
        for (const m of text.matchAll(/\{([^}]+)\}/g)) {
          const name = m[1]
          expect(/^(cg|pg):/.test(name) || (TEMPLATE_PLACEHOLDERS as readonly string[]).includes(name), `${where}: {${name}}`).toBe(true)
        }
        for (const [open, close] of [['¡', '!'], ['¿', '?'], ['«', '»']]) {
          let depth = 0
          for (const ch of text) {
            if (ch === open) depth++
            else if (ch === close) depth--
            expect(depth, `${where}: "${text}" (${open}${close})`).toBeGreaterThanOrEqual(0)
          }
          expect(depth, `${where}: "${text}" (${open}${close})`).toBe(0)
        }
        expect(text, where).not.toMatch(/ {2}/)
        expect(text, where).not.toMatch(/ [,.;:!?…»]/)
        expect(text, where).not.toMatch(/\.\.\./)
        expect(text.trim(), where).toBe(text)
      }
    }
  })

  it('no text says «sin publicidad» or that clouds are vapour', () => {
    const texts = [
      def.title, def.mnemonic, ...def.terms.flatMap((t) => [t.name, t.idea]),
      ...storyTexts(def.story).map((x) => x.text), ...storyTexts(def.explain).map((x) => x.text),
      ...questions.flatMap((q) => [q.why, q.hint ?? '', ...Object.values(q).filter((v): v is string => typeof v === 'string'),
        ...Object.values(q).filter(Array.isArray).flat().filter((v): v is string => typeof v === 'string')]),
    ]
    for (const t of texts) for (const f of FORBIDDEN) expect(t).not.toMatch(f)
  })
})
