/* Temario de Ciencias (docs/superpowers/specs/2026-12-05-ciencias-atmosfera-agua-design.md §6): un bloque, «La Tierra», con dos
   temas, el ciclo del agua y las capas de la atmósfera. Es el mismo para todos los cursos. Cada destreza es `cie:<tema>:<idea>`
   (src/engine/skills.ts; sus textos, en src/engine/ciencias/skills.ts). La atmósfera queda pendiente hasta la Tarea 11. */
import { SCIENCE_SKILLS } from '@/engine/skills'
import type { Syllabus, SyllabusBlock, SyllabusStage } from './model'
import { withStageTerms } from './helpers'

const skillsOf = (topic: 'agua' | 'atm') => SCIENCE_SKILLS.filter((s) => s.startsWith(`cie:${topic}:`))

const BLOCKS: SyllabusBlock[] = [
  {
    id: 'cie-tierra',
    name: 'La Tierra',
    topics: [
      {
        id: 'cie-agua',
        name: 'El ciclo del agua',
        skills: skillsOf('agua'),
        status: 'disponible',
        rungs: {
          concreto: 'Un vaso con agua al sol y una bolsa cerrada con gotitas: el agua sube y baja',
          dibujo: 'Un dibujo del ciclo con el mar, las nubes y la lluvia, y flechas entre los pasos',
          numeros: 'Los cuatro pasos con su nombre: evaporación, condensación, precipitación y recogida',
          uso: 'Contar qué le pasa a una gota en su viaje y por qué el agua no se gasta',
        },
      },
      {
        id: 'cie-atm',
        name: 'Las capas de la atmósfera',
        skills: skillsOf('atm'),
        status: 'pendiente',
        pendingNote: 'Las actividades de las capas de la atmósfera llegan en una versión posterior.',
        rungs: {
          concreto: 'Una torre de cinco capas de colores, de abajo arriba',
          dibujo: 'La atmósfera dibujada en capas, con lo que hay en cada una',
          numeros: 'Los cinco nombres en orden: troposfera, estratosfera, mesosfera, termosfera, exosfera',
          uso: 'Decir en qué capa está una nube, un avión o una estrella fugaz',
        },
      },
    ],
  },
]

/** Teaching order: one stage per topic, both in the first term, water first. */
export const CIENCIAS_STAGES: SyllabusStage[] = [
  { id: 'etapa-1', term: 1, topics: ['cie-agua'] },
  { id: 'etapa-2', term: 1, topics: ['cie-atm'] },
]

export const CIENCIAS_SYLLABUS: Syllabus = withStageTerms({
  id: 'ciencias-4',
  course: 4,
  blocks: BLOCKS,
  stages: CIENCIAS_STAGES,
})
