/* Lo que comparten las pantallas de Ciencias de la niña: guardar un paso hecho y el aviso cuando el tema no está listo. */
import type { ReactNode } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { updateProgress, useActiveChild, useProgress } from '@/data'
import { BackButton, Button, Screen, Spinner, toast } from '@/ui'
import type { ScienceTopic } from '@/types'
import s from '../session/session.module.css'
import { scienceShelf, stepFlag, stepsState, type ScienceStep } from './logic'

/** Marks a step of a topic as done. Returns false (and says so, kindly) when it could not be saved. */
export async function markStep(childId: string, topic: ScienceTopic, step: ScienceStep): Promise<boolean> {
  try {
    await updateProgress(childId, (p) => ({ ...p, flags: { ...p.flags, [stepFlag(topic, step)]: true }, updatedAt: new Date().toISOString() }))
    return true
  } catch (e) {
    if (import.meta.env.DEV) console.warn('[ciencias] updateProgress', e)
    toast('No hemos podido guardar este paso. Vuelve a intentarlo cuando haya conexión.')
    return false
  }
}

/** The topic is unknown, pending or has no content yet: a kind message and a way back, never an error. */
export function ScienceNotReady({ onBack }: { onBack: () => void }) {
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      <header className={s.header}>
        <BackButton variant="exit" onClick={onBack} />
        <h1 className={s.headerTitle}>Ciencias</h1>
        <span />
      </header>
      <div className={s.stage}>
        <div className={`${s.card} ${s.calm}`}>
          <p className={s.title}>Este tema todavía no está listo.</p>
          <p className={s.text}>Pronto podrás verlo. Mientras tanto, ¡sigue jugando!</p>
          <Button size="lg" variant="success" onClick={onBack}>Volver</Button>
        </div>
      </div>
    </Screen>
  )
}

/** Guard of the routes of a step: the topic must be available, and the step not closed. Otherwise the child goes back to the
    topic (a closed step) or to the shelf (an unknown or pending topic). */
export function ScienceStepGuard({ step, children }: { step: ScienceStep; children: ReactNode }) {
  const { topicId = '' } = useParams()
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  const entry = scienceShelf().find((t) => t.id === topicId)
  if (!entry) return <Navigate to="/play/ciencias" replace />
  if (loading || !progress) return <Spinner />
  if (stepsState(progress, entry.topic)[step] === 'cerrado') return <Navigate to={`/play/ciencias/${topicId}`} replace />
  return <>{children}</>
}
