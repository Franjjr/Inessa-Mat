/* Ciencias, completar (sci-complete): una frase con «___». Con opciones se toca la palabra (answer: choice, el índice); sin
   ellas se escribe con el teclado de letras (answer: text). El hueco muestra lo que la niña puso. */
import clsx from 'clsx'
import { useState } from 'react'
import { celebrate } from '@/fx'
import { TextInput } from '@/ink/TextInput'
import type { ExerciseViewProps, SciCompleteExercise } from '@/types'
import { AnswerBar } from '../../groups/AnswerBar'
import { useAnswerFlow } from '../../groups/flow'
import { statusOf } from '../ingles/sound'
import { FocusArt, useT, Why } from './shared'
import s from './Ciencias.module.css'

export default function CompleteView({ exercise, onAnswered, showFeedback = true, allowHints = true, examMode = false }: ExerciseViewProps) {
  if (exercise.kind !== 'sci-complete') return null
  return <CompleteRound key={exercise.id} ex={exercise} onAnswered={onAnswered} showFeedback={showFeedback} allowHints={allowHints} examMode={examMode} />
}

function CompleteRound({ ex, onAnswered, showFeedback, allowHints, examMode }: {
  ex: SciCompleteExercise
  onAnswered: ExerciseViewProps['onAnswered']
  showFeedback: boolean
  allowHints: boolean
  examMode: boolean
}) {
  const flow = useAnswerFlow(ex, { onAnswered, showFeedback, allowHints, examMode })
  const t = useT()
  const [picked, setPicked] = useState<number | null>(null)
  const [value, setValue] = useState('')
  const frozen = flow.submitted
  const { options } = ex
  const [before, after = ''] = t(ex.sentence).split('___')
  const shown = options ? (picked === null ? '' : options[picked]) : value.trim()
  const ready = options ? picked !== null : value.trim().length > 0

  const submit = () => {
    if (!ready) return
    const c = flow.submit(options ? { type: 'choice', index: picked } : { type: 'text', value })
    if (c.correct && !examMode) celebrate('small')
  }

  return (
    <section className={s.view} aria-label="Completar la frase" data-kind={ex.kind} data-status={statusOf(flow.result)}>
      <p className={s.prompt}>{options ? 'Elige la palabra que completa la frase' : 'Escribe la palabra que falta'}</p>
      <p className={s.sentence}>
        <span>{before}</span>
        <span className={clsx(s.gap, shown && s.gapFilled)}>{shown || '___'}</span>
        <span>{after}</span>
      </p>
      {options ? (
        <div className={s.options} role="group" aria-label="Palabras">
          {options.map((o, i) => (
            <button
              key={i}
              type="button"
              className={clsx(s.option, picked === i && s.optionOn)}
              aria-pressed={picked === i}
              onClick={() => { if (!frozen) setPicked(i) }}
            >
              {o}
            </button>
          ))}
        </div>
      ) : (
        <div className={s.typedFrame}>
          <TextInput
            className={s.typed}
            value={value}
            onChange={setValue}
            onSubmit={submit}
            maxLength={30}
            ariaLabel="Escribe la palabra que falta"
            placeholder="Escribe aquí"
            autoFocus
            disabled={frozen}
          />
        </div>
      )}
      <Why ex={ex} flow={flow} />
      <FocusArt ex={ex} flow={flow} />
      <AnswerBar flow={flow} onCheck={submit} canCheck={ready} missing={options ? 'Toca la palabra que completa la frase.' : 'Escribe en la casilla la palabra que falta.'} />
    </section>
  )
}
