/* Ciencias, ordenar (sci-order): tarjetas que se tocan en orden; cada una se numera al tocarla y tocarla de nuevo la quita.
   Sin dibujo antes de contestar; tras un fallo, el dibujo del tema con los nombres de sus zonas. Answer: numbers (los índices de las tarjetas en el orden elegido). */
import clsx from 'clsx'
import { useState } from 'react'
import { celebrate } from '@/fx'
import type { ExerciseViewProps, SciOrderExercise } from '@/types'
import { AnswerBar } from '../../groups/AnswerBar'
import { useAnswerFlow } from '../../groups/flow'
import { statusOf } from '../ingles/sound'
import { hasArt, ScienceArt, zoneLabelsOf } from './ScienceArt'
import { focusOf, useT, Why } from './shared'
import s from './Ciencias.module.css'

export default function OrderView({ exercise, onAnswered, showFeedback = true, allowHints = true, examMode = false }: ExerciseViewProps) {
  if (exercise.kind !== 'sci-order') return null
  return <OrderRound key={exercise.id} ex={exercise} onAnswered={onAnswered} showFeedback={showFeedback} allowHints={allowHints} examMode={examMode} />
}

/** What a tap on Comprobar says while some cards have no number yet. */
export function missingCards(left: number, total: number): string {
  if (left === total) return 'Toca las tarjetas en orden: la primera, luego la segunda…'
  return left === 1 ? 'Te falta una tarjeta: tócala para ponerle su número.' : `Te faltan ${left} tarjetas por numerar.`
}

function OrderRound({ ex, onAnswered, showFeedback, allowHints, examMode }: {
  ex: SciOrderExercise
  onAnswered: ExerciseViewProps['onAnswered']
  showFeedback: boolean
  allowHints: boolean
  examMode: boolean
}) {
  const flow = useAnswerFlow(ex, { onAnswered, showFeedback, allowHints, examMode })
  const t = useT()
  const [chosen, setChosen] = useState<number[]>([])
  const frozen = flow.submitted
  const full = chosen.length === ex.cards.length

  const tap = (card: number) => {
    if (frozen) return
    setChosen(chosen.includes(card) ? chosen.filter((c) => c !== card) : [...chosen, card])
  }

  const submit = () => {
    if (!full) return
    const c = flow.submit({ type: 'numbers', values: chosen })
    if (c.correct && !examMode) celebrate('small')
  }

  return (
    <section className={s.view} aria-label="Ordenar las tarjetas" data-kind={ex.kind} data-status={statusOf(flow.result)}>
      <p className={s.prompt}>{t(ex.prompt)}</p>
      <div className={s.cards} role="group" aria-label="Tarjetas">
        {ex.cards.map((card, i) => {
          const place = chosen.indexOf(i)
          return (
            <button
              key={i}
              type="button"
              className={clsx(s.card, place >= 0 && s.cardOn)}
              aria-pressed={place >= 0}
              onClick={() => tap(i)}
            >
              <span className={clsx(s.badge, place < 0 && s.badgeEmpty)} aria-hidden="true">{place >= 0 ? place + 1 : ''}</span>
              <span>{t(card)}</span>
              {place >= 0 && <span className={s.srOnly}>, puesta la número {place + 1}</span>}
            </button>
          )
        })}
      </div>
      <Why ex={ex} flow={flow} />
      {/* The drawing is never shown before she answers (its numbered arrows would give the order away). After a mistake it
          explains the topic, with the names of its zones. */}
      {flow.result && !flow.result.correct && hasArt(ex.topic) && (
        <ScienceArt
          topic={ex.topic}
          focus={focusOf(ex, flow)}
          labels={zoneLabelsOf(ex.topic)}
          maxWidth={480}
        />
      )}
      <AnswerBar flow={flow} onCheck={submit} canCheck={full} missing={missingCards(ex.cards.length - chosen.length, ex.cards.length)} />
    </section>
  )
}
