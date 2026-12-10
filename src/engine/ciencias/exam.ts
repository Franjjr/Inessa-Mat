/* Ciencias: el examen de prueba de un tema. Puro: sin React ni I/O.
   Diez preguntas del banco registrado: al menos una de cada destreza del tema, un «poner nombre» escrito (sin banco de
   palabras) y un «ordenar», todas en el escalón 2 o 3 y con los tipos (`kind`) lo más variados que dé el banco.
   La nota es sobre 10, con un decimal; «No lo sé» cuenta como fallo. Se puede repetir sin límite: «Otro examen» pasa las
   preguntas del anterior (`avoid`) y salen otras mientras el banco las tenga. El tema queda dominado con un 9 o más en
   dos exámenes (banderas `cie:<tema>:sobresaliente` y `cie:<tema>:dominado`, que se suman entre dispositivos). */
import type { Rng, ScienceExercise, SkillKey } from '@/types'
import { pick, shuffle } from '../rng'
import { SCIENCE_SKILLS } from '../skills'
import { scienceBank, type ScienceQuestion } from './bank'
import { buildScience } from './exercises'
import { scienceTopicOf } from './skills'

export const EXAM_LENGTH = 10
/** The exam asks from this rung up (the lower one only when a skill has nothing above). */
const EXAM_MIN_RUNG = 2

/** The reward key of the exam: once a day per topic (`sesion-ciencias-examen:agua:2026-12-05`). */
export function examRewardKey(now: Date, topicId: string): string {
  return `sesion-ciencias-examen:${scienceTopicOf(topicId) ?? topicId}:${now.toISOString().slice(0, 10)}`
}

/** A mark from this one up is a «sobresaliente»; two of them master the topic. */
export const EXAM_EXCELLENT = 9

/** The flags a finished exam adds: a first 9 or more puts `cie:<topic>:sobresaliente`, the next one `cie:<topic>:dominado`. */
export function examMasteryFlags(flags: Readonly<Record<string, boolean>> | undefined, topic: string, mark: number): Record<string, boolean> {
  if (mark < EXAM_EXCELLENT) return {}
  return flags?.[`cie:${topic}:sobresaliente`] ? { [`cie:${topic}:dominado`]: true } : { [`cie:${topic}:sobresaliente`]: true }
}

/** The stars of a mark: 1 from 5, 2 from 7, 3 from 9. */
export function examStars(mark: number): number {
  return mark >= 9 ? 3 : mark >= 7 ? 2 : mark >= 5 ? 1 : 0
}

/** The mark out of 10 with one decimal (7.5); an empty exam is 0. */
export function examMark(results: readonly { correct: boolean }[]): number {
  if (results.length === 0) return 0
  return Math.round((results.filter((r) => r.correct).length / results.length) * 100) / 10
}

/** The mark as people read it: «7» when whole, «7,5» otherwise (the child's final screen and the adult report). */
export const markText = (mark: number): string => (Number.isInteger(mark) ? String(mark) : String(mark).replace('.', ','))

/** The failed skills of the exam, once each, in the order of the skill list. */
export function examToReview(exs: readonly { skill: SkillKey }[], results: readonly { correct: boolean }[]): SkillKey[] {
  const failed = new Set(exs.filter((_, i) => !results[i]?.correct).map((e) => e.skill))
  return SCIENCE_SKILLS.filter((s) => failed.has(s))
}

/** The exam of a topic: [] when the topic is unknown or has no questions yet. `avoid`: the ids of the questions of the last
    exam (`<skill>#<qid>`), asked again only when the bank has nothing else. */
export function buildScienceExam(topicId: string, rng: Rng, avoid: ReadonlySet<string> = new Set()): ScienceExercise[] {
  const short = scienceTopicOf(topicId)
  if (!short) return []
  const bank = scienceBank()
  const skills = SCIENCE_SKILLS.filter((s) => s.startsWith(`cie:${short}:`) && (bank[s]?.length ?? 0) > 0)
  if (skills.length === 0) return []

  const exs: ScienceExercise[] = []
  const used = new Set<string>() // `${skill}#${qid}`
  const kindCount = new Map<string, number>()
  /** Two sentences of one skill with the same word to fill: the one with options would show the answer of the written one. */
  const twin = (skill: SkillKey, q: ScienceQuestion) =>
    q.kind === 'sci-complete' && exs.some((e) => e.skill === skill && e.kind === 'sci-complete' && e.answer === q.answer)

  /** The questions of the skill not asked yet that pass `want`: new ones (not in `avoid`) first, then from the exam rungs when
      there are any. */
  const candidates = (skill: SkillKey, want: (q: ScienceQuestion) => boolean = () => true) => {
    const free = (bank[skill] ?? []).filter((q) => !used.has(`${skill}#${q.qid}`) && !twin(skill, q) && want(q))
    const isNew = (q: ScienceQuestion) => !avoid.has(`${skill}#${q.qid}`)
    const high = (q: ScienceQuestion) => q.rung >= EXAM_MIN_RUNG
    for (const tier of [(q: ScienceQuestion) => isNew(q) && high(q), high, isNew]) {
      const pool = free.filter(tier)
      if (pool.length) return pool
    }
    return free
  }
  /** Asks one question of the skill: of the least used kind among the candidates. False when there is none. */
  const take = (skill: SkillKey, want?: (q: ScienceQuestion) => boolean): boolean => {
    const pool = candidates(skill, want)
    if (pool.length === 0) return false
    const least = Math.min(...pool.map((q) => kindCount.get(q.kind) ?? 0))
    const q = pick(rng, pool.filter((r) => (kindCount.get(r.kind) ?? 0) === least))
    // Every other question of the skill is avoided, so the builder gives exactly this one.
    const avoid = (bank[skill] ?? []).filter((r) => r.qid !== q.qid).map((r) => r.qid)
    const ex = buildScience(q.kind, skill, rng, { rung: q.rung, avoid })
    used.add(`${skill}#${q.qid}`)
    kindCount.set(ex.kind, (kindCount.get(ex.kind) ?? 0) + 1)
    exs.push(ex)
    return true
  }
  const covered = (skill: SkillKey) => exs.some((e) => e.skill === skill)

  // The two compulsory kinds first, each from the first skill (shuffled) that has one.
  const order = shuffle(rng, skills)
  const written = (q: ScienceQuestion) => q.kind === 'sci-label' && q.bank === null
  const ordering = (q: ScienceQuestion) => q.kind === 'sci-order'
  // A new one (not in the last exam) from any skill before an old one.
  const fresh = (skill: SkillKey, want: (q: ScienceQuestion) => boolean) => (q: ScienceQuestion) => want(q) && !avoid.has(`${skill}#${q.qid}`)
  for (const want of [written, ordering]) {
    const free = order.filter((s) => !covered(s))
    if (!free.some((skill) => take(skill, fresh(skill, want)))) free.some((skill) => take(skill, want))
  }
  // Every skill at least once, then the rest round-robin until ten.
  for (const skill of order) if (!covered(skill)) take(skill)
  for (let k = 0, stuck = 0; exs.length < EXAM_LENGTH && stuck < order.length; k++) {
    stuck = take(order[k % order.length]) ? 0 : stuck + 1
  }
  return shuffle(rng, exs)
}
