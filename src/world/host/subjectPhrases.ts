/* Lumi's and the companion's phrases, chosen for the subject of the exercise. The bank (src/content/phrases.ts) was
   written for the times tables: «¿Qué truco podemos usar?», «Mira bien cada número», «En cada casa solo cabe una cifra».
   Out of Maths those phrases are left out. Which ones are maths-only is decided by their words (MATH_ONLY), not by
   their place in the bank, so a phrase added or moved there is sorted the same way. */
import { ERROR_PHRASES, PHRASES, pickPhraseFor } from '@/content'
import { subjectOfSkill } from '@/engine/subjects'
import type { ErrorType, ReactionKind, SkillKey, SubjectId, TemplateString } from '@/types'

/** Words that only make sense in a Maths exercise: tricks, the mirror, numbers, digits, columns («casa»), the borrowing
    neighbour, the carry, a written sum («esa cuenta»), the division words and the four operations. A Lengua «signo»
    (punctuation) is not one of them. */
const MATH_ONLY = new RegExp(
  String.raw`(?<![\p{L}])(?:trucos?|espejo|n[úu]meros?|cifras?|tablas?|casas?|vecinas?|llevadas?|mochila|divisor|cociente|dividendo|resto|` +
  String.raw`(?:la|esa|una|tu|las|esas|tus) cuentas?|sumar|restar|multiplicar|repartir|suma|resta|multiplicación|división)(?![\p{L}])`,
  'iu',
)

/** Whether a phrase only fits a Maths exercise. */
export function isMathOnlyPhrase(phrase: string): boolean {
  return MATH_ONLY.test(phrase)
}

/** The subject of an exercise, from its skill key (`lng:…` Lengua, `eng:…` Inglés, `cie:…` Ciencias, the rest Maths). */
export function subjectOfExercise(exercise: { skill: SkillKey }): SubjectId {
  return subjectOfSkill(exercise.skill)
}

const pickFrom = (list: readonly TemplateString[], rng: () => number): TemplateString => {
  const r = rng()
  const i = Math.min(list.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * list.length)))
  return list[i]
}

/** pickPhraseFor, knowing the subject: in Maths (or when the subject is not known) it is pickPhraseFor itself; in any
    other subject a phrase about tricks, numbers or columns is never picked. */
export function pickPhraseForSubject(
  speaker: 'companion' | 'lumi', kind: ReactionKind, rng: () => number, errorType: ErrorType | undefined, subject: SubjectId | undefined,
): TemplateString {
  if (!subject || subject === 'math') return pickPhraseFor(speaker, kind, rng, errorType)
  const fits = (p: TemplateString) => !isMathOnlyPhrase(p) && (speaker === 'lumi' || !p.includes('{pet}'))
  const specific = errorType && (kind === 'wrong' || kind === 'hint' || kind === 'encourage') ? (ERROR_PHRASES[errorType] ?? []).filter(fits) : []
  if (specific.length) return pickFrom(specific, rng)
  const general = (PHRASES[kind] ?? PHRASES.encourage).filter(fits)
  if (general.length) return pickFrom(general, rng)
  const fallback = PHRASES.encourage.filter(fits)
  return pickFrom(fallback.length ? fallback : PHRASES.encourage, rng)
}
