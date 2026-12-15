/* Fracciones de una cantidad (fraction-of). Drawing first: the objects are in equal groups and the child counts the
   groups that the fraction asks for. Then numbers: the calculation alone, sometimes in a short story. */
import clsx from 'clsx'
import { useState } from 'react'
import { NumberInput } from '@/ink'
import { celebrate } from '@/fx'
import { fmt, fractionName } from '@/engine'
import type { ExerciseViewProps, FractionOfExercise } from '@/types'
import { AnswerBar, MISSING_NUMBER } from '../groups/AnswerBar'
import { useRetryFlow, useRetryNumber, type RetryProps } from '@/activities/lesson/TrySlotRetry'
import s from './FractionsGeometry.module.css'
import { ExerciseLayout } from './ExerciseLayout'

export default function FractionOfView(props: ExerciseViewProps) {
  const { exercise, onAnswered, showFeedback = true, allowHints = true } = props
  if (exercise.kind !== 'fraction-of') return null
  return <OfRound key={exercise.id} ex={exercise} onAnswered={onAnswered} showFeedback={showFeedback} allowHints={allowHints} retry={props} />
}

/** Columns of the groups: a row of up to four, so the groups stay big on a tablet. */
const columnsFor = (d: number) => (d <= 4 ? d : d <= 6 ? 3 : 4)

function OfRound({ ex, onAnswered, showFeedback, allowHints, retry }: { ex: FractionOfExercise; onAnswered: ExerciseViewProps['onAnswered']; showFeedback: boolean; allowHints: boolean; retry?: RetryProps }) {
  const flow = useRetryFlow(ex, { onAnswered, showFeedback, allowHints })
  // A try again starts with the number the child wrote, soft red until she changes it.
  const again = useRetryNumber(retry, ex.answer)
  const [value, setValue] = useState<number | null>(again.first)
  const status = again.marked(value, !!flow.result) ? 'wrong' as const : flow.result ? (flow.result.correct ? 'correct' : 'wrong') : 'idle'
  const name = fractionName(ex.numerator, ex.denominator)
  const perGroup = ex.total / ex.denominator

  const submit = (v: number | null = value) => {
    if (v === null) return
    const c = flow.submit({ type: 'number', value: v })
    if (c.correct) celebrate('small')
  }

  const answerBox = (
    <NumberInput
      value={value}
      onChange={setValue}
      onSubmit={(v) => { setValue(v); if (!flow.submitted) submit(v) }}
      maxDigits={3}
      size="lg"
      status={status}
      ariaLabel="Cuántos son"
      placeholder="?"
      autoFocus
    />
  )

  if (ex.mode === 'drawing') {
    return (
      <ExerciseLayout workClassName={s.view} aria-label="Fracción de una cantidad" data-kind={ex.kind} data-mode="drawing" data-status={status} prompt={'¿Cuántos objetos hay en los grupos de color?'} actions={<AnswerBar flow={flow} onCheck={() => submit()} canCheck={value !== null} missing={MISSING_NUMBER} />}>
        <p className={s.instructions}>
          Hay {fmt(ex.total)} objetos repartidos en {ex.denominator} grupos iguales. Los grupos de color son {name} del total.
        </p>
        <div className={s.groups} style={{ gridTemplateColumns: `repeat(${columnsFor(ex.denominator)}, minmax(0, 1fr))` }}>
          {Array.from({ length: ex.denominator }, (_, g) => {
            const on = g < ex.numerator
            return (
              <div key={g} className={clsx(s.group, on && s.groupOn)} data-group={on ? 'on' : 'off'} aria-label={on ? 'Grupo de color' : 'Grupo sin color'}>
                {Array.from({ length: perGroup }, (_, k) => (
                  <span key={k} aria-hidden>{ex.emoji}</span>
                ))}
              </div>
            )
          })}
        </div>
        <div className={s.inputRow}>{answerBox}</div>
      </ExerciseLayout>
    )
  }

  return (
    <ExerciseLayout workClassName={s.view} aria-label="Fracción de una cantidad" data-kind={ex.kind} data-mode="numbers" data-status={status} prompt={<>{ex.story ?? `¿Cuánto es ${name} de ${fmt(ex.total)}?`}</>} actions={<AnswerBar flow={flow} onCheck={() => submit()} canCheck={value !== null} missing={MISSING_NUMBER} />}>
      <div className={s.fractionRow}>
        <div className={s.fractionEntry}>
          <span className={s.bigText}>{ex.numerator}</span>
          <span className={s.fractionBar} aria-hidden />
          <span className={s.bigText}>{ex.denominator}</span>
        </div>
        <span className={s.bigText}>de {fmt(ex.total)} =</span>
        {answerBox}
      </div>
    </ExerciseLayout>
  )
}
