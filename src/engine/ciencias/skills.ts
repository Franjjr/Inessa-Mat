/* Textos de las destrezas de Ciencias (`cie:<tema>:<idea>`, src/engine/skills.ts). Viven en el motor porque el motor no importa
   `src/content`: el temario (src/content/syllabus/ciencias.ts) y los informes los leen de aquí. `short` es el nombre corto
   (frases que enumeran destrezas) y `long` la descripción para el adulto. */
import type { ScienceTopic } from '../skills'

export const SCIENCE_SKILL_TEXT: Record<string, { short: string; long: string }> = {
  'cie:agua:orden': { short: 'Orden de los pasos', long: 'El orden de los pasos del ciclo del agua' },
  'cie:agua:evaporacion': { short: 'Evaporación', long: 'Evaporación: el agua líquida sube como vapor cuando el Sol la calienta' },
  'cie:agua:condensacion': { short: 'Condensación', long: 'Condensación: el vapor se enfría arriba y forma gotitas y nubes' },
  'cie:agua:precipitacion': { short: 'Precipitación', long: 'Precipitación: el agua cae de las nubes como lluvia, nieve o granizo' },
  'cie:agua:recogida': { short: 'Recogida', long: 'Recogida: el agua llega a ríos, mares y suelo, y el ciclo vuelve a empezar' },
  'cie:agua:ideas': { short: 'Ideas del ciclo', long: 'Ideas del ciclo del agua: el Sol lo mueve, es un ciclo, el agua cambia de estado y no se gasta' },
  'cie:atm:orden': { short: 'Orden de las capas', long: 'El orden de las capas de la atmósfera, de abajo arriba' },
  'cie:atm:troposfera': { short: 'Troposfera', long: 'Troposfera: la capa de abajo, donde vivimos, hay nubes y cambia el tiempo' },
  'cie:atm:estratosfera': { short: 'Estratosfera', long: 'Estratosfera: la segunda capa, donde está la capa de ozono' },
  'cie:atm:mesosfera': { short: 'Mesosfera', long: 'Mesosfera: la tercera capa, donde se queman las estrellas fugaces' },
  'cie:atm:termosfera': { short: 'Termosfera', long: 'Termosfera: la cuarta capa, muy caliente, donde brillan las auroras' },
  'cie:atm:exosfera': { short: 'Exosfera', long: 'Exosfera: la capa más alta, que se funde poco a poco con el espacio' },
  'cie:atm:ideas': { short: 'Ideas de la atmósfera', long: 'Ideas de la atmósfera: qué es y para qué sirve (el aire que respiramos, nos protege y nos abriga)' },
}

/** The short topic of a syllabus topic id: 'cie-agua' → 'agua', 'cie-atm' → 'atm'; any other id has none. */
export function scienceTopicOf(topicId: string): ScienceTopic | null {
  return topicId === 'cie-agua' ? 'agua' : topicId === 'cie-atm' ? 'atm' : null
}

/** The four steps of a topic, in the order the child does them (the flags `cie:<tema>:<paso>` mark them done). */
export type ScienceStep = 'cuento' | 'juegos' | 'contado' | 'examen'
export const SCIENCE_STEPS: ScienceStep[] = ['cuento', 'juegos', 'contado', 'examen']
export const stepFlag = (topic: ScienceTopic, step: ScienceStep): string => `cie:${topic}:${step}`
