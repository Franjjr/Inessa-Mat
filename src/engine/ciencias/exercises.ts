/* Ciencias: los cinco ejercicios sci-* (poner nombre, ordenar, unir, elegir y completar) del ciclo del agua y las capas de
   la atmósfera: generar, comprobar, pistas y enunciado. Puro: sin React ni audio. El banco lo registra el contenido
   (bank.ts); aquí solo se elige una pregunta, se baraja y se corrige.
   Las pistas tienen tres niveles (el cuento, el estribillo, la zona) y nunca dan la respuesta. Un fallo dice el porqué
   (`why`); una palabra a una letra de distancia es «¡Casi!», nunca un fallo de ideas. */
import type {
  Answer, CheckResult, ErrorType, ExerciseKind, Hint, Rng, Rung, ScienceExercise, ScienceTopic, SkillKey,
} from '@/types'
import { parseSkill } from '../skills'
import { shuffle, pick } from '../rng'
import { compareEnglish } from '../ingles/text'
import { scienceBank, type ScienceQuestion } from './bank'
import { DRAWING_HINT, normalizeScienceText, ORDER_HINT, ORDER_LAST_HINT, READ_AGAIN_HINT, SCIENCE_MNEMONIC, STORY_HINT, ZONE_HINT } from './text'

export const SCIENCE_KINDS: ExerciseKind[] = ['sci-label', 'sci-order', 'sci-match', 'sci-choice', 'sci-complete']

/** The rung of a skill by its Leitner box: new → 1 (guided), box 1 → 2, box 2 or more → 3 (on her own). */
export function rungFor(box: number | null | undefined): Rung {
  return !box || box < 1 ? 1 : box === 1 ? 2 : 3
}

const TRUE_FALSE = ['Verdadero', 'Falso']

// ---------------------------------------------------------------- generation

/** The questions of the rung, else the nearest rung below, else the nearest above. */
function atRung(pool: ScienceQuestion[], rung: Rung): ScienceQuestion[] {
  const order = [rung, ...[1, 2, 3].filter((r) => r < rung).reverse(), ...[1, 2, 3].filter((r) => r > rung)]
  for (const r of order) {
    const found = pool.filter((q) => q.rung === r)
    if (found.length) return found
  }
  return pool
}

/** `items` shuffled, and for each new position the index it had before. */
function shuffled<T>(rng: Rng, items: readonly T[], avoid?: (order: number[]) => boolean): { items: T[]; from: number[] } {
  let from = shuffle(rng, items.map((_, i) => i))
  for (let tries = 0; avoid?.(from) && tries < 20; tries++) from = shuffle(rng, items.map((_, i) => i))
  return { items: from.map((i) => items[i]), from }
}

/** One exercise of Ciencias: a question of the skill at the rung (`rung` defaults to 1), of the kind when given, and not one
    of `avoid` (qids) unless every one is avoided. Cards, pairs and options are shuffled and the answer follows them. */
export function buildScience(kind: ExerciseKind | null, skill: SkillKey, rng: Rng, opts: { rung?: Rung; avoid?: string[] } = {}): ScienceExercise {
  const p = parseSkill(skill)
  if (!p || p.type !== 'ciencias') throw new Error(`ciencias: '${skill}' is not a Ciencias skill`)
  const all = (scienceBank()[skill] ?? []).filter((q) => !kind || q.kind === kind)
  if (all.length === 0) throw new Error(`ciencias: no ${kind ?? ''} questions for '${skill}'`)
  const fresh = all.filter((q) => !opts.avoid?.includes(q.qid))
  const { qid, ...q } = pick(rng, atRung(fresh.length ? fresh : all, opts.rung ?? 1))
  const base = { ...q, id: `${skill}#${qid}`, skill, difficulty: q.rung }
  switch (base.kind) {
    case 'sci-label': return { ...base, bank: base.bank && shuffle(rng, base.bank) }
    case 'sci-order': {
      // Never handed over already solved.
      const { items: cards, from } = shuffled(rng, base.cards, (order) => order.length > 1 && base.answer.every((c, i) => order[i] === c))
      return { ...base, cards, answer: base.answer.map((c) => from.indexOf(c)) }
    }
    case 'sci-match': {
      const { items: right, from } = shuffled(rng, base.right, (order) => order.length > 1 && base.answer.every((r, i) => order[i] === r))
      return { ...base, right, answer: base.answer.map((r) => from.indexOf(r)) }
    }
    case 'sci-choice': {
      if (base.options.length === 2 && base.options.every((o, i) => o === TRUE_FALSE[i])) return base
      const { items: options, from } = shuffled(rng, base.options)
      return { ...base, options, answer: from.indexOf(base.answer) }
    }
    case 'sci-complete': return { ...base, options: base.options && shuffle(rng, base.options) }
  }
}

