/* Ciencias en la casa de la niña (puro): los cuatro pasos de cada tema, cuáles están hechos, abiertos o cerrados y cuál
   toca ahora. Las banderas llevan el tema corto (`cie:agua:cuento`); las rutas, el id del temario (`cie-agua`). */
import { availableTopics, CIENCIAS_SYLLABUS, teachingOrder } from '@/content/syllabus'
import { scienceDueSkills, scienceTopicOf } from '@/engine'
import { scienceTopic } from '@/content/ciencias'
import type { MasteryMap, ProgressState, ScienceTopic } from '@/types'

export type ScienceStep = 'cuento' | 'juegos' | 'contado' | 'examen'
export type StepState = 'hecho' | 'abierto' | 'cerrado'

/** The steps of a topic, in the order the child does them. */
export const SCIENCE_STEPS: ScienceStep[] = ['cuento', 'juegos', 'contado', 'examen']

/** What the child reads on each step. */
export const STEP_NAME: Record<ScienceStep, string> = { cuento: 'Cuento', juegos: 'Juegos', contado: 'Cuéntalo', examen: 'Examen' }

/** The step that must be done first, said short, under a closed one. */
export const STEP_NEEDS: Record<ScienceStep, ScienceStep | null> = { cuento: null, juegos: 'cuento', contado: 'cuento', examen: 'juegos' }
export const STEP_NEEDS_TEXT: Record<ScienceStep, string> = {
  cuento: '', juegos: 'Primero, el cuento', contado: 'Primero, el cuento', examen: 'Primero, los juegos',
}

/** The route of each step of a topic (`cie-agua`). */
const STEP_ROUTE: Record<ScienceStep, string> = { cuento: 'cuento', juegos: 'juegos', contado: 'cuentalo', examen: 'examen' }
export const stepRoute = (topicId: string, step: ScienceStep): string => `/play/ciencias/${topicId}/${STEP_ROUTE[step]}`

export const stepFlag = (topic: ScienceTopic, step: ScienceStep): string => `cie:${topic}:${step}`

/** Done = its flag; the story is always open, the games and «Cuéntalo» open with the story, the exam with the games. */
export function stepsState(progress: ProgressState, topic: ScienceTopic): Record<ScienceStep, StepState> {
  const done = (step: ScienceStep) => !!progress.flags?.[stepFlag(topic, step)]
  const state = (step: ScienceStep): StepState => {
    if (done(step)) return 'hecho'
    const need = STEP_NEEDS[step]
    return need === null || done(need) ? 'abierto' : 'cerrado'
  }
  return { cuento: state('cuento'), juegos: state('juegos'), contado: state('contado'), examen: state('examen') }
}

/** The topics the child can work on now: available in the temario and with its content. */
export function scienceShelf(): { id: string; topic: ScienceTopic; name: string }[] {
  return availableTopics(CIENCIAS_SYLLABUS).flatMap((t) => {
    const topic = scienceTopicOf(t.id)
    return topic && scienceTopic(t.id) ? [{ id: t.id, topic, name: t.name }] : []
  })
}

const STEP_TITLE: Record<ScienceStep, string> = {
  cuento: 'El cuento', juegos: 'Los juegos', contado: 'Cuéntalo con tus palabras', examen: 'El examen de prueba',
}

/** What «Hoy» opens in Ciencias: the first open step not done of the first topic with something left; with everything done,
    the review when something is due, otherwise the shelf. */
export function nextScienceStep(progress: ProgressState, mastery: MasteryMap, now: Date): { to: string; title: string } {
  for (const t of teachingOrder(CIENCIAS_SYLLABUS)) {
    const topic = scienceTopicOf(t.id)
    if (!topic || t.status !== 'disponible' || !scienceTopic(t.id)) continue
    const state = stepsState(progress, topic)
    const step = SCIENCE_STEPS.find((s) => state[s] === 'abierto')
    if (step) return { to: stepRoute(t.id, step), title: `${STEP_TITLE[step]}: ${t.name}` }
  }
  if (scienceDueSkills(mastery, now).length > 0) return { to: '/play/ciencias/repaso', title: 'Repasar Ciencias' }
  return { to: '/play/ciencias', title: 'Mis temas de Ciencias' }
}
