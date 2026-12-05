/* Ciencias: los temas como datos (src/content/ciencias/model.ts). Al importarse, registra el banco de cada tema en el motor
   (`registerScienceBank`): el motor no importa `src/content`. */
import { registerScienceBank } from '@/engine/ciencias/bank'
import { AGUA } from './agua'
import { ATMOSFERA } from './atmosfera'
import type { ScienceTopicDef } from './model'

export { asLabel, termLabels } from './model'
export type { ScienceTerm, ScienceTopicDef } from './model'

/** Every topic of Ciencias, in teaching order. */
export const SCIENCE_TOPICS: ScienceTopicDef[] = [AGUA, ATMOSFERA]

for (const t of SCIENCE_TOPICS) registerScienceBank(t.topic, t.bank)

/** A topic by its id ('cie-agua') or by its short topic ('agua'). */
export function scienceTopic(id: string): ScienceTopicDef | undefined {
  return SCIENCE_TOPICS.find((t) => t.id === id || t.topic === id)
}
