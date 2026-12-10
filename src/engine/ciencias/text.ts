/* Texto de las respuestas de Ciencias: normalización de lo que escribe la niña y las frases fijas de las pistas. */
import type { ScienceTopic } from '@/types'

/** Lower case, without accents, without spaces at the ends (nor doubled) and without a leading article («la», «los», «una»…). */
export function normalizeScienceText(s: string): string {
  return s
    // Accents go, but the tilde of the ñ stays («montana» is not «montaña»).
    .normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]|(?<![nN])\u0303/gu, '').normalize('NFC')
    .replace(/^[\s.,;:!?¡¿]+|[\s.,;:!?¡¿]+$/g, '')
    .toLowerCase().replace(/\s+/g, ' ')
    .replace(/^(el|la|los|las|un|una|unos|unas) /, '')
}

/** Hint of level 1 when the question brings none: the story of each topic. */
export const STORY_HINT: Record<ScienceTopic, string> = {
  agua: 'Acuérdate del cuento de Gotita.',
  atm: 'Acuérdate del cuento del ascensor del cielo.',
}

/** Hint of level 2: the rhyme of each topic. It names no term, so it never gives an answer away. */
export const SCIENCE_MNEMONIC: Record<ScienceTopic, string> = {
  agua: 'Gotita sube con el calorcito, se enfría arriba, vuelve a caer y siempre regresa a empezar.',
  atm: 'Cuenta las capas desde el suelo donde vivimos, hacia arriba, hasta llegar al espacio.',
}

/** Hint of level 2 of an ordering: it helps without putting any step in place (the rhyme of the topic would tell the order). */
export const ORDER_HINT: Record<ScienceTopic, string> = {
  agua: 'Piensa: ¿qué tiene que pasar primero para que haya nubes?',
  atm: 'Empieza por la capa donde vives tú.',
}
/** Hint of level 3 of an ordering: no zone is pointed at, because the first one would be the first step. */
export const ORDER_LAST_HINT = 'Pon primero la tarjeta que tengas más clara y ve colocando las demás a su alrededor.'

/** Hint of level 3 when the question points at a zone of the drawing (the view then lights it up), when it does not but
    the drawing is on screen (sci-label), and when there is no drawing to look at. */
export const ZONE_HINT = 'Mira la zona que brilla en el dibujo.'
export const DRAWING_HINT = 'Mira bien el dibujo y vuelve a leer la pregunta.'
export const READ_AGAIN_HINT = 'Vuelve a leerlo despacio, palabra por palabra, y piensa en el cuento.'
