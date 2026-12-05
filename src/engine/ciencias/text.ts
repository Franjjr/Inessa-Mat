/* Texto de las respuestas de Ciencias: normalización de lo que escribe la niña y las frases fijas de las pistas. */
import type { ScienceTopic } from '@/types'

/** Lower case, without accents, without spaces at the ends (nor doubled) and without a leading article «la»/«el». */
export function normalizeScienceText(s: string): string {
  return s
    .normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().trim().replace(/\s+/g, ' ')
    .replace(/^(la|el) /, '')
}

/** Hint of level 1 when the question brings none. */
export const STORY_HINT = 'Acuérdate del cuento de Gotita.'

/** Hint of level 2: the rhyme of each topic. It names no term, so it never gives an answer away. */
export const SCIENCE_MNEMONIC: Record<ScienceTopic, string> = {
  agua: 'Gotita sube con el Sol, se enfría arriba, vuelve a caer y siempre regresa a empezar.',
  atm: 'Cuenta las capas desde el suelo donde vivimos, hacia arriba, hasta llegar al espacio.',
}

/** Hint of level 3 when the question points at a zone of the drawing, and when it does not. */
export const ZONE_HINT = 'Mira la zona que brilla en el dibujo.'
export const DRAWING_HINT = 'Mira bien el dibujo y vuelve a leer la pregunta.'
