/* Ciencias, poner nombre (sci-label): el dibujo con un hueco por zona de `ex.zones`. Con banco se toca una palabra y luego
   un hueco (o al revés); tocar un hueco lleno devuelve la palabra. Sin banco se escribe en el hueco elegido con el teclado
   de letras. Answer: facts (un término por zona, en el orden de `zones`; '' = vacío). Si el tema no tiene dibujo todavía,
   los huecos son una lista con una pista de posición que no dice el término («Capa 1 (abajo)»). */
import clsx from 'clsx'
import { useState } from 'react'
import { celebrate } from '@/fx'
import { TextInput } from '@/ink/TextInput'
import { ATM_LABEL_ZONES } from '@/art/science'
import type { ExerciseViewProps, SciLabelExercise } from '@/types'
import { AnswerBar } from '../../groups/AnswerBar'
import { useAnswerFlow } from '../../groups/flow'
import { statusOf } from '../ingles/sound'
import { normalizeScienceText } from '@/engine/ciencias/text'
import { hasArt, labelZonesOf, ScienceArt } from './ScienceArt'
import { focusOf, useT, Why } from './shared'
import s from './Ciencias.module.css'

export default function LabelView({ exercise, onAnswered, showFeedback = true, allowHints = true, examMode = false }: ExerciseViewProps) {
  if (exercise.kind !== 'sci-label') return null
  return <LabelRound key={exercise.id} ex={exercise} onAnswered={onAnswered} showFeedback={showFeedback} allowHints={allowHints} examMode={examMode} />
}

/** Where a gap is, said without saying the term. */
function positionHint(ex: SciLabelExercise, i: number): string {
  if (ex.topic === 'atm') {
    const layer = ATM_LABEL_ZONES.indexOf(ex.zones[i] as (typeof ATM_LABEL_ZONES)[number])
    if (layer >= 0) return `Capa ${layer + 1}${layer === 0 ? ' (abajo)' : layer === ATM_LABEL_ZONES.length - 1 ? ' (arriba)' : ''}`
  }
  return `Casilla ${i + 1}`
}

function LabelRound({ ex, onAnswered, showFeedback, allowHints, examMode }: {
  ex: SciLabelExercise
  onAnswered: ExerciseViewProps['onAnswered']
  showFeedback: boolean
  allowHints: boolean
  examMode: boolean
}) {
  const flow = useAnswerFlow(ex, { onAnswered, showFeedback, allowHints, examMode })
  const t = useT()
  const [facts, setFacts] = useState<string[]>(() => ex.zones.map(() => ''))
  const [word, setWord] = useState<string | null>(null)
  // The gap she chose: the box writes in it (no bank) or it takes the next word she taps (bank, only after tapping a gap).
  const [active, setActive] = useState<number | null>(ex.bank ? null : 0)
  const frozen = flow.submitted
  const { bank } = ex
  // Without a bank she always writes in some gap.
  const typing = active ?? 0
  const free = bank?.filter((w) => !facts.includes(w)) ?? []
  const full = facts.every((f) => f.trim() !== '')
  const inArt = hasArt(ex.topic) && ex.zones.every((z) => labelZonesOf(ex.topic).includes(z))

  // After a mistake the drawing shows the right names and each gap says whether it was right.
  const shownRight = flow.result !== null && !flow.result.correct
  const rightAt = (i: number) => normalizeScienceText(facts[i]) === normalizeScienceText(ex.answer[i])

  const setAt = (i: number, value: string) => setFacts(facts.map((f, j) => (j === i ? value : f)))

  const tapHole = (i: number) => {
    if (frozen) return
    if (!bank) { setActive(i); return }
    if (word !== null) { setAt(i, word); setWord(null); setActive(null) } else if (facts[i]) setAt(i, '')
    else setActive(i)
  }

  const tapWord = (w: string) => {
    if (frozen) return
    // A gap she chose first takes the word; otherwise the word waits for a gap.
    if (word === null && active !== null && facts[active] === '') { setAt(active, w); setActive(null); return }
    setWord(word === w ? null : w)
  }

  const submit = () => {
    if (!full) return
    const c = flow.submit({ type: 'facts', facts: facts.map((f) => f.trim()) })
    if (c.correct && !examMode) celebrate('small')
  }

  const hole = (i: number) => (
    <button
      key={i}
      type="button"
      className={clsx(s.hole, facts[i] && s.holeFilled, shownRight && (rightAt(i) ? s.holeRight : s.holeWrong), !frozen && active === i && (!bank || !facts[i]) && s.holeActive)}
      aria-label={facts[i] ? `Hueco ${i + 1}: ${facts[i]}` : `Hueco ${i + 1}`}
      onClick={() => tapHole(i)}
    >
      {facts[i]}
    </button>
  )

  return (
    <section className={s.view} aria-label="Poner nombre al dibujo" data-kind={ex.kind} data-status={statusOf(flow.result)}>
      <p className={s.prompt}>{bank ? 'Pon cada palabra en su hueco' : 'Escribe el nombre de cada hueco'}</p>
      <ScienceArt
        topic={ex.topic}
        focus={focusOf(ex, flow)}
        labels={shownRight && inArt ? Object.fromEntries(ex.zones.map((z, i) => [z, ex.answer[i]])) : undefined}
        slot={inArt ? (zone) => { const i = ex.zones.indexOf(zone); return i >= 0 ? hole(i) : null } : undefined}
      />
      {!inArt && (
        <ol className={s.holeList} aria-label="Huecos">
          {ex.zones.map((_, i) => (
            <li key={i} className={s.holeRow}>
              <span className={s.holeHint}>{positionHint(ex, i)}</span>
              {hole(i)}
              {shownRight && !rightAt(i) && <span className={s.holeRightTerm}>{ex.answer[i]}</span>}
            </li>
          ))}
        </ol>
      )}
      {bank ? (
        <div className={s.options} role="group" aria-label="Palabras">
          {free.map((w) => (
            <button key={w} type="button" className={clsx(s.option, word === w && s.optionOn)} aria-pressed={word === w} onClick={() => tapWord(w)}>
              {t(w)}
            </button>
          ))}
        </div>
      ) : (
        <div className={s.typedFrame}>
          <TextInput
            key={typing}
            className={s.typed}
            value={facts[typing]}
            onChange={(v) => setAt(typing, v)}
            onSubmit={submit}
            maxLength={30}
            ariaLabel={`Escribe el nombre del hueco ${typing + 1}`}
            placeholder={`Hueco ${typing + 1}: escribe aquí`}
            disabled={frozen}
          />
        </div>
      )}
      <Why ex={ex} flow={flow} />
      <AnswerBar flow={flow} onCheck={submit} canCheck={full} />
    </section>
  )
}
