/* Ciencias en el informe del adulto (puro: sin React ni I/O). Por cada tema disponible del temario: los pasos hechos
   (banderas con el tema corto, `cie:agua:cuento`), cada idea con su nivel, las confusiones más repetidas del último mes,
   las notas del examen de prueba (sesiones con `summary.exam`, que lleva el id del tema, `cie-agua`, y que solo se escribe al
   terminar el examen entero) y una sugerencia
   para casa. Los minutos son los de la última semana. */
import type { AttemptRecord, ISODate, MasteryMap, ProgressState, SessionRecord, SkillKey } from '@/types'
import { availableTopics, CIENCIAS_SYLLABUS, skillLevel, type SkillLevel } from '@/content/syllabus'
import { describeSkill } from '../describe'
import { SCIENCE_SKILLS } from '../skills'
import { termsOf } from './exercises'
import { normalizeScienceText } from './text'
import { minutesOfSubject } from '../subjects'
import { examMark } from './exam'
import { SCIENCE_SKILL_TEXT, SCIENCE_STEPS, scienceTopicOf, stepFlag, type ScienceStep } from './skills'
import type { ScienceTopic } from '../skills'

const DAY_MS = 24 * 60 * 60 * 1000
const CONFUSION_DAYS = 30
const MINUTES_DAYS = 7

export interface ScienceTopicReport {
  topicId: string
  title: string
  steps: Record<ScienceStep, boolean>
  /** Every idea of the topic with how well it is known: the ones that fail most first, then the ones still being learnt. */
  ideas: { skill: SkillKey; text: string; level: SkillLevel; /** Wrong answers in the last 30 days. */ misses: number }[]
  /** Terms of the topic (a step, a layer) taken for another in the last 30 days (sci-confusion), most frequent first. True or false, sentences, pairs and lists are left out. */
  confusions: { given: string; expected: string; times: number }[]
  /** The exam of the topic, newest first. */
  exams: { at: ISODate; mark: number }[]
  /** Exams with 9 or more (flags `cie:<topic>:sobresaliente` / `:dominado`, up to 2) and whether that masters the topic. */
  excellent: number
  mastered: boolean
}

/** The names of the steps or layers of a topic that the corrector knows (`termsOf`): the only terms worth saying «confunde X con Y» about. */
function keyTerms(topic: ScienceTopic): Set<string> {
  const known = termsOf(topic)
  const names = SCIENCE_SKILLS.filter((k) => k.startsWith(`cie:${topic}:`) && !/:(orden|ideas)$/.test(k)).map((k) => normalizeScienceText(SCIENCE_SKILL_TEXT[k].short))
  return new Set(names.filter((n) => known.has(n)))
}

const LEVEL_ORDER: Record<SkillLevel, number> = { learning: 0, unseen: 1, known: 2, memorised: 3 }

export function scienceReport(input: {
  progress: ProgressState; mastery: MasteryMap; attempts: readonly AttemptRecord[]; sessions: readonly SessionRecord[]; now: Date
}): { topics: ScienceTopicReport[]; minutes: number } {
  const { progress, mastery, attempts, sessions, now } = input
  const t = now.getTime()
  const topics = availableTopics(CIENCIAS_SYLLABUS).flatMap((syllabusTopic): ScienceTopicReport[] => {
    const topic = scienceTopicOf(syllabusTopic.id)
    if (!topic) return []
    const prefix = `cie:${topic}:`

    const terms = keyTerms(topic)
    const misses = new Map<SkillKey, number>()
    const counted = new Map<string, { given: string; expected: string; times: number }>()
    for (const a of attempts) {
      if (a.correct || a.graded === false || !a.skill.startsWith(prefix)) continue
      const at = Date.parse(a.createdAt)
      if (!(at >= t - CONFUSION_DAYS * DAY_MS && at <= t)) continue
      misses.set(a.skill, (misses.get(a.skill) ?? 0) + 1)
      if (a.errorType !== 'sci-confusion' || !terms.has(normalizeScienceText(a.given)) || !terms.has(normalizeScienceText(a.expected))) continue
      const key = `${a.given}\u0000${a.expected}`
      const c = counted.get(key) ?? { given: a.given, expected: a.expected, times: 0 }
      c.times += 1
      counted.set(key, c)
    }

    const exams = sessions
      .filter((s) => s.summary?.subject === 'science' && s.summary.exam === syllabusTopic.id)
      .sort((x, y) => (x.startedAt < y.startedAt ? 1 : x.startedAt > y.startedAt ? -1 : 0))
      .map((s) => ({ at: s.startedAt, mark: examMark(Array.from({ length: s.summary!.attempts }, (_, i) => ({ correct: i < s.summary!.correct }))) }))

    const ideas = SCIENCE_SKILLS.filter((skill) => skill.startsWith(prefix))
      .map((skill) => ({ skill, text: describeSkill(skill), level: skillLevel(mastery[skill]?.box), misses: misses.get(skill) ?? 0 }))
      .sort((x, y) => y.misses - x.misses || LEVEL_ORDER[x.level] - LEVEL_ORDER[y.level])

    return [{
      topicId: syllabusTopic.id,
      title: syllabusTopic.name,
      steps: Object.fromEntries(SCIENCE_STEPS.map((step) => [step, !!progress.flags?.[stepFlag(topic, step)]])) as Record<ScienceStep, boolean>,
      ideas,
      confusions: [...counted.values()].sort((x, y) => y.times - x.times),
      exams,
      excellent: progress.flags?.[`${prefix}dominado`] ? 2 : progress.flags?.[`${prefix}sobresaliente`] ? 1 : 0,
      mastered: !!progress.flags?.[`${prefix}dominado`],
    }]
  })
  const week = sessions.filter((s) => Date.parse(s.startedAt) >= t - MINUTES_DAYS * DAY_MS)
  return { topics, minutes: minutesOfSubject(week, 'science') }
}

/** One short suggestion for home, in this order: a confusion to talk through, the next step not done, the ideas still
    being learnt, a low exam mark, a topic not mastered yet (more exams), and otherwise a way to keep it fresh. */
export function scienceAdvice(topic: ScienceTopicReport): string {
  const confusion = topic.confusions[0]
  if (confusion) {
    return `Pídele que te explique la diferencia entre «${confusion.given}» y «${confusion.expected}», mirando el dibujo del tema.`
  }
  if (!topic.steps.cuento) return 'Que empiece por el cuento del tema: es corto y se lee con calma. Sentaos juntos si quiere.'
  if (!topic.steps.juegos) return 'Después del cuento, los juegos le ayudan a fijar los nombres. Con un ratito al día basta.'
  if (!topic.steps.examen) return 'Cuando se sienta con ganas, que haga el examen de prueba: es para saber qué repasar, no para sacar nota.'
  const last = topic.exams[0]
  const learning = topic.ideas.filter((i) => i.level === 'learning')
  if (learning.length > 0 || (last && last.mark < 7)) {
    return 'Que te cuente el tema como si fuera la maestra, y repasad juntos la idea que más le cuesta.'
  }
  if (!topic.mastered) {
    return `Que repita el examen de prueba (cada vez salen preguntas nuevas) hasta sacar 9 o más en dos: así sabréis que lo domina.${topic.excellent === 1 ? ' Ya lleva uno.' : ''}`
  }
  return 'Domina el tema. Para que no se le olvide, de vez en cuando pídele que te cuente el tema con sus palabras.'
}
