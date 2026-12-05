/* /play/ciencias/:topicId: los cuatro pasos del tema en fila, grandes y en orden. Un paso cerrado se ve pero no se toca y dice
   por qué en una frase; un paso hecho lleva ✓ y se puede repetir. */
import { useNavigate, useParams } from 'react-router-dom'
import { useActiveChild, useProgress } from '@/data'
import { scienceShelf, SCIENCE_STEPS, stepRoute, stepsState, STEP_NAME, STEP_NEEDS_TEXT } from './logic'
import { BackButton, Screen, Spinner } from '@/ui'
import { ScienceArt } from '@/activities/views/ciencias/ScienceArt'
import s from '../session/session.module.css'
import x from './ciencias.module.css'
import { ScienceNotReady } from './shared'

const GLYPH = { cuento: '📖', juegos: '🎮', contado: '💬', examen: '📝' } as const

export default function ScienceTopicScreen() {
  const { topicId = '' } = useParams()
  const navigate = useNavigate()
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  const entry = scienceShelf().find((t) => t.id === topicId)
  if (loading || (entry && (!child || !progress))) return <Spinner />
  if (!entry || !progress) return <ScienceNotReady onBack={() => navigate('/play/ciencias')} />
  const state = stepsState(progress, entry.topic)
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      <header className={s.header}>
        <BackButton variant="back" onClick={() => navigate('/play/ciencias')} />
        <h1 className={s.headerTitle}>{entry.name}</h1>
        <span />
      </header>
      <div className={`${s.stage} ${s.stageEnd} ${x.topic}`}>
        <div className={x.topicArt}><ScienceArt topic={entry.topic} show="all" maxWidth={260} /></div>
        <ol className={x.steps} aria-label="Pasos del tema">
          {SCIENCE_STEPS.map((step, i) => {
            const st = state[step]
            return (
              <li key={step}>
                <button
                  type="button"
                  className={`${x.step} ${st === 'hecho' ? x.stepDone : st === 'cerrado' ? x.stepClosed : x.stepOpen}`}
                  disabled={st === 'cerrado'}
                  data-step={step}
                  data-state={st}
                  onClick={() => navigate(stepRoute(topicId, step))}
                >
                  <span className={x.stepNum} aria-hidden="true">{st === 'hecho' ? '✓' : i + 1}</span>
                  <span className={x.stepGlyph} aria-hidden="true">{GLYPH[step]}</span>
                  <span className={x.stepName}>{STEP_NAME[step]}</span>
                  <span className={x.stepNote}>{st === 'hecho' ? 'Hecho · otra vez' : st === 'cerrado' ? STEP_NEEDS_TEXT[step] : '¡Toca aquí!'}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </Screen>
  )
}
