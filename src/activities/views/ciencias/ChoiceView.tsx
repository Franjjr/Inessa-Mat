/* Ciencias, elegir (sci-choice): una pregunta con opciones (o verdadero y falso). Answer: choice (el índice). Tras un
   fallo: el porqué y el dibujo señalando la zona. */
import clsx from 'clsx'
import { useState } from 'react'
import { celebrate } from '@/fx'
import type { ExerciseViewProps, SciChoiceExercise } from '@/types'
import { AnswerBar, MISSING_CHOICE } from '../../groups/AnswerBar'
import { useAnswerFlow } from '../../groups/flow'
import { statusOf } from '../ingles/sound'
import { FocusArt, useT, Why } from './shared'
import s from './Ciencias.module.css'

export default function ChoiceView({ exercise, onAnswered, showFeedback = true, allowHints = true, examMode = false }: ExerciseViewProps) {
  if (exercise.kind !== 'sci-choice') return null
  return <ChoiceRound key={exercise.id} ex={exercise} onAnswered={onAnswered} showFeedback={showFeedback} allowHints={allowHints} examMode={examMode} />
}

function ChoiceRound({ ex, onAnswered, showFeedback, allowHints, examMode }: {
  ex: SciChoiceExercise
  onAnswered: ExerciseViewProps['onAnswered']
  showFeedback: boolean
  allowHints: boolean
  examMode: boolean
}) {
  const flow = useAnswerFlow(ex, { onAnswered, showFeedback, allowHints, examMode })
  const t = useT()
  const [picked, setPicked] = useState<number | null>(null)
  const frozen = flow.submitted

  const submit = () => {
    if (picked === null) return
    const c = flow.submit({ type: 'choice', index: picked })
    if (c.correct && !examMode) celebrate('small')
  }

  return (
    <section className={s.view} aria-label="Elegir la respuesta" data-kind={ex.kind} data-status={statusOf(flow.result)}>
      <p className={s.prompt}>{t(ex.question)}</p>
      <div className={s.options} role="group" aria-label="Respuestas">
        {ex.options.map((o, i) => (
          <button
            key={i}
            type="button"
            className={clsx(s.option, picked === i && s.optionOn)}
            aria-pressed={picked === i}
            onClick={() => { if (!frozen) setPicked(i) }}
          >
            {t(o)}
          </button>
        ))}
      </div>
      <Why ex={ex} flow={flow} />
      <FocusArt ex={ex} flow={flow} />
      <AnswerBar flow={flow} onCheck={submit} canCheck={picked !== null} missing={MISSING_CHOICE} />
    </section>
  )
}
