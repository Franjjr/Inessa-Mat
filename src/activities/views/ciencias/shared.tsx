/* Lo que comparten las vistas de Ciencias: el porqué tras un fallo y el dibujo que señala la zona. */
import { useActivityHost } from '@/activities/host'
import type { ScienceExercise } from '@/types'
import type { AnswerFlow } from '../../groups/flow'
import { ScienceArt } from './ScienceArt'
import s from './Ciencias.module.css'

/** The template renderer of the host ({child}, {pet}). */
export const useT = () => useActivityHost().t

/** The zone the drawing lights up: after a wrong check, and once the hint «Mira la zona que brilla» is shown (the hints
    carry the zone in `params.focus`; an ordering's never do, and the exam shows no hints). */
export function focusOf(ex: ScienceExercise, flow: AnswerFlow): string | null {
  if (flow.result && !flow.result.correct) return ex.focus ?? null
  const zone = flow.hints.slice(0, flow.hintsShown).find((h) => typeof h.params?.focus === 'string')?.params?.focus
  return typeof zone === 'string' ? zone : null
}

/** After a mistake: why the answer is the answer. Not when the result's own feedback already is that text (the bar or the
    host says it: checkScience answers with `why`), so it never shows twice. */
export function Why({ ex, flow }: { ex: ScienceExercise; flow: AnswerFlow }) {
  const t = useT()
  const r = flow.result
  if (!r || r.correct || r.feedback === ex.why) return null
  return <p className={s.why} role="note">{t(ex.why)}</p>
}

/** The drawing that points at the zone of a mistake or of the last hint, without names (nothing otherwise). */
export function FocusArt({ ex, flow }: { ex: ScienceExercise; flow: AnswerFlow }) {
  const focus = focusOf(ex, flow)
  return focus ? <ScienceArt topic={ex.topic} focus={focus} maxWidth={480} /> : null
}
