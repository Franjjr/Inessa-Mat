/* Piezas comunes de las pantallas de «Exámenes del cole»: el examen de la ruta y la cabecera con «Volver» siempre a la vista. */
import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import type { SyllabusTopic } from '@/content/syllabus'
import { useActiveChild } from '@/data'
import type { ChildProfile, SchoolExam } from '@/types'
import { BackButton, Button, Screen } from '@/ui'
import { daysUntil, examsOf, examTopics } from './logic'
import s from '../session/session.module.css'
import x from './examen.module.css'

/** The exam of the route (/play/examen/:examId…) while it is today or later. `exam` is null when the adult deleted it or
    its day is past; `child` is null while the active child loads (useActiveChild has no child on its first render). */
export function useSchoolExam(): { child: ChildProfile | null; loading: boolean; exam: SchoolExam | null; topics: SyllabusTopic[] } {
  const { examId = '' } = useParams()
  const { child, loading } = useActiveChild()
  const exam = child ? examsOf(child.settings).find((e) => e.id === examId) ?? null : null
  const open = exam && daysUntil(exam.date, new Date()) >= 0 ? exam : null
  return { child: child ?? null, loading, exam: open, topics: open && child ? examTopics(open, child.grade) : [] }
}

/** The header of every screen: «Volver» on the left, sticky, so it is in view however far the page scrolls. */
export function ExamHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className={`${s.header} ${x.bar}`}>
      <BackButton onClick={onBack} />
      <h1 className={s.headerTitle}>{title}</h1>
      <span />
    </header>
  )
}

/** The exam is not there (deleted, or already past): a kind message and a way back. */
export function ExamGone({ onBack, children }: { onBack: () => void; children?: ReactNode }) {
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      <ExamHeader title="Preparar el examen" onBack={onBack} />
      <div className={s.stage}>
        <div className={`${s.card} ${s.calm}`}>
          <p className={s.title}>{children ?? 'Este examen ya no está en la lista.'}</p>
          <Button size="lg" variant="success" onClick={onBack}>Volver al inicio</Button>
        </div>
      </div>
    </Screen>
  )
}
