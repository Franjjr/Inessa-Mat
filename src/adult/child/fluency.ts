import { fluencyThresholdMs } from '@/engine/mastery'
import type { AttemptRecord } from '@/types'

/** Recent independent recall is observable. Speed alone cannot tell us whether a child understands. */
export function fluencyNote(attempts: readonly AttemptRecord[]) {
  const facts = attempts.filter(a => a.kind === 'fact-mul' && a.graded !== false && a.errorType !== 'recognition' && !a.recognitionFixes).slice(0, 10)
  if (facts.length < 3) return null
  const alone = facts.filter(a => a.correct && !a.hintsUsed && !a.retries)
  const slow = alone.filter(a => a.ms > fluencyThresholdMs(a.inputMode, 'fact-mul'))
  return `En las últimas ${facts.length} multiplicaciones, acertó ${alone.length} a la primera sin pistas.` +
    (slow.length ? ` En ${slow.length} de esos aciertos se tomó más tiempo del que usa el juego para medir la rapidez. Pregúntale cómo llegó al resultado, sin mirar el reloj.` : '')
}
