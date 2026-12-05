/* Lo que comparten las pantallas de Ciencias de la niña: guardar un paso hecho y el aviso cuando el tema no está listo. */
import { updateProgress } from '@/data'
import { BackButton, Button, Screen, toast } from '@/ui'
import type { ScienceTopic } from '@/types'
import s from '../session/session.module.css'
import { stepFlag, type ScienceStep } from './logic'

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
