/* Practicar un tema de un examen del cole (route /play/examen/:examId/practicar/:topicId): una tanda corta (PRACTICE_LENGTH)
   de ejercicios solo de las destrezas de ese tema, distintos cada vez (un rng nuevo en cada tanda), con las pistas, «No lo
   sé» e «Inténtalo otra vez» como en la sesión. Con PRACTICE_GOOD aciertos a la primera, el tema queda practicado
   (bandera `cole:<examen>:<tema>`). «Otra tanda» empieza otra con ejercicios nuevos. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { speech } from '@/audio'
import { topicTitle, type SyllabusTopic } from '@/content/syllabus'
import { updateProgress, useMastery } from '@/data'
import { createRng } from '@/engine'
import type { ChildProfile, Exercise, SchoolExam } from '@/types'
import { Button, Screen, Spinner } from '@/ui'
import { GameHostProvider } from '@/world/host/GameHost'
import { childText } from '@/world/rewards/childText'
import { ExerciseStep } from '@/world/review/ExerciseStep'
import { buildPractice, freshSeed, PRACTICE_GOOD, practiceFlag, practisedWell } from './logic'
import { ExamGone, ExamHeader, useSchoolExam } from './shared'
import s from '../session/session.module.css'
import x from './examen.module.css'

export default function ExamPracticeScreen() {
  const { topicId = '' } = useParams()
  const navigate = useNavigate()
  const { child, loading, exam, topics } = useSchoolExam()
  const [round, setRound] = useState(0)
  if (loading || !child) return <Spinner />
  const topic = topics.find((t) => t.id === topicId)
  if (!exam || !topic) return <ExamGone onBack={() => navigate(exam ? `/play/examen/${exam.id}` : '/play')} />
  const back = () => navigate(`/play/examen/${exam.id}`)
  return (
    <GameHostProvider key={round} activity="examen-cole-practica" subject={exam.subject}>
      <PracticeRunner child={child} exam={exam} topic={topic} onBack={back} onAgain={() => setRound((r) => r + 1)} />
    </GameHostProvider>
  )
}

function PracticeRunner({ child, exam, topic, onBack, onAgain }: {
  child: ChildProfile; exam: SchoolExam; topic: SyllabusTopic; onBack: () => void; onAgain: () => void
}) {
  const mastery = useMastery(child.id)
  const [exs, setExs] = useState<Exercise[] | null>(null)
  const [index, setIndex] = useState(0)
  const results = useRef<boolean[]>([])
  const [finished, setFinished] = useState<{ right: number; total: number; good: boolean } | null>(null)

  useEffect(() => {
    if (exs || !mastery) return
    setExs(buildPractice(topic, createRng(freshSeed()), { mastery, sound: child.settings.sound && speech.available() }))
  }, [exs, mastery, topic, child.settings.sound])

  useEffect(() => {
    if (window.scrollY > 0) window.scrollTo(0, 0)
  }, [index])

  const title = `Practicar: ${topicTitle(topic)}`
  if (!exs) return <Spinner label="Preparando los ejercicios…" />
  if (exs.length === 0) {
    return <ExamGone onBack={onBack}>Este tema todavía no tiene ejercicios.</ExamGone>
  }

  const onContinue = (correct: boolean) => {
    results.current.push(correct)
    if (index + 1 < exs.length) { setIndex(index + 1); return }
    const good = practisedWell(results.current)
    const right = results.current.filter(Boolean).length
    setFinished({ right, total: results.current.length, good })
    if (good) {
      const flag = practiceFlag(exam.id, topic.id)
      void updateProgress(child.id, (p) => (p.flags?.[flag] ? p : { ...p, flags: { ...p.flags, [flag]: true }, updatedAt: new Date().toISOString() }))
        .catch(() => undefined)
    }
  }

  if (finished) {
    return (
      <Screen background="var(--c-bg)" className={s.root}>
        <ExamHeader title={title} onBack={onBack} />
        <div className={s.stage}>
          <div className={`${s.card} ${s.calm}`}>
            <h2 className={s.title}>{finished.good ? childText(child, '¡Tema practicado, {child}!') : childText(child, '¡Buen trabajo, {child}!')}</h2>
            <p className={s.text}>
              Has acertado {finished.right} de {finished.total} a la primera.
              {finished.good ? ' Este tema ya está practicado ✓.' : ` Con ${Math.min(PRACTICE_GOOD, finished.total)} aciertos a la primera, el tema queda practicado.`}
            </p>
            <div className={s.actions}>
              <Button size="lg" variant="success" onClick={onAgain}>Otra tanda</Button>
              <Button size="lg" variant="secondary" onClick={onBack}>Ver los temas</Button>
            </div>
          </div>
        </div>
      </Screen>
    )
  }

  const current = exs[index]
  const label = `Ejercicio ${index + 1} de ${exs.length}`
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      <ExamHeader title={title} onBack={onBack} />
      <div className={s.progressTrack} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={exs.length} aria-valuenow={index}>
        <div className={s.progressFill} style={{ width: `${Math.round((index / exs.length) * 100)}%` }} />
      </div>
      <div className={s.stage}>
        <div className={s.card}>
          <p className={`${s.blockChip} ${x.chip}`}>{label}</p>
          <ExerciseStep
            key={`${index}:${current.id}`}
            exercise={current}
            allowHints
            okLabel={index + 1 < exs.length ? 'Siguiente' : 'Ver mi resultado'}
            onContinue={(o) => onContinue(o.check.correct && !o.retries && !o.revealed)}
            allowRetry
            allowDontKnow
            teach="full"
          />
        </div>
      </div>
    </Screen>
  )
}