// ---------------------------------------------------------------- checking

/** The terms of a topic the bank teaches (what a wrong answer can be taken for), normalized. */
export function termsOf(topic: ScienceTopic): Set<string> {
  const terms = new Set<string>()
  for (const [skill, questions] of Object.entries(scienceBank())) {
    if (!skill.startsWith(`cie:${topic}:`)) continue
    for (const q of questions) {
      if (q.kind === 'sci-label') [...q.answer, ...(q.bank ?? [])].forEach((t) => terms.add(normalizeScienceText(t)))
      else if (q.kind === 'sci-complete') [q.answer, ...q.alts, ...(q.options ?? [])].forEach((t) => terms.add(normalizeScienceText(t)))
      else if (q.kind === 'sci-order') q.cards.forEach((t) => terms.add(normalizeScienceText(t)))
      else if (q.kind === 'sci-match') q.right.forEach((t) => terms.add(normalizeScienceText(t)))
      else if (q.kind === 'sci-choice' && q.options.join() !== TRUE_FALSE.join()) q.options.forEach((t) => terms.add(normalizeScienceText(t)))
    }
  }
  return terms
}

/** How a written or chosen term compares with the right one: right, a letter away, another term of the topic, or something else. */
type TermVerdict = 'right' | 'near' | 'confusion' | 'other' | 'blank'
function judgeTerm(topic: ScienceTopic, given: string, expected: string, alts: readonly string[] = []): TermVerdict {
  const g = normalizeScienceText(given)
  if (g === '') return 'blank'
  const accepted = [expected, ...alts].map(normalizeScienceText)
  if (accepted.includes(g)) return 'right'
  if (compareEnglish(g, accepted[0], accepted.slice(1)).nearMiss) return 'near'
  return termsOf(topic).has(g) ? 'confusion' : 'other'
}

const ERROR_OF: Record<'near' | 'confusion' | 'other', ErrorType> = { near: 'sci-spelling', confusion: 'sci-confusion', other: 'other' }
/** The worst verdict first: a confusion beats a spelling slip, which beats an unrelated word, which beats a blank. */
const SEVERITY = ['confusion', 'other', 'near', 'blank'] as const

const wrong = (ex: ScienceExercise, given: string, expected: string, errorType: ErrorType, feedback = ex.why): CheckResult =>
  ({ correct: false, given, expected, errorType, feedback })

/** A verdict list (one per term) as the result of the exercise. */
function termsResult(ex: ScienceExercise, verdicts: TermVerdict[], given: string, expected: string, nearTerm: string): CheckResult {
  if (verdicts.every((v) => v === 'right')) return { correct: true, given, expected }
  const worst = SEVERITY.find((v) => verdicts.includes(v))!
  if (worst === 'blank') return wrong(ex, given, expected, 'incomplete', 'Falta rellenar alguna casilla.')
  if (worst === 'near') return wrong(ex, given, expected, 'sci-spelling', `¡Casi! Se escribe «${nearTerm}»`)
  return wrong(ex, given, expected, ERROR_OF[worst])
}

const listOf = (values: readonly (number | null)[] | undefined, texts: readonly string[]) =>
  (values ?? []).map((v) => (v === null ? '—' : texts[v] ?? '—'))

