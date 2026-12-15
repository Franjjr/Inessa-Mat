import { describe, expect, it } from 'vitest'
import { ERROR_PHRASES, PHRASES, pickPhraseFor } from '@/content'
import type { ReactionKind } from '@/types'
import { isMathOnlyPhrase, pickPhraseForSubject } from './subjectPhrases'

const seq = (v: number) => () => v
const KINDS = Object.keys(PHRASES) as ReactionKind[]

describe('las frases de Lumi según la asignatura', () => {
  it('reconoce las frases que solo valen para Matemáticas', () => {
    expect(isMathOnlyPhrase('¡Qué bien has usado el truco!')).toBe(true)
    expect(isMathOnlyPhrase('¡Por poquito! Mira bien cada número.')).toBe(true)
    expect(isMathOnlyPhrase('¿Te ayuda el espejo?')).toBe(true)
    expect(isMathOnlyPhrase('Casi. Vuelve a hacer esa cuenta despacio.')).toBe(true)
    expect(isMathOnlyPhrase('¡No te rindas, {child}! Cada intento cuenta.')).toBe(false)
    expect(isMathOnlyPhrase('Tómate tu tiempo. ¡Sin prisa!')).toBe(false)
  })

  it('en Lengua, Inglés y Ciencias nunca sale una frase de Matemáticas', () => {
    for (const subject of ['language', 'english', 'science'] as const) {
      for (const kind of KINDS) {
        for (let i = 0; i < 40; i++) {
          const p = pickPhraseForSubject('lumi', kind, seq(i / 40), undefined, subject)
          expect(isMathOnlyPhrase(p), `${subject}/${kind}: ${p}`).toBe(false)
        }
      }
      // Also with an error type of the columns: its clue is about Maths, so a general phrase is said.
      for (const e of Object.keys(ERROR_PHRASES) as (keyof typeof ERROR_PHRASES)[]) {
        const p = pickPhraseForSubject('companion', 'wrong', seq(0.5), e, subject)
        expect(isMathOnlyPhrase(p), `${subject}/${e}: ${p}`).toBe(false)
        expect(p).not.toContain('{pet}')
      }
    }
  })

  it('en Matemáticas (o sin asignatura) elige igual que antes', () => {
    for (const kind of KINDS) {
      expect(pickPhraseForSubject('lumi', kind, seq(0.3), undefined, 'math')).toBe(pickPhraseFor('lumi', kind, seq(0.3)))
      expect(pickPhraseForSubject('companion', kind, seq(0.7), undefined, undefined)).toBe(pickPhraseFor('companion', kind, seq(0.7)))
    }
  })
})
