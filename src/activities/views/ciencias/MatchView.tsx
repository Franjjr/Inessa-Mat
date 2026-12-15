/* Ciencias, unir (sci-match): dos columnas; se toca uno de la izquierda y uno de la derecha y se unen con el mismo color y
   el mismo número. Tocar una pareja la deshace. Answer: numbers (`values[i]` = índice de la derecha para `left[i]`). */
import clsx from 'clsx'
import { useState } from 'react'
import { celebrate } from '@/fx'
import type { ExerciseViewProps, SciMatchExercise } from '@/types'
import { AnswerBar } from '../../groups/AnswerBar'
import { useAnswerFlow } from '../../groups/flow'
import { statusOf } from '../ingles/sound'
import { FocusArt, useT, Why } from './shared'
import s from './Ciencias.module.css'

const NONE = -1
const PAIR_CLASSES = ['pair0', 'pair1', 'pair2', 'pair3', 'pair4', 'pair5'] as const

export default function MatchView({ exercise, onAnswered, showFeedback = true, allowHints = true, examMode = false }: ExerciseViewProps) {
  if (exercise.kind !== 'sci-match') return null
  return <MatchRound key={exercise.id} ex={exercise} onAnswered={onAnswered} showFeedback={showFeedback} allowHints={allowHints} examMode={examMode} />
}

function MatchRound({ ex, onAnswered, showFeedback, allowHints, examMode }: {
  ex: SciMatchExercise
  onAnswered: ExerciseViewProps['onAnswered']
  showFeedback: boolean
  allowHints: boolean
  examMode: boolean
}) {
  const flow = useAnswerFlow(ex, { onAnswered, showFeedback, allowHints, examMode })
  const t = useT()
  const [marked, setMarked] = useState<number[]>(() => ex.left.map(() => NONE))
  const [selected, setSelected] = useState<number | null>(null)
  const frozen = flow.submitted
  const full = marked.every((r) => r !== NONE)
  // What a tap on Comprobar says while a pair is missing (a word tapped waits for its pair on the right).
  const left = marked.filter((r) => r === NONE).length
  const missing = selected !== null ? 'Ahora toca su pareja en la columna de la derecha.'
    : `${left === 1 ? 'Te falta una pareja' : `Te faltan ${left} parejas`}: toca una cosa de la izquierda y luego su pareja.`

  const tapLeft = (i: number) => {
    if (frozen) return
    if (marked[i] !== NONE) {
      setMarked(marked.map((r, j) => (j === i ? NONE : r)))
      setSelected(null)
      return
    }
    setSelected(selected === i ? null : i)
  }

  const tapRight = (r: number) => {
    if (frozen) return
    const owner = marked.indexOf(r)
    if (selected === null) {
      if (owner !== NONE) setMarked(marked.map((m, j) => (j === owner ? NONE : m)))
      return
    }
    // A card on the right takes one word only: the word that had it lets it go.
    setMarked(marked.map((m, j) => (m === r ? NONE : j === selected ? r : m)))
    setSelected(null)
  }

  const submit = () => {
    if (!full) return
    const c = flow.submit({ type: 'numbers', values: marked })
    if (c.correct && !examMode) celebrate('small')
  }

  const pairClass = (i: number) => s[PAIR_CLASSES[i % PAIR_CLASSES.length]]

  return (
    <section className={s.view} aria-label="Unir parejas" data-kind={ex.kind} data-status={statusOf(flow.result)}>
      <p className={s.prompt}>Toca una cosa de la izquierda y después su pareja de la derecha</p>
      <div className={s.matchGrid}>
        <div className={s.matchCol} role="group" aria-label="Izquierda">
          {ex.left.map((l, i) => (
            <button
              key={i}
              type="button"
              className={clsx(s.matchItem, selected === i && s.optionOn, marked[i] !== NONE && pairClass(i))}
              aria-pressed={selected === i}
              onClick={() => tapLeft(i)}
            >
              {marked[i] !== NONE && <span className={s.badge} aria-hidden="true">{i + 1}</span>}
              <span>{t(l)}</span>
              {marked[i] !== NONE && <span className={s.srOnly}>, unida con la pareja {i + 1}</span>}
            </button>
          ))}
        </div>
        <div className={s.matchCol} role="group" aria-label="Derecha">
          {ex.right.map((r, c) => {
            const owner = marked.indexOf(c)
            return (
              <button
                key={c}
                type="button"
                className={clsx(s.matchItem, owner !== NONE && pairClass(owner))}
                onClick={() => tapRight(c)}
              >
                {owner !== NONE && <span className={s.badge} aria-hidden="true">{owner + 1}</span>}
                <span>{t(r)}</span>
                {owner !== NONE && <span className={s.srOnly}>, unida con la pareja {owner + 1}</span>}
              </button>
            )
          })}
        </div>
      </div>
      <Why ex={ex} flow={flow} />
      <FocusArt ex={ex} flow={flow} />
      <AnswerBar flow={flow} onCheck={submit} canCheck={full} missing={missing} />
    </section>
  )
}
