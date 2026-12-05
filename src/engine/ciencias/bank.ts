/* El banco de preguntas de Ciencias: cada entrada es un ejercicio ya hecho (sin `id`) con su `qid`, agrupado por destreza
   (`cie:<tema>:<idea>`). El motor no importa `src/content`: el contenido registra su banco con `registerScienceBank`
   (src/content/ciencias/index.ts) y el motor lo lee con `scienceBank`. */
import type { ScienceExercise, ScienceTopic, SkillKey } from '@/types'

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

/** A question of the bank: an exercise without `id` (it is `<skill>#<qid>`) nor `difficulty` (it is the rung). */
export type ScienceQuestion = DistributiveOmit<ScienceExercise, 'id' | 'difficulty'> & { qid: string }
export type ScienceBank = Record<SkillKey, ScienceQuestion[]>

let registered: ScienceBank = {}

/** Registers the questions of one topic, replacing the ones it had (an empty bank clears the topic). Every key must be a skill of it. */
export function registerScienceBank(topic: ScienceTopic, bank: ScienceBank): void {
  const prefix = `cie:${topic}:`
  for (const skill of Object.keys(bank)) {
    if (!skill.startsWith(prefix)) throw new Error(`ciencias: '${skill}' is not a skill of the topic '${topic}'`)
  }
  registered = {
    ...Object.fromEntries(Object.entries(registered).filter(([skill]) => !skill.startsWith(prefix))),
    ...bank,
  }
}

/** Every registered question by skill. */
export function scienceBank(): ScienceBank {
  return registered
}