export function checkScience(ex: ScienceExercise, answer: Answer): CheckResult {
  switch (ex.kind) {
    case 'sci-label': {
      const facts = answer.type === 'facts' ? answer.facts : []
      const given = ex.answer.map((_, i) => facts[i] ?? '')
      const verdicts = ex.answer.map((term, i) => judgeTerm(ex.topic, given[i], term))
      const nearAt = verdicts.indexOf('near')
      return termsResult(ex, verdicts, given.map((t) => t.trim() || '—').join(', '), ex.answer.join(', '), ex.answer[nearAt])
    }
    case 'sci-order': {
      const values = answer.type === 'numbers' ? answer.values : []
      const expected = ex.answer.map((i) => ex.cards[i]).join(' → ')
      const given = listOf(values, ex.cards).join(' → ')
      if (values.length !== ex.answer.length || values.some((v) => v === null)) return wrong(ex, given, expected, 'incomplete', 'Faltan tarjetas por poner.')
      return ex.answer.every((c, i) => values[i] === c) ? { correct: true, given, expected } : wrong(ex, given, expected, 'sci-order')
    }
    case 'sci-match': {
      const values = answer.type === 'numbers' ? answer.values : []
      const pairs = (rights: readonly (number | null)[]) => ex.left.map((l, i) => `${l} → ${rights[i] === null || rights[i] === undefined ? '—' : ex.right[rights[i]!]}`).join(', ')
      const expected = pairs(ex.answer)
      const given = pairs(values)
      if (values.length !== ex.left.length || values.some((v) => v === null)) return wrong(ex, given, expected, 'incomplete', 'Faltan parejas por unir.')
      return ex.answer.every((r, i) => values[i] === r) ? { correct: true, given, expected } : wrong(ex, given, expected, 'sci-confusion')
    }
    case 'sci-choice': {
      const index = answer.type === 'choice' ? answer.index : null
      const expected = ex.options[ex.answer]
      if (index === null || index === undefined) return wrong(ex, '', expected, 'incomplete', 'Toca una respuesta.')
      return index === ex.answer ? { correct: true, given: expected, expected } : wrong(ex, ex.options[index] ?? '', expected, 'sci-confusion')
    }
    case 'sci-complete': {
      let given: string
      if (answer.type === 'choice') {
        given = answer.index === null || answer.index === undefined ? '' : ex.options?.[answer.index] ?? ''
      } else given = answer.type === 'text' ? (answer.value ?? '').trim() : ''
      const chose = answer.type === 'choice'
      const verdict = judgeTerm(ex.topic, given, ex.answer, ex.alts)
      if (verdict === 'right') return { correct: true, given, expected: ex.answer }
      // A term picked from the options is never a spelling slip, whatever its letters.
      const v: TermVerdict = chose && verdict !== 'blank' ? 'confusion' : verdict
      return termsResult(ex, [v], given, ex.answer, ex.answer)
    }
  }
}

// ---------------------------------------------------------------- hints (three levels, never the answer)

const hint = (level: Hint['level'], text: string, params?: Hint['params']): Hint => ({ level, text, visual: 'none', ...(params ? { params } : {}) })

/** The terms that are the answer of the exercise (for the check that no hint gives them away). */
const answerTerms = (ex: ScienceExercise): string[] => {
  switch (ex.kind) {
    case 'sci-label': return ex.answer
    case 'sci-complete': return [ex.answer, ...ex.alts]
    case 'sci-choice': return [ex.options[ex.answer]]
    default: return []
  }
}
const gives = (text: string, terms: string[]) => {
  const t = normalizeScienceText(text)
  return terms.some((a) => new RegExp(`\\b${normalizeScienceText(a).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(t))
}

export function hintsScience(ex: ScienceExercise): Hint[] {
  const terms = answerTerms(ex)
  const story = ex.hint && !gives(ex.hint, terms) ? ex.hint : STORY_HINT[ex.topic]
  // An ordering gives away nothing of the sequence: the bank's hint must not name a card, there is no rhyme and no zone.
  if (ex.kind === 'sci-order') {
    return [hint(1, ex.hint && !gives(ex.hint, ex.cards) ? ex.hint : STORY_HINT[ex.topic]), hint(2, ORDER_HINT[ex.topic]), hint(3, ORDER_LAST_HINT)]
  }
  return [
    hint(1, story),
    hint(2, gives(SCIENCE_MNEMONIC[ex.topic], terms) ? READ_AGAIN_HINT : SCIENCE_MNEMONIC[ex.topic]),
    ex.focus ? hint(3, ZONE_HINT, { focus: ex.focus }) : hint(3, ex.kind === 'sci-label' ? DRAWING_HINT : READ_AGAIN_HINT),
  ]
}

// ---------------------------------------------------------------- statement

export function statementScience(ex: ScienceExercise): string {
  switch (ex.kind) {
    case 'sci-label': return ex.bank ? 'Toca un nombre y después su hueco en el dibujo.' : 'Toca un hueco del dibujo y escribe su nombre.'
    case 'sci-order': return ex.prompt
    case 'sci-match': return 'Toca una cosa y después su pareja.'
    case 'sci-choice': return ex.question
    case 'sci-complete': return `Completa la frase: ${ex.sentence}`
  }
}

